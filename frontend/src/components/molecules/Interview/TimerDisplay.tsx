// components/molecules/Interview/TimerDisplay.tsx

type TimerDisplayProps = {
  totalSeconds: number; // 총 경과 시간 (초)
  className?: string;
};

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const TimerDisplay = ({ totalSeconds, className = '' }: TimerDisplayProps) => {
  return (
    <div className={`flex items-center gap-2 cursor-default ${className}`}>
      <span className="typo-body text-neutral-700">면접 시간</span>
      <div className="px-3 py-1 bg-neutral-100 rounded-lg">
        <span className="typo-body-lg font-medium text-neutral-900">
          {formatTime(totalSeconds)}
        </span>
      </div>
    </div>
  );
};

export { TimerDisplay };
export type { TimerDisplayProps };
