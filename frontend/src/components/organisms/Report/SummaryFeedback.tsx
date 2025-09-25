import { CheckCircle, AlertTriangle } from 'lucide-react';
import type { Report } from '@/components/features/report/type';
import { Card } from '@/components/ui/card';

type FeedbackSectionProps = {
  title: string;
  icon: React.ReactNode;
  points: string[];
  colorClassName: string;
};

function FeedbackSection({
  title,
  icon,
  points,
  colorClassName,
}: FeedbackSectionProps) {
  return (
    <div className="flex flex-col items-start gap-8 w-full lg:w-1/2 flex-grow">
      <div className={`flex flex-row items-center gap-4 w-fit`}>
        {icon}
        <span className={`${colorClassName} typo-h2 whitespace-nowrap`}>
          {title}
        </span>
      </div>

      <div className="flex flex-col items-start gap-6 w-full">
        {points.map((item, index) => (
          <Card
            key={index}
            className="flex justify-center items-center p-6 w-full min-h-[90px]"
          >
            <p className="text-neutral-900 typo-body-lg flex-grow">{item}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

// 좋았어요 / 아쉬워요
function SummaryFeedback({ report }: { report: Report }) {
  return (
    <div className="flex flex-col lg:flex-row justify-center items-start gap-8 lg:gap-12 w-full max-w-[1140px] mx-auto">
      {/* 좋았어요 섹션 */}
      <FeedbackSection
        title="좋았어요"
        icon={
          <CheckCircle
            size={25}
            className="text-success stroke-2 flex-shrink-0"
          />
        }
        points={report.overallAnalysis.summary.positivePoints}
        colorClassName="text-success"
      />

      {/* 아쉬워요 섹션 */}
      <FeedbackSection
        title="아쉬워요"
        icon={
          <AlertTriangle
            size={25}
            className="text-error stroke-2 flex-shrink-0"
          />
        }
        points={report.overallAnalysis.summary.negativePoints}
        colorClassName="text-error"
      />
    </div>
  );
}

export default SummaryFeedback;
