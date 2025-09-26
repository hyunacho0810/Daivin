type QuestionButtonProps = {
  questionNumber: number;
  isActive: boolean;
  onClick: () => void;
};

export function QuestionButton({
  questionNumber,
  isActive,
  onClick,
}: QuestionButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center justify-center px-6 py-4 h-[51px] rounded-full 
        text-lg font-semibold transition-all
        ${
          isActive
            ? 'bg-neutral-900 text-white'
            : 'bg-white text-neutral-900 border-2 border-neutral-700'
        }
      `}
    >
      질문 {questionNumber}
    </button>
  );
}
