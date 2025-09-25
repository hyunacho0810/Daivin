import { useParams } from 'react-router-dom';
import type { Report } from '@/components/features/report/type';
import ScoreChart from '@/components/molecules/Report/ScoreChart';
import SummaryFeedback from '@/components/organisms/Report/SummaryFeedback';
import DetailedEvaluation from '@/components/organisms/Report/DetailedEvaluation';
import NonVerbalEvaluation from '@/components/organisms/Report/NonVerbalEvaluation';
import ResponseCredibility from '@/components/organisms/Report/ResponseCredibility';
import InterviewFlow from '@/components/organisms/Report/InterviewFlow';
import ExperienceEvaluation from '@/components/organisms/Report/ExperienceEvaluation';

type Props = {
  report: Report;
};

// Moved ScoreHeader outside
type ScoreHeaderProps = {
  score: number;
  headline: string;
};

function ScoreHeader({ score, headline }: ScoreHeaderProps) {
  return (
    <section className="flex flex-col items-start py-2 px-0 gap-2 w-full max-w-[1240px] h-[200px] sm:h-[230px] lg:h-[250px] bg-[#003AC0] rounded-t-2xl relative">
      <div className="flex items-center justify-center w-full h-full absolute inset-0">
        {/* 중앙 정렬된 컨테이너 */}
        <div className="flex items-center gap-[50px] pr-[100px]">
          <ScoreChart score={score} size={200} colorClass="text-[#FFC107]" />
          <h2 className="text-white font-bold typo-h2 leading-[36px] max-w-[662px]">
            " {headline} "
          </h2>
        </div>
      </div>
    </section>
  );
}

function ReportSummaryPage({ report }: Props) {
  const { interviewId } = useParams<{ interviewId: string }>();

  // --------------------------
  return (
    <div className="flex flex-col">
      <ScoreHeader
        score={report.overallAnalysis.summary.score}
        headline={report.overallAnalysis.summary.headline}
      />
      <div className="flex flex-col gap-16 p-12 bg-report-bg">
        {/* 좋았어요/아쉬워요 */}
        <SummaryFeedback report={report} />
        {/* 항목별 상세 평가 */}
        <DetailedEvaluation report={report} />
        {/* 비언어적 요소 평가 */}
        <NonVerbalEvaluation report={report} />
        {/* 응답 신뢰도 분석 */}
        <ResponseCredibility report={report} />
        {/* 면접 흐름 */}
        <InterviewFlow report={report} />
        {/* 경험 분석 */}
        <ExperienceEvaluation report={report} />
      </div>
    </div>
  );
}

export default ReportSummaryPage;
