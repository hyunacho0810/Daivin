type QuestionPanelProps = {
  question: string;
  className?: string;
  children?: React.ReactNode;
};

const QuestionPanel = ({ question, className = "", children }: QuestionPanelProps) => {
  return (
    <div className={`w-full h-full bg-white rounded-2xl border border-neutral-200 shadow-sm ${className}`}>
      {/* 질문 영역 */}
      <div className="relative flex items-center justify-center w-full h-full px-8 py-6 bg-neutral-300 rounded-2xl cursor-default">
        <div className="text-center max-w-5xl">
          <p className="typo-h3 text-neutral-900 font-semibold">
            {question}
          </p>
        </div>
        {/* 버튼 영역 - 오른쪽 하단 */}
        {children && (
          <div className="absolute bottom-4 right-6">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

export { QuestionPanel };
export type { QuestionPanelProps };