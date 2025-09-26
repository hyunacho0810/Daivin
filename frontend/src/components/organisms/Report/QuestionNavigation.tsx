import { QuestionButton } from '@/components/atoms/ui/QuestionButton';

type QuestionNavigationProps = {
  totalQuestions: number;
  activeQuestion: number;
  onQuestionSelect: (questionNumber: number) => void;
};

export function QuestionNavigation({
  totalQuestions,
  activeQuestion,
  onQuestionSelect,
}: QuestionNavigationProps) {
  return (
    <div className="grid w-full grid-cols-4 items-center justify-start gap-4 bg-report-bg px-6 py-6 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 sm:px-8 lg:px-12 rounded-2xl">
      {Array.from({ length: totalQuestions }, (_, i) => i + 1).map(
        (questionNum) => (
          <QuestionButton
            key={questionNum}
            questionNumber={questionNum}
            isActive={activeQuestion === questionNum}
            onClick={() => onQuestionSelect(questionNum)}
          />
        ),
      )}
    </div>
  );
}
