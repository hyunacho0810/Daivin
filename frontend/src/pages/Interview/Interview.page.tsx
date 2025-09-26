// pages/Interview/Interview.page.tsx

// 기본 React 라이브러리

// 컴포넌트 임포트
import { Button } from '@/components/atoms/ui';
import { IntervieweeVideo } from '@/components/molecules/Interview/IntervieweeVideo';
import { InterviewerVideo } from '@/components/molecules/Interview/InterviewerVideo';
import { QuestionPanel } from '@/components/molecules/Interview/QuestionPanel';
import { InterviewHeader } from '@/components/organisms/InterviewHeader';
import { useInterview } from '@/components/hooks/useInterview';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';

function InterviewPage() {
  // useInterview 훅에서 면접 관련 상태와 함수들을 가져옵니다.
  const {
    totalSeconds,
    mediaStream,
    currentQuestion,
    isButtonDisabled,
    buttonText,
    isRecording,
    interviewFinished,
    countdown,
    handleAnswer,
    handleExitInterview,
    endInterviewAndAnalyze,
  } = useInterview();

  // 면접 설정 정보를 가져옵니다
  const { setupData } = useInterviewSetupStore();
  const showTimer = setupData.details?.showTimer ?? true;
  const showQuestionText = setupData.details?.showQuestionText ?? true;

  return (
    // 전체 페이지 컨테이너
    <div className="min-h-screen bg-neutral-100 flex flex-col gap-5">
      {/* 면접 헤더 컴포넌트 */}
      <InterviewHeader
        totalSeconds={totalSeconds}
        onExitInterview={handleExitInterview}
        showTimer={showTimer}
      />
      {/* 메인 콘텐츠 영역 */}
      <main className="flex flex-col px-6 pb-6 flex-1">
        {/* 비디오 패널 영역 */}
        <div className="relative h-[70vh] mb-5">
          {/* 면접관 비디오 영역 */}
          <div className="w-full h-full bg-white rounded-2xl p-5 shadow-sm">
            <InterviewerVideo
              interviewerImage="/assets/interviewer-default.png"
              interviewerName="면접관"
              className="w-full h-full"
            />
          </div>
          {/* 면접자 비디오 영역 */}
          <div className="absolute top-8 right-8 w-80 h-48 bg-white rounded-2xl p-1 shadow-lg">
            <IntervieweeVideo
              mediaStream={mediaStream}
              className="w-full h-full"
            />
          </div>
        </div>
        {/* 질문 패널 영역 */}
        <div className="h-32 relative">
          <QuestionPanel question={showQuestionText ? currentQuestion : ""}>
            <div className="flex items-center gap-4 min-h-[5rem]">
              {/* 카운트다운 표시 */}
              {countdown !== null && !isRecording && (
                <span className="text-6xl font-bold text-brand-primary">
                  {countdown}
                </span>
              )}
              {/* 답변 시작/완료/면접 종료 버튼 */}
              <Button
                onClick={
                  interviewFinished
                    ? () => endInterviewAndAnalyze(`/main`)
                    : handleAnswer
                }
                disabled={isButtonDisabled}
                className="bg-brand-primary hover:bg-brand-primary/90 px-8 py-3 rounded-xl typo-h4 font-semibold shadow-lg disabled:bg-[#666]"
              >
                {buttonText}
              </Button>
            </div>
          </QuestionPanel>
        </div>
      </main>
    </div>
  );
}

export default InterviewPage;
