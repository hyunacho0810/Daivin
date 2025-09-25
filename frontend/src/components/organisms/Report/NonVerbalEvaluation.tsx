// src/components/organisms/Report/NonVerbalEvaluation.tsx
import { Mic, PersonStanding, Type as TypeIcon } from 'lucide-react';
import NonVerbalCard from '@/components/molecules/Report/NonVerbalCard';
import type { Report } from '@/components/features/report/type';

type NonVerbalEvaluationProps = {
  report: Report;
};

/**
 * 비언어적 요소 평가 섹션
 * - 타이틀 + 카드 3개(음성/행동/어휘)
 * - DetailedEvaluation.tsx를 참고하여 반응형으로 수정
 */
function NonVerbalEvaluation({ report }: NonVerbalEvaluationProps) {
  const { voice, behavior, vocabulary } = report.overallAnalysis.scores;

  const nonVerbalData = [
    {
      title: '음성',
      icon: (
        <div
          className="flex items-center justify-center w-[130px] h-[130px] rounded-full p-[27px] bg-[#DCF2FF]"
          aria-hidden
        >
          <Mic className="w-[50px] h-[50px]" />
        </div>
      ),
      scale: voice.scale,
      description: voice.feedback,
    },
    {
      title: '행동',
      icon: (
        <div
          className="flex items-center justify-center w-[130px] h-[130px] rounded-full p-[27px] bg-[#DCF2FF]"
          aria-hidden
        >
          <PersonStanding className="w-[50px] h-[50px]" />
        </div>
      ),
      scale: behavior.scale,
      description: behavior.feedback,
    },
    {
      title: '어휘',
      icon: (
        <div
          className="flex items-center justify-center w-[130px] h-[130px] rounded-full p-[27px] bg-[#DCF2FF]"
          aria-hidden
        >
          <TypeIcon className="w-[50px] h-[50px]" />
        </div>
      ),
      scale: vocabulary.scale,
      description: vocabulary.feedback,
    },
  ];

  return (
    <div
      className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto"
      aria-label="비언어적 요소 평가"
    >
      <h2 className="typo-h2 text-neutral-900">비언어적 요소 평가</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 w-full">
        {nonVerbalData.map((item, index) => (
          <div key={index} className="flex">
            <NonVerbalCard
              title={item.title}
              icon={item.icon}
              scale={item.scale}
              description={item.description}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default NonVerbalEvaluation;