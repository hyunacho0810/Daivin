import { useParams } from 'react-router-dom';
import type {
  Report,
  ScaleLabel,
  HumanLabel,
} from '@/components/features/report/type';
import ScoreChart from '@/components/molecules/Report/ScoreChart';
import SummaryFeedback from '@/components/organisms/Report/SummaryFeedback';

type Props = {
  report: Report;
  toHumanLabel: (s: ScaleLabel) => HumanLabel;
};

function OverallReportPage({ report, toHumanLabel }: Props) {
  const { interviewId } = useParams<{ interviewId: string }>();

  // 점수표시/헤드라인 컴포넌트
  function ScoreHeader() {
    return (
      <section className="bg-blue-800 rounded-t-2xl p-6 text-white flex items-center gap-12 px-20 py-12">
        {/* 왼쪽에 원형 차트 */}
        <ScoreChart score={report.overallAnalysis.summary.score} />
        {/* 오른쪽에 텍스트 */}
        <h2 className="typo-h1 font-bold flex-1">
          " {report.overallAnalysis.summary.headline} "
        </h2>
      </section>
    );
  }

  // --------------------------
  return (
    <div className="flex flex-col">
      <ScoreHeader />
      <div className="flex flex-col gap-16 p-12 bg-report-bg">
        {/* 좋았어요/아쉬워요 섹션 */}
        <SummaryFeedback report={report} />
      </div>
    </div>
  );
}

export default OverallReportPage;
