import { Button } from '@/components/atoms/ui';
import { TimerDisplay } from '@/components/molecules/Interview/TimerDisplay';

type InterviewHeaderProps = {
  totalSeconds: number;
  onExitInterview: () => void;
  showTimer?: boolean;
};

const InterviewHeader = ({
  totalSeconds,
  onExitInterview,
  showTimer = true,
}: InterviewHeaderProps) => {
  return (
    <div className="flex flex-col items-start pt-[2%] w-full h-16 bg-transparent">
      <div className="flex flex-row justify-end items-center w-full h-full px-6">
        {/* 오른쪽: 타이머 + 면접 나가기 버튼 */}
        <div className="flex flex-row items-center gap-12">
          {/* 타이머 */}
          {showTimer && (
            <div className="flex flex-row items-center px-5 py-1.5 gap-6 bg-white border border-neutral-300 rounded-lg shadow-md">
              <TimerDisplay totalSeconds={totalSeconds} />
            </div>
          )}

          {/* 면접 나가기 버튼 */}
          <Button
            onClick={onExitInterview}
            className="flex flex-row justify-center items-center px-4 py-2 bg-error text-white rounded-md typo-h4 font-semibold shadow-md hover:bg-error/90"
          >
            면접 나가기
          </Button>
        </div>
      </div>
    </div>
  );
};

export { InterviewHeader };
export type { InterviewHeaderProps };
