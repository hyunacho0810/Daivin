// 기본 React 라이브러리
import { useState, useEffect, useRef } from 'react';

// 서드파티 라이브러리
import { useNavigate } from 'react-router-dom';

// 유틸리티 및 스토어 임포트
import http from '@/api/http';
import { useInterviewSessionStore } from '@/stores/interviewSession.store';

type AudioProcessor = {
  audioContext: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: ScriptProcessorNode;
};

function resampleAndEncodeAudio(
  inputData: Float32Array,
  sourceSampleRate: number,
): string {
  const targetSampleRate = 16000;
  const ratio = sourceSampleRate / targetSampleRate;
  const newLength = Math.round(inputData.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < inputData.length; i++) {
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

  return btoa(
    String.fromCharCode.apply(null, new Uint8Array(pcm16.buffer) as unknown as number[]),
  );
}

export function useInterview() {
  const navigate = useNavigate();
  const { sid, sessionID, wsUrl } = useInterviewSessionStore();

  const [totalSeconds, setTotalSeconds] = useState(0);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const defaultQuestion = '면접관의 질문을 기다리고 있습니다...';
  const [currentQuestion, setCurrentQuestion] = useState(defaultQuestion);
  const [isButtonDisabled, setIsButtonDisabled] = useState(true);
  const [buttonText, setButtonText] = useState('답변 시작');
  const [isRecording, setIsRecording] = useState(false);
  const [isLastQuestion, setIsLastQuestion] = useState(false);
  const [interviewFinished, setInterviewFinished] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  // ✅ 모델(면접관)의 오디오가 재생 중인지 표시
  const [isAssistantSpeaking, setIsAssistantSpeaking] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioProcessorRef = useRef<AudioProcessor | null>(null);
  const isRecordingRef = useRef(false);
  const chunksRef = useRef<Blob[]>([]);
  const interviewFinishedRef = useRef(interviewFinished);
  interviewFinishedRef.current = interviewFinished;

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioQueueRef = useRef<AudioBuffer[]>([]);
  const isPlayingRef = useRef(false);
  const nextPlayTimeRef = useRef(0);

  const stopRecording = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'ptt_stop' }));
    }
    if (mediaRecorderRef.current?.state === 'recording') {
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
  };

  const startRecording = () => {
    if (!mediaStream) {
      console.error('미디어 스트림을 사용할 수 없습니다.');
      return;
    }
    isRecordingRef.current = true;
    setIsRecording(true);
    setButtonText('답변 완료');
    wsRef.current?.send(JSON.stringify({ type: 'ptt_start' }));

    chunksRef.current = [];

    mediaRecorderRef.current = new MediaRecorder(mediaStream, { mimeType: 'video/webm' });
    mediaRecorderRef.current.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };
    mediaRecorderRef.current.onstop = async () => {
      const videoBlob = new Blob(chunksRef.current, { type: 'video/webm' });
      if (videoBlob.size === 0) {
        console.error('녹화된 데이터가 없어 파일을 제출할 수 없습니다.');
      }
      const formData = new FormData();
      formData.append('question_text', currentQuestion);
      formData.append('video', videoBlob, 'answer.webm');

      try {
        await http.post(`/v1/interviews/${sid}/answers`, formData);
        if (isLastQuestion) {
          setButtonText('면접 종료');
          setIsButtonDisabled(false);
          setCurrentQuestion(defaultQuestion);
          setInterviewFinished(true);
        } else {
          setButtonText('답변 시작');
          setIsButtonDisabled(true);
          setCurrentQuestion(defaultQuestion);
          setIsLastQuestion(false);
        }
      } catch (error) {
        console.error('답변 제출 실패:', error);
        setButtonText('답변 시작');
        setIsButtonDisabled(true);
        setCurrentQuestion(defaultQuestion);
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
      const base64 = resampleAndEncodeAudio(inputData, audioContext.sampleRate);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current?.send(JSON.stringify({ type: 'audio_chunk', base64 }));
      }
    };
    audioProcessorRef.current = { audioContext, source, processor };
  };

  const handleAnswer = () => {
    setCountdown(null);
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
  };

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
    // 정리 시 모델 음성 상태도 false로
    setIsAssistantSpeaking(false);
    navigate(navigateTo);
  };

  const handleExitInterview = () => {
    if (window.confirm('면접을 종료하시겠습니까?')) {
      endInterviewAndAnalyze('/main');
    }
  };

  // 웹소켓 및 오디오 스트리밍 처리
  useEffect(() => {
    if (!wsUrl || !sid || !sessionID) {
      console.error('웹소켓 연결 정보가 없습니다.');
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
      if (isPlayingRef.current || audioQueueRef.current.length === 0 || !audioContextRef.current) {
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

      // ✅ 재생 시작: 모델이 "말하는 중"
      setIsAssistantSpeaking(true);

      source.start(nextPlayTimeRef.current);
      nextPlayTimeRef.current += buffer.duration;

      source.onended = () => {
        isPlayingRef.current = false;
        // 큐가 비었으면 "말하기 종료"
        if (audioQueueRef.current.length === 0) {
          setIsAssistantSpeaking(false);
        } else {
          // 다음 버퍼 재생 이어가기
          schedulePlayback();
        }
      };
    };

    const processAudioChunk = (base64: string) => {
      initializeAudioContext();
      const audioContext = audioContextRef.current!;
      const binaryString = window.atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);

      const pcmData = new Int16Array(bytes.buffer);
      const frameCount = pcmData.length;
      const audioBuffer = audioContext.createBuffer(1, frameCount, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) channelData[i] = pcmData[i] / 32768.0;

      audioQueueRef.current.push(audioBuffer);
      schedulePlayback();
    };

    const websocketUrl = `${import.meta.env.VITE_WS_URL}${wsUrl}`;
    const ws = new WebSocket(websocketUrl);
    wsRef.current = ws;

    ws.onopen = () => console.log('웹소켓 연결 성공');
    ws.onerror = (error) => console.error('웹소켓 에러:', error);
    ws.onclose = () => {
      console.log('웹소켓 연결 종료');
      setIsAssistantSpeaking(false);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        switch (message.type) {
          case 'model_turn_complete':
            if (!interviewFinishedRef.current) {
              setIsButtonDisabled(false);
              setCountdown(5);
            }
            break;
          case 'transcript':
            setCurrentQuestion((prev) =>
              prev === defaultQuestion ? message.text : prev + message.text,
            );
            break;
          case 'audio_chunk':
            if (message.base64 && !isRecordingRef.current) {
              processAudioChunk(message.base64);
            }
            break;
          case 'output_text':
            if (message.text.includes('마무리')) {
              setIsLastQuestion(true);
            }
            setCurrentQuestion(message.text);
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
      setIsAssistantSpeaking(false);
    };
  }, [sid, sessionID, wsUrl, navigate, defaultQuestion]);

  useEffect(() => {
    const timer = setInterval(() => setTotalSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let stream: MediaStream | null = null;
    const setupCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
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

  useEffect(() => {
    if (countdown === null || isRecording) return;
    if (countdown <= 0) {
      handleAnswer();
      setCountdown(null);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => (c ? c - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [countdown, isRecording]);

  return {
    totalSeconds,
    mediaStream,
    currentQuestion,
    isButtonDisabled,
    buttonText,
    isRecording,
    interviewFinished,
    countdown,
    // 외부에서 사용할 수 있게 내보냄
    isAssistantSpeaking,
    handleAnswer,
    handleExitInterview,
    endInterviewAndAnalyze,
  };
}
