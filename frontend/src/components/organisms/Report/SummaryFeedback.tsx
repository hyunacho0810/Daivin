import { CheckCircle, AlertTriangle } from 'lucide-react';
import type { Report } from '@/components/features/report/type';

// 좋았어요 / 아쉬워요
function SummaryFeedback({ report }: { report: Report }) {
  return (
    <div className="flex flex-col lg:flex-row justify-center items-start gap-6 lg:gap-[45px] w-full max-w-[1140px] mx-auto">
      {/* 좋았어요 섹션 */}
      <div className="flex flex-col items-start gap-[14px] w-full lg:w-1/2 flex-grow">
        <div className="flex flex-row items-center gap-[14px] w-fit">
          <CheckCircle
            size={25}
            className="text-success stroke-2 flex-shrink-0"
          />
          <span className="text-success typo-h2 whitespace-nowrap">
            좋았어요
          </span>
        </div>

        <div className="flex flex-col items-start p-[5px] gap-[25px] w-full">
          {report.overallAnalysis.summary.positivePoints.map((item, index) => (
            <div
              key={index}
              className="card-report flex flex-row justify-center items-center px-6 lg:px-[30px] py-4 lg:py-[25px] w-full min-h-[90px] bg-white"
            >
              <p className="text-neutral-900 typo-body-lg flex-grow">{item}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 아쉬워요 섹션 */}
      <div className="flex flex-col items-start gap-[14px] w-full lg:w-1/2 flex-grow">
        <div className="flex flex-row items-center gap-[14px] w-fit">
          <AlertTriangle
            size={25}
            className="text-error stroke-2 flex-shrink-0"
          />
          <span className="text-error typo-h2 whitespace-nowrap">아쉬워요</span>
        </div>

        <div className="flex flex-col items-start p-[5px] gap-[25px] w-full">
          {report.overallAnalysis.summary.negativePoints.map((item, index) => (
            <div
              key={index}
              className="card-report flex flex-row justify-center items-center px-6 lg:px-[30px] py-4 lg:py-[25px] w-full min-h-[90px] bg-white"
            >
              <p className="text-neutral-900 typo-body-lg flex-grow">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SummaryFeedback;
