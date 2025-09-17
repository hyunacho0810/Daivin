const DEFAULT_STEPS = [
  '기업선택',
  '면접전형',
  '세부설정',
  '환경점검',
  '유의사항',
] as const;

type StepIndicatorProps = {
  /** 0-based index */
  currentStep: number;
  /** 라벨 커스터마이즈 가능 (기본값: DEFAULT_STEPS) */
  steps?: readonly string[];
  className?: string;
};

function StepIndicator({
  currentStep,
  steps = DEFAULT_STEPS,
  className,
}: StepIndicatorProps) {
  return (
    <nav aria-label="인터뷰 셋업 단계" className={className}>
      <div className="relative mx-auto w-full max-w-3xl rounded-lg bg-transparent shadow-elev-1 p-4 overflow-x-clip">
        {/* 중앙 레일 */}
        <div className="absolute inset-x-0 top-10 mx-auto h-0 w-[90%] border-t-2 border-brand-primary" />
        {/* 스텝들 */}
        <ol className="relative flex items-center justify-between">
          {steps.map((label, idx) => {
            const isCurrent = idx === currentStep;
            const isDone = idx < currentStep;

            const dot =
              isCurrent || isDone
                ? 'bg-brand-primary text-white'
                : 'bg-white border-2 border-brand-primary text-brand-primary';

            return (
              <li key={label} className="flex flex-col items-center gap-2">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full ${dot}`}
                >
                  <span className="typo-h4">{idx + 1}</span>
                </div>
                <span className="text-center text-neutral-700 typo-body">
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

export { StepIndicator };
export type { StepIndicatorProps };
