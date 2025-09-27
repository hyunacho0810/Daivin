import { useState } from 'react';
import type { Report } from '@/components/features/report/type';
import { QuestionNavigation } from '@/components/organisms/Report/QuestionNavigation';
import QuestionHeader from '@/components/organisms/Report/QuestionHeader';
import VideoAnalysis from '@/components/organisms/Report/VideoAnalysis';
import AnswerEvaluation from '@/components/organisms/Report/AnswerEvaluation';
import { Card } from '@/components/ui/card';

type ModelAnswerProps = {
  answer?: string;
};

function ModelAnswer({ answer }: ModelAnswerProps) {
  if (!answer) {
    return null;
  }

  return (
    <section
      className="flex flex-col gap-8 w-full max-w-6xl mx-auto"
      aria-label="모범 답변 예시"
    >
      <h2 className="typo-h2 text-neutral-900">모범 답변 예시</h2>
      <Card
        role="article"
        className="flex flex-col w-full h-full p-4 sm:p-6 lg:p-10"
      >
        <p className="text-neutral-900 typo-body-lg leading-6">{answer}</p>
      </Card>
    </section>
  );
}

type PredictedFollowUpsProps = {
  items?: string[] | null;
};

function PredictedFollowUps({ items }: PredictedFollowUpsProps) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div
      className="flex flex-col gap-8 w-full max-w-6xl mx-auto"
      aria-label="예상 꼬리 질문"
    >
      <h2 className="typo-h2 text-neutral-900">예상 꼬리 질문</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 w-full">
        {items.map((it, idx) => (
          <Card
            key={`${idx}`}
            role="article"
            className="flex flex-col items-center justify-center w-full min-h-[8rem] p-6 lg:p-8 bg-white border border-brand-primary rounded-2xl shadow-sm"
          >
            <p className="text-neutral-900 typo-body-lg text-center leading-relaxed">
              {it}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}

type Props = {
  report: Report;
};

function ReportDetailPage({ report }: Props) {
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
        <VideoAnalysis currentQuestion={currentQuestion} />
        <AnswerEvaluation currentQuestion={currentQuestion} />
        <ModelAnswer answer={currentQuestion.modelAnswer} />
        <PredictedFollowUps items={currentQuestion.predictedFollowUps} />
      </div>
    </div>
  );
}

export default ReportDetailPage;
