// pages/Interview/Interview.page.tsx

import { useState, useEffect } from "react";
// import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { InterviewHeader } from "@/components/organisms/InterviewHeader";
import { InterviewerVideo } from "@/components/molecules/Interview/InterviewerVideo";
import { IntervieweeVideo } from "@/components/molecules/Interview/IntervieweeVideo";
import { QuestionPanel } from "@/components/molecules/Interview/QuestionPanel";
import { Button } from "@/components/atoms/ui";

function InterviewPage() {
  // const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  // const location = useLocation();
  
  // 상태 관리
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [currentQuestion] = useState("왜 해당 직무에 지원했나요?");
  // const [currentQuestion, setCurrentQuestion] = useState("왜 해당 직무에 지원했나요?");
  
  // 설정 데이터
  // const setupData = location.state?.setupData || {};

  // 타이머
  useEffect(() => {
    const timer = setInterval(() => {
      setTotalSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 카메라 설정
  useEffect(() => {
    const setupCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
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
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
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
              interviewerImage="/assets/interviewer.jpg"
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