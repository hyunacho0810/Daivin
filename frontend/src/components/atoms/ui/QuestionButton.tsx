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
  const baseClasses =
    'flex items-center justify-center w-24 h-12 rounded-full btn-text-lg transition-all border-2';
  const activeClasses = 'bg-neutral-900 text-white border-neutral-900';
  const inactiveClasses = 'bg-white text-neutral-900 border-neutral-700';

  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
    >
      질문 {questionNumber}
    </button>
  );
}
