import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { SelectionCard } from '@/components/molecules/Interview/SelectionCard';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';

// 아이콘 이미지 import
import jobIcon from '@/components/atoms/Icon/InterviewSetup/job.png';
import personalityIcon from '@/components/atoms/Icon/InterviewSetup/Personality.png';

// import creativityIcon from '@/components/atoms/Icon/InterviewSetup/creativity.png';

type TypeOption = {
  type: number;
  title: string;
  description: string;
  iconSrc: string;
};

// TODO: API 연결 전까지 임시 데이터
const COMPANY_INTERVIEW_TYPES: Record<number, TypeOption[]> = {
  1: [
    {
      type: 0,
      title: '직무 면접',
      description: '직무 경험과 전문성을 중심으로\n업무 역량을 평가하는 면접',
      iconSrc: jobIcon,
    },
    // {
    //   type: 'creative' as const,
    //   title: '창의 면접',
    //   description:
    //     '창의적 사고와 문제해결 능력을\n사고력 문제를 통해 평가하는 면접',
    //   iconSrc: creativityIcon,
    // },
    {
      type: 1,
      title: '인성 면접',
      description: '지원자의 가치관, 성격, 조직 적합성을\n파악하는 면접',
      iconSrc: personalityIcon,
    },
  ],
  2: [
    {
      type: 0,
      title: '직무 면접',
      description: '지원 직무와 관련된 전문 지식과\n업무 역량을 평가하는 면접',
      iconSrc: jobIcon,
    },
    {
      type: 1,
      title: '임원 면접',
      description:
        '회사 비전과 지원자의 리더십 역량,\n성장 가능성을 평가하는 면접',
      iconSrc: personalityIcon,
    },
  ],
};

function TypeSelectPage() {
  const selectedType = useInterviewSetupStore((s) => s.setupData.interviewType);
  const setInterviewType = useInterviewSetupStore((s) => s.setInterviewType);
  const navigate = useNavigate();

  // 회사 id
  const companyId = useInterviewSetupStore((s) => s.setupData.companyId);

  // 선택된 회사에 따른 면접 유형 가져오기
  const availableTypes =
    companyId != null ? COMPANY_INTERVIEW_TYPES[companyId] : [];

  const handleNext = () => {
    if (selectedType == null) return;
    navigate('/interview/setup/details');
  };

  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="flex h-full flex-col gap-12 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        {/* 타이틀 */}
        <h2 className="typo-h2 text-neutral-900 text-center">
          어떤 면접을 연습할까요?
        </h2>

        {/* 카드 그리드 */}
        <div className="flex flex-1 flex-col md:flex-row justify-center items-center gap-10">
          {availableTypes.map((option) => (
            <SelectionCard
              key={option.type}
              id={option.type}
              title={option.title}
              description={option.description}
              icon={
                // ReactNode 로 전달
                <img
                  src={option.iconSrc}
                  alt={`${option.title} 아이콘`}
                  className="max-w-full max-h-full object-contain"
                />
              }
              selected={selectedType === option.type}
              onSelect={setInterviewType}
            />
          ))}
        </div>

        {/* 액션 버튼 */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="px-8 py-6 text-lg border-brand-primary text-brand-primary"
          >
            이전
          </Button>
          <Button
            variant="default"
            disabled={selectedType == null}
            onClick={handleNext}
            className="px-8 py-6 text-lg"
          >
            다음
          </Button>
        </div>
      </div>
    </section>
  );
}

export default TypeSelectPage;
