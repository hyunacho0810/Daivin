import { useParams } from 'react-router-dom';
import type { Report } from '@/components/features/report/type';
import { Card } from '@/components/ui/card';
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
    <section className="flex flex-col items-start py-2 px-0 gap-2 w-full max-w-full min-h-[25vh] sm:min-h-[20vh] lg:min-h-[25vh] bg-[#003AC0] rounded-t-2xl relative">
      <div className="flex items-center justify-center w-full h-full absolute inset-0">
        {/* 중앙 정렬된 컨테이너 */}
        <div className="flex items-center gap-8 lg:gap-12 xl:gap-16 px-4 sm:px-8 lg:px-12">
          <div className="flex-shrink-0">
            <ScoreChart score={score} size={180} colorClass="text-[#FFC107]" />
          </div>
          <h2 className="text-white font-bold typo-h2 leading-relaxed flex-1 max-w-2xl">
            " {headline} "
          </h2>
        </div>
      </div>
    </section>
  );
}

function RecommendedExperiences({ report }: Props) {
  const items = report.progressAnalysis.recommendedExperiences ?? [];

  return (
    <section
      className="flex flex-col gap-8 w-full max-w-6xl mx-auto"
      aria-label="추천 경험"
    >
      <h2 className="typo-h2 text-neutral-900">추천 경험</h2>

      <div className="flex flex-col gap-6">
        {items.length === 0 ? (
          <Card className="flex flex-col w-full h-full p-4 sm:p-6 lg:p-10">
            <p className="text-neutral-500">추천 경험이 없습니다.</p>
          </Card>
        ) : (
          items.map((it, idx) => (
            <Card
              key={`${it.experience}-${idx}`}
              role="article"
              className="flex flex-col w-full h-full p-4 sm:p-6 lg:p-10"
            >
              <h3 className="typo-h4 text-neutral-900 text-lg sm:text-xl leading-6">
                {it.experience}
              </h3>
              <p className="mt-3 text-neutral-900 typo-body-lg sm:text-base leading-6">
                {it.reason}
              </p>
            </Card>
          ))
        )}
      </div>
    </section>
  );
}

function OtherCandidatesExperiences({ report }: Props) {
  const items = report.progressAnalysis.otherCandidatesExperiences ?? null;

  return (
    <div
      className="flex flex-col gap-8 w-full max-w-6xl mx-auto"
      aria-label="타 지원자들의 주요 경험"
    >
      <h2 className="typo-h2 text-neutral-900">타 지원자들의 주요 경험</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
        {items.map((it, idx) => (
          <Card
            key={`${idx}`}
            role="article"
            className="flex flex-col items-center justify-center w-full min-h-[8rem] p-6 lg:p-8 bg-white border border-brand-primary rounded-2xl shadow-sm"
          >
            <p className="text-neutral-900 typo-body-lg text-center leading-relaxed">
              {it}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ReportSummaryPage({ report }: Props) {
  const { interviewId } = useParams<{ interviewId: string }>();

  // --------------------------
  return (
    <div className="flex flex-col bg-report-bg rounded-2xl">
      <ScoreHeader
        score={report.overallAnalysis.summary.score}
        headline={report.overallAnalysis.summary.headline}
      />
      <div className="flex flex-col gap-12 lg:gap-16 p-6 sm:p-8 lg:p-12">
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
        {/* 추천 경험 */}
        <RecommendedExperiences report={report} />
        {/* 타 지원자들의 주요 경험 */}
        <OtherCandidatesExperiences report={report} />
      </div>
    </div>
  );
}

export default ReportSummaryPage;
