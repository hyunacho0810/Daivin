// pages/Interview/Interview.page.tsx

// 기본 React 및 React Native 라이브러리
import { useState, useEffect, useRef } from 'react';

// 서드파티 라이브러리
import { useNavigate } from 'react-router-dom';
import http from '@/api/http';

// 컴포넌트 임포트
import { Button } from '@/components/atoms/ui';
import { IntervieweeVideo } from '@/components/molecules/Interview/IntervieweeVideo';
import { InterviewerVideo } from '@/components/molecules/Interview/InterviewerVideo';
import { QuestionPanel } from '@/components/molecules/Interview/QuestionPanel';
import { InterviewHeader } from '@/components/organisms/InterviewHeader';

// Zustand 스토어 임포트
import { useInterviewSessionStore } from '@/stores/interviewSession.store';

// [추가됨] 오디오 처리 관련 객체 타입을 정의합니다.
type AudioProcessor = {
  audioContext: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: ScriptProcessorNode;
};

function InterviewPage() {
  const navigate = useNavigate();

  // Zustand 스토어에서 세션 정보 가져오기
  const { sid, sessionID, wsUrl } = useInterviewSessionStore();

  // 상태 관리
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(
    '면접관의 질문을 기다리고 있습니다...',
  );

  // 답변 녹화 상태 관리
  const [isButtonDisabled, setIsButtonDisabled] = useState(true);
  const [buttonText, setButtonText] = useState('답변 시작');
  const [isRecording, setIsRecording] = useState(false);
  const [isLastQuestion, setIsLastQuestion] = useState(false);

  // Ref 관리
  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioProcessorRef = useRef<AudioProcessor | null>(null);
  const isRecordingRef = useRef(false); // [추가됨] 오디오 피드백 방지를 위한 Ref
  const chunksRef = useRef<Blob[]>([]); // 녹화 데이터 청크를 저장하기 위한 Ref

  // 오디오 스트리밍 재생을 위한 Ref
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const isPlayingRef = useRef(false);
  const nextPlayTimeRef = useRef(0);

  // 웹소켓 및 오디오 스트리밍 처리
  useEffect(() => {
    if (!wsUrl || !sid || !sessionID) {
      console.error('웹소켓 연결 정보가 없습니다.');
      // navigate('/error');
      return;
    }

    const initializeAudioContext = () => {
      if (!audioContextRef.current) {
        const context = new (window.AudioContext ||
          (window as any).webkitAudioContext)({ sampleRate: 24000 });
        audioContextRef.current = context;
        nextPlayTimeRef.current = context.currentTime;
      }
    };

    const schedulePlayback = () => {
      if (
        isPlayingRef.current ||
        audioQueueRef.current.length === 0 ||
        !audioContextRef.current
      ) {
        return;
      }

      isPlayingRef.current = true;
      const audioContext = audioContextRef.current;
      const now = audioContext.currentTime;

      if (nextPlayTimeRef.current < now) {
        nextPlayTimeRef.current = now;
      }

      const source = audioContext.createBufferSource();
      const buffer = audioQueueRef.current.shift()!;
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.start(nextPlayTimeRef.current);
      nextPlayTimeRef.current += buffer.duration;

      source.onended = () => {
        isPlayingRef.current = false;
        schedulePlayback();
      };
    };

    const processAudioChunk = (base64: string) => {
      initializeAudioContext();
      const audioContext = audioContextRef.current!;

      const binaryString = window.atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const pcmData = new Int16Array(bytes.buffer);
      const frameCount = pcmData.length;
      const audioBuffer = audioContext.createBuffer(1, frameCount, 24000);
      const channelData = audioBuffer.getChannelData(0);

      for (let i = 0; i < frameCount; i++) {
        channelData[i] = pcmData[i] / 32768.0;
      }

      audioQueueRef.current.push(audioBuffer);
      schedulePlayback();
    };

    const websocketUrl = `${import.meta.env.VITE_WS_URL}${wsUrl}`;
    const ws = new WebSocket(websocketUrl);
    wsRef.current = ws;

    ws.onopen = () => console.log('웹소켓 연결 성공');
    ws.onerror = (error) => console.error('웹소켓 에러:', error);
    ws.onclose = () => console.log('웹소켓 연결 종료');

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        // console.log('메시지 수신:', message); // 개발 중 디버깅에 유용

        switch (message.type) {
          case 'model_turn_complete':
            setIsButtonDisabled(false);
            break;
          case 'output_text':
            if (message.is_last) {
              setIsLastQuestion(true);
            }
            // 이전 질문 텍스트에 이어서 표시하도록 수정
            setCurrentQuestion((prev) =>
              prev === '면접관의 질문을 기다리고 있습니다...'
                ? message.text
                : prev + message.text,
            );
            break;
          case 'audio_chunk':
            // [수정됨] 녹음 중이 아닐 때만 면접관의 오디오를 재생합니다.
            if (message.base64 && !isRecordingRef.current) {
              processAudioChunk(message.base64);
            }
            break;
        }
      } catch (error) {
        console.error('메시지 처리 중 오류 발생:', error);
      }
    };

    return () => {
      ws.close();
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close();
      }
      if (audioProcessorRef.current) {
        audioProcessorRef.current.processor.disconnect();
        audioProcessorRef.current.source.disconnect();
        if (audioProcessorRef.current.audioContext.state !== 'closed') {
          audioProcessorRef.current.audioContext.close();
        }
      }
    };
  }, [sid, sessionID, wsUrl, navigate]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTotalSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const setupCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        setMediaStream(stream);
      } catch (error) {
        console.error('카메라 접근 실패:', error);
      }
    };
    setupCamera();
    return () => {
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // 면접 종료 및 분석 요청을 처리하는 함수
  const endInterviewAndAnalyze = async (navigateTo: string) => {
    mediaStream?.getTracks().forEach((track) => track.stop());

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'bye' }));
    }

    if (sid) {
      try {
        await http.post(`/v1/interviews/${sid}/analyze`);
      } catch (error) {
        console.error('면접 분석 요청 실패:', error);
      }
    }

    wsRef.current?.close();
    navigate(navigateTo);
  };

  // 테스트용으로 녹화된 비디오를 다운로드하는 함수
  const downloadVideoForTesting = (videoBlob: Blob) => {
    const url = URL.createObjectURL(videoBlob);
    const a = document.createElement('a');
    document.body.appendChild(a);
    a.style.display = 'none';
    a.href = url;
    a.download = `answer_${new Date().toISOString()}.webm`;
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleExitInterview = () => {
    if (window.confirm('면접을 종료하시겠습니까?')) {
      endInterviewAndAnalyze('/main');
    }
  };

  const handleAnswer = async () => {
    // 녹화 시작 로직
    if (!isRecording) {
      if (!mediaStream) {
        console.error('미디어 스트림을 사용할 수 없습니다.');
        return;
      }
      isRecordingRef.current = true;
      setIsRecording(true);
      setButtonText(isLastQuestion ? '면접 종료' : '답변 완료');
      wsRef.current?.send(JSON.stringify({ type: 'ptt_start' }));

      // Ref 초기화
      chunksRef.current = [];

      mediaRecorderRef.current = new MediaRecorder(mediaStream, {
        mimeType: 'video/webm',
      });

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const videoBlob = new Blob(chunksRef.current, { type: 'video/webm' });

        // 0B 파일이 아닌 경우에만 다운로드
        if (videoBlob.size > 0) {
          downloadVideoForTesting(videoBlob);
        } else {
          console.error(
            '녹화된 데이터가 없어 파일을 다운로드할 수 없습니다.',
          );
        }

        const formData = new FormData();
        formData.append('question_text', currentQuestion);
        formData.append('video', videoBlob, 'answer.webm');

        try {
          await http.post(`/v1/interviews/${sid}/answers`, formData);

          if (isLastQuestion) {
            endInterviewAndAnalyze(`/report/${sid}`);
          } else {
            setButtonText('답변 시작');
            setIsButtonDisabled(true);
            setCurrentQuestion('다음 질문을 기다리고 있습니다...');
            setIsLastQuestion(false);
          }
        } catch (error) {
          console.error('답변 제출 실패:', error);
          setButtonText('답변 시작');
          setIsButtonDisabled(true);
          setCurrentQuestion('다음 질문을 기다리고 있습니다...');
          setIsLastQuestion(false);
        }
      };

      mediaRecorderRef.current.start();

      const audioContext = new AudioContext({ sampleRate: 48000 });
      const source = audioContext.createMediaStreamSource(mediaStream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);

      source.connect(processor);
      processor.connect(audioContext.destination);

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const targetSampleRate = 16000;
        const sourceSampleRate = audioContext.sampleRate;
        const ratio = sourceSampleRate / targetSampleRate;
        const newLength = Math.round(inputData.length / ratio);
        const result = new Float32Array(newLength);
        let offsetResult = 0;
        let offsetBuffer = 0;

        while (offsetResult < result.length) {
          const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
          let accum = 0;
          let count = 0;
          for (
            let i = offsetBuffer;
            i < nextOffsetBuffer && i < inputData.length;
            i++
          ) {
            accum += inputData[i];
            count++;
          }
          result[offsetResult] = accum / count;
          offsetResult++;
          offsetBuffer = nextOffsetBuffer;
        }

        const pcm16 = new Int16Array(result.length);
        for (let i = 0; i < result.length; i++) {
          pcm16[i] = Math.max(-32768, Math.min(32767, result[i] * 32767));
        }

        const base64 = btoa(
          String.fromCharCode.apply(
            null,
            new Uint8Array(pcm16.buffer) as unknown as number[],
          ),
        );
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current?.send(JSON.stringify({ type: 'audio_chunk', base64 }));
        }
      };
      audioProcessorRef.current = { audioContext, source, processor };
    } else {
      // 녹화 종료 로직
      // [수정됨] ptt_stop 메시지를 서버에 전송합니다.
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ptt_stop' }));
      }

      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === 'recording'
      ) {
        mediaRecorderRef.current.stop();
      }
      if (audioProcessorRef.current) {
        audioProcessorRef.current.processor.disconnect();
        audioProcessorRef.current.source.disconnect();
        if (audioProcessorRef.current.audioContext.state !== 'closed') {
          audioProcessorRef.current.audioContext.close();
        }
        audioProcessorRef.current = null;
      }
      isRecordingRef.current = false;
      setIsRecording(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col gap-5">
      <InterviewHeader
        totalSeconds={totalSeconds}
        onExitInterview={handleExitInterview}
      />
      <main className="flex flex-col px-6 pb-6 flex-1">
        <div className="relative h-[70vh] mb-5">
          <div className="w-full h-full bg-white rounded-2xl p-5 shadow-sm">
            <InterviewerVideo
              interviewerImage="/assets/interviewer-default.png"
              interviewerName="면접관"
              className="w-full h-full"
            />
          </div>
          <div className="absolute top-8 right-8 w-80 h-48 bg-white rounded-2xl p-3 shadow-lg">
            <IntervieweeVideo
              mediaStream={mediaStream}
              className="w-full h-full"
            />
          </div>
        </div>
        <div className="h-32">
          <QuestionPanel question={currentQuestion} />
        </div>
        <div className="absolute bottom-2 right-8">
          <Button
            onClick={handleAnswer}
            disabled={isButtonDisabled}
            className="bg-brand-primary hover:bg-brand-primary/90 px-8 py-3 rounded-xl typo-h4 font-semibold shadow-lg disabled:bg-[#666]"
          >
            {buttonText}
          </Button>
        </div>
      </main>
    </div>
  );
}

export default InterviewPage;