// pages/Interview/Interview.page.tsx

// 기본 React 및 React Native 라이브러리
import { useState, useEffect } from "react";

// 서드파티 라이브러리
import { useNavigate } from "react-router-dom";

// 컴포넌트 임포트
import { Button } from "@/components/atoms/ui";
import { IntervieweeVideo } from "@/components/molecules/Interview/IntervieweeVideo";
import { InterviewerVideo } from "@/components/molecules/Interview/InterviewerVideo";
import { QuestionPanel } from "@/components/molecules/Interview/QuestionPanel";
import { InterviewHeader } from "@/components/organisms/InterviewHeader";

// Zustand 스토어 임포트
import { useInterviewSessionStore } from "@/stores/interviewSession.store";

function InterviewPage() {
  const navigate = useNavigate();

  // Zustand 스토어에서 세션 정보 가져오기
  const { sid, sessionToken, wsUrl } = useInterviewSessionStore();
  
  // 상태 관리
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState("면접관의 질문을 기다리고 있습니다...");
  
  // 웹소켓 연결
  useEffect(() => {
    if (!wsUrl || !sid || !sessionToken) {
      console.error('웹소켓 연결 정보가 없습니다.');
      // TODO: 에러 처리 페이지로 이동
      // navigate('/error'); 
      return;
    }

    const websocketUrl = `${import.meta.env.VITE_WS_URL}${wsUrl}`;
    const ws = new WebSocket(websocketUrl);

    ws.onopen = () => {
      console.log('웹소켓 연결 성공');
    };

    ws.onmessage = (event) => {
      console.log('메시지 수신:', event.data);
      try {
        const message = JSON.parse(event.data);
        // 서버로부터 받은 메시지 처리 (예: 다음 질문)
        if (message.type === 'question' && message.data?.content) {
          setCurrentQuestion(message.data.content);
        }
      } catch (error) {
        console.error("메시지 파싱 오류:", error)
      }
    };

    ws.onerror = (error) => {
      console.error('웹소켓 에러:', error);
    };

    ws.onclose = () => {
      console.log('웹소켓 연결 종료');
    };

    return () => {
      ws.close();
    };
  }, [sid, sessionToken, wsUrl, navigate]);

  // 타이머
  useEffect(() => {
    const timer = setInterval(() => {
      setTotalSeconds(prev => prev + 1);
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
          audio: true 
        });
        setMediaStream(stream);
      } catch (error) {
        console.error('카메라 접근 실패:', error);
      }
    };

    setupCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleExitInterview = () => {
    const confirmExit = window.confirm('면접을 종료하시겠습니까?');
    if (confirmExit) {
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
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
              답변 완료
            </Button>
          </div>
      </main>
    </div>
  );
}

export default InterviewPage;