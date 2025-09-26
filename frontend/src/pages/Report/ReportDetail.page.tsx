import { useState, useEffect } from 'react';
import type { Report } from '@/components/features/report/type';
import { QuestionNavigation } from '@/components/organisms/Report/QuestionNavigation';
import QuestionHeader from '@/components/organisms/Report/QuestionHeader';

type Props = {
  report: Report;
  interviewId: string;
};

function ReportDetailPage({ report, interviewId }: Props) {
  // 활성 질문 번호
  const [activeQuestion, setActiveQuestion] = useState(1);

  // onQuestionSelect를 위한 핸들러
  const handleQuestionSelect = (questionNum: number) => {
    setActiveQuestion(questionNum);
  };

  // totalQuestions 계산
  const totalQuestions = report.detailedAnalysis.length;

  // 현재 질문과 ID
  const currentQuestion = report.detailedAnalysis[activeQuestion - 1];

  // 현재 질문에 해당하는 녹화본만 필터링
  const videoUrl = currentQuestion.videoUrl;

  console.log(currentQuestion);

  return (
    <div className="flex flex-col bg-report-bg rounded-2xl">
      <QuestionNavigation
        totalQuestions={totalQuestions}
        activeQuestion={activeQuestion}
        onQuestionSelect={handleQuestionSelect}
      />

      <div className="flex flex-col gap-12 lg:gap-16 p-6 sm:p-8 lg:p-12">
        <QuestionHeader
          videoUrl={videoUrl}
          questionText={currentQuestion.question}
          questionIntent={currentQuestion.intent}
        />
      </div>
    </div>
  );
}

export default ReportDetailPage;
