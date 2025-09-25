// DetailedEvaluation.tsx
import EvaluationCard from '@/components/molecules/Report/EvaluationCard';
import type { Report } from '@/components/features/report/type';

function DetailedEvaluation({ report }: { report: Report }) {
  const evaluationData = [
    {
      title: '직무 전문성',
      score: report.overallAnalysis.scores.jobExpertise.score,
      averageScore: report.overallAnalysis.scores.jobExpertise.cohortAverage,
      description: report.overallAnalysis.scores.jobExpertise.feedback,
    },
    {
      title: '논리적 사고',
      score: report.overallAnalysis.scores.logicalThinking.score,
      averageScore: report.overallAnalysis.scores.logicalThinking.cohortAverage,
      description: report.overallAnalysis.scores.logicalThinking.feedback,
    },
    {
      title: '커뮤니케이션',
      score: report.overallAnalysis.scores.communicationSkills.score,
      averageScore:
        report.overallAnalysis.scores.communicationSkills.cohortAverage,
      description: report.overallAnalysis.scores.communicationSkills.feedback,
    },
  ];

  return (
    <div className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto">
      <h2 className="typo-h2 text-neutral-900">항목별 상세 평가</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 w-full">
        {evaluationData.map((item, index) => (
          <div key={index} className="flex">
            <EvaluationCard
              title={item.title}
              score={item.score}
              averageScore={item.averageScore}
              description={item.description}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default DetailedEvaluation;
