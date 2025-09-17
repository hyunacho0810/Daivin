import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { SelectionCard } from '@/components/molecules/Interview/SelectionCard';
// 아이콘 이미지 import
import jobIcon from '@/components/atoms/Icon/InterviewSetup/job.png';
import personalityIcon from '@/components/atoms/Icon/InterviewSetup/Personality.png';
import creativityIcon from '@/components/atoms/Icon/InterviewSetup/creativity.png';

// type InterviewType = 'job' | 'creative' | 'personality' | 'executive';

// type TypeOption = {
//   type: InterviewType;
//   title: string;
//   description: string;
//   iconSrc: string;
// };

// TODO: API 연결 전까지 임시 데이터 (features/api.ts에서 실제 API 붙일 예정)
const COMPANY_INTERVIEW_TYPES = {
  samsung: [
    {
      type: 'job' as const,
      title: '직무 면접',
      description: '직무 경험과 전문성을 중심으로\n업무 역량을 평가하는 면접',
      iconSrc: jobIcon,
    },
    {
      type: 'creative' as const,
      title: '창의 면접',
      description:
        '창의적 사고와 문제해결 능력을\n사고력 문제를 통해 평가하는 면접',
      iconSrc: creativityIcon,
    },
    {
      type: 'personality' as const,
      title: '인성 면접',
      description: '지원자의 가치관, 성격, 조직 적합성을\n파악하는 면접',
      iconSrc: personalityIcon,
    },
  ],
  lgcns: [
    {
      type: 'job' as const,
      title: '직무 면접',
      description: '지원 직무와 관련된 전문 지식과\n업무 역량을 평가하는 면접',
      iconSrc: jobIcon,
    },
    {
      type: 'executive' as const,
      title: '임원 면접',
      description:
        '회사 비전과 지원자의 리더십 역량,\n성장 가능성을 평가하는 면접',
      iconSrc: personalityIcon,
    },
  ],
} as const;

function TypeSelectPage() {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // 이전 페이지에서 전달받은 회사 ID
  const companyId =
    (location.state?.companyId as keyof typeof COMPANY_INTERVIEW_TYPES) ||
    'samsung';

  // 선택된 회사에 따른 면접 유형 가져오기
  const availableTypes =
    COMPANY_INTERVIEW_TYPES[companyId] || COMPANY_INTERVIEW_TYPES.samsung;

  const handleNext = () => {
    if (!selectedType) return;
    navigate('/interview/setup/details', {
      state: {
        companyId,
        interviewType: selectedType,
      },
    });
  };

  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="grid h-full grid-rows-[auto_1fr_auto] gap-12 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        {/* 타이틀 */}
        <h2 className="typo-h2 text-neutral-900 text-center">
          어떤 면접을 연습할까요?
        </h2>

        {/* 카드 그리드 */}
        <div className="flex justify-center items-stretch gap-4 lg:gap-8">
          {availableTypes.map((option) => (
            <SelectionCard
              key={option.type}
              id={option.type}
              title={option.title}
              description={option.description}
              logoSrc={option.iconSrc}
              selected={selectedType === option.type}
              onSelect={setSelectedType}
              size="auto"
              layout="vertical"
            />
          ))}
        </div>

        {/* 액션 버튼 */}
        <div className="flex justify-end">
          <Button
            variant="default"
            disabled={!selectedType}
            onClick={handleNext}
          >
            다음
          </Button>
        </div>
      </div>
    </section>
  );
}

export default TypeSelectPage;
