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
    <div className="flex flex-wrap justify-start items-center gap-6 p-6 bg-report-bg rounded-t-2xl">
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
