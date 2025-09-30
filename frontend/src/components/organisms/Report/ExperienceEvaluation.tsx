import ExperienceCard from '@/components/molecules/Report/ExperienceCard';
import type { Report } from '@/components/features/report/type';

type ExperienceEvaluationProps = {
  report: Report;
};
function ExperienceEvaluation({ report }: ExperienceEvaluationProps) {
  return (
    <section
      className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto"
      aria-label="경험 분석"
    >
      <h2 className="typo-h2 text-neutral-900">경험 분석</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <ExperienceCard
          title="소프트 스킬"
          badgeLabel={`${report.progressAnalysis.experienceAnalysis.softSkills.score}점`}
          description={
            report.progressAnalysis.experienceAnalysis.softSkills.feedback
          }
          myKeywords={
            report.progressAnalysis.experienceAnalysis.softSkills.myKeywords
          }
          requiredKeywords={
            report.progressAnalysis.experienceAnalysis.softSkills
              .requiredKeywords
          }
        />
        <ExperienceCard
          title="하드 스킬"
          badgeLabel={`${report.progressAnalysis.experienceAnalysis.hardSkills.score}점`}
          description={
            report.progressAnalysis.experienceAnalysis.hardSkills.feedback
          }
          myKeywords={
            report.progressAnalysis.experienceAnalysis.hardSkills.myKeywords
          }
          requiredKeywords={
            report.progressAnalysis.experienceAnalysis.hardSkills
              .requiredKeywords
          }
        />
      </div>
    </section>
  );
}

export default ExperienceEvaluation;
