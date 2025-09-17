type QuestionPanelProps = {
  question: string;
  className?: string;
};

const QuestionPanel = ({ question, className = "" }: QuestionPanelProps) => {
  return (
    <div className={`w-full h-full bg-white rounded-2xl border border-neutral-200 shadow-sm ${className}`}>
      {/* 질문 영역만 */}
      <div className="flex items-center justify-center w-full h-full px-8 py-6 bg-neutral-300 rounded-2xl">
        <div className="text-center max-w-5xl">
          <p className="typo-h3 text-neutral-900 font-semibold">
            {question}
          </p>
        </div>
      </div>
    </div>
  );
};

export { QuestionPanel };
export type { QuestionPanelProps };