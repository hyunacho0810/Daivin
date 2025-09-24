// pages/Interview/Interview.page.tsx

// 기본 React 및 React Native 라이브러리
import { useState, useEffect, useRef } from 'react';

// 서드파티 라이브러리
import { useNavigate } from 'react-router-dom';

// 컴포넌트 임포트
import { Button } from '@/components/atoms/ui';
import { IntervieweeVideo } from '@/components/molecules/Interview/IntervieweeVideo';
import { InterviewerVideo } from '@/components/molecules/Interview/InterviewerVideo';
import { QuestionPanel } from '@/components/molecules/Interview/QuestionPanel';
import { InterviewHeader } from '@/components/organisms/InterviewHeader';

// Zustand 스토어 임포트
import { useInterviewSessionStore } from '@/stores/interviewSession.store';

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
  const [isRecordingAnswer, setIsRecordingAnswer] = useState(false);

  // 웹소켓 인스턴스를 저장할 Ref
  const wsRef = useRef<WebSocket | null>(null);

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

    // 오디오 컨텍스트 초기화 함수
    const initializeAudioContext = () => {
      if (!audioContextRef.current) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const context = new (window.AudioContext ||
          (window as any).webkitAudioContext)({ sampleRate: 24000 });
        audioContextRef.current = context;
        nextPlayTimeRef.current = context.currentTime;
      }
    };

    // 오디오 큐를 처리하여 버퍼를 순차적으로 재생하는 함수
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

    // Base64 오디오 청크를 디코딩하고 큐에 추가하는 함수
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

    // 웹소켓 연결 설정
    const websocketUrl = `${import.meta.env.VITE_WS_URL}${wsUrl}`;
    const ws = new WebSocket(websocketUrl);

    ws.onopen = () => console.log('웹소켓 연결 성공');
    ws.onerror = (error) => console.error('웹소켓 에러:', error);
    ws.onclose = () => console.log('웹소켓 연결 종료');

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log('메시지 수신:', message);

        if (message.type === 'question' && message.data?.content) {
          setCurrentQuestion(prevQuestion => {
            const initialPlaceholder = '면접관의 질문을 기다리고 있습니다...';
            if (prevQuestion.startsWith(initialPlaceholder) || prevQuestion === '') {
              return message.data.content;
            } else {
              // If a question comes in after some transcript, it should replace everything
              return message.data.content;
            }
          });
        } else if (message.type === 'transcript' && message.text) {
          setCurrentQuestion(prevQuestion => {
            const initialPlaceholder = '면접관의 질문을 기다리고 있습니다...';
            if (prevQuestion.startsWith(initialPlaceholder) || prevQuestion === '') {
              return message.text;
            } else {
              return prevQuestion + ' ' + message.text;
            }
          });
        } else if (message.type === 'audio_chunk' && message.base64) {
          processAudioChunk(message.base64);
        } else if (message.type === 'output_text' && message.text) {
          setCurrentQuestion(message.text);
        }
      } catch (error) {
        console.error('메시지 처리 중 오류 발생:', error);
      }
    };

    // 클린업
    return () => {
      ws.close();
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== 'closed'
      ) {
        audioContextRef.current.close();
      }
      audioContextRef.current = null;
      audioQueueRef.current = [];
      isPlayingRef.current = false;
      nextPlayTimeRef.current = 0;
    };
  }, [sid, sessionID, wsUrl, navigate]);

  // 타이머
  useEffect(() => {
    const timer = setInterval(() => {
      setTotalSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 카메라 설정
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
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleExitInterview = () => {
    const confirmExit = window.confirm('면접을 종료하시겠습니까?');
    if (confirmExit) {
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }
      navigate('/main');
    }
  };

  const handleAnswerComplete = () => {
    console.log('답변 완료');
    // TODO: 웹소켓으로 답변 완료 메시지 전송
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col gap-5">
      {/* 헤더 */}
      <InterviewHeader
        totalSeconds={totalSeconds}
        onExitInterview={handleExitInterview}
      />

      {/* 메인 콘텐츠 */}
      <main className="flex flex-col px-6 pb-6 flex-1">
        {/* 비디오 영역 */}
        <div className="relative h-[70vh] mb-5">
          {/* 메인 면접관 영상 */}
          <div className="w-full h-full bg-white rounded-2xl p-5 shadow-sm">
            <InterviewerVideo
              interviewerImage="/assets/interviewer-default.png"
              interviewerName="면접관"
              className="w-full h-full"
            />
          </div>

          {/* 내 카메라 (우상단 오버레이) */}
          <div className="absolute top-8 right-8 w-80 h-48 bg-white rounded-2xl p-3 shadow-lg">
            <IntervieweeVideo
              mediaStream={mediaStream}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* 하단: 질문 패널 */}
        <div className="h-32">
          <QuestionPanel question={currentQuestion} />
        </div>
        {/* 답변 완료 버튼 (우하단 오버레이) */}
        <div className="absolute bottom-2 right-8">
          <Button
            onClick={handleAnswerComplete}
            className="bg-brand-primary hover:bg-brand-primary/90 px-8 py-3 rounded-xl typo-h4 font-semibold shadow-lg"
          >
            답변 시작
          </Button>
        </div>
      </main>
    </div>
  );
}

export default InterviewPage;
