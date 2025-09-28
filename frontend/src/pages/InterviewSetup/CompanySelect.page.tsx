import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { SelectionCard } from '@/components/molecules/Interview/SelectionCard';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';
import samsungLogo from '@/assets/Company/samsung.png';
// import lgcnsLogo from '@/assets/Company/lgcns.png';

type Company = {
  companyId: number;
  keySlug: string;
  name: string;
  tagline: string;
  logoSrc: string;
};

const MOCK_COMPANIES: readonly Company[] = [
  {
    companyId: 1,
    keySlug: 'samsung',
    name: '삼성전자',
    tagline: '세계 1위 반도체·스마트폰 제조기업',
    logoSrc: samsungLogo,
  },
  // {
  //   companyId: 2,
  //   keySlug: 'lgcns',
  //   name: 'LG CNS',
  //   tagline: 'IT 컨설팅 및 시스템 통합 전문기업',
  //   logoSrc: lgcnsLogo,
  // },
] as const;

function CompanySelectPage() {
  // 현재 선택된 카드 UI 표시를 위해 필요
  const selectedCompanyId = useInterviewSetupStore(
    (s) => s.setupData.companyId,
  );
  // 카드를 클릭했을 때 sotre 값 업데이트를 위해 필요
  const setCompany = useInterviewSetupStore((s) => s.setCompany);

  const navigate = useNavigate();

  // 다음으로 이동 시 검증
  const handleNext = () => {
    if (selectedCompanyId == null) return; // 가드
    navigate('/interview/setup/type'); // 값은 스토어에 이미 저장되어 있음
  };

  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="flex h-full flex-col gap-12 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        <h2 className="typo-h2 text-neutral-900 text-center">
          어느 기업의 면접을 준비하시나요?
        </h2>

        <div className="flex flex-1 flex-col md:flex-row justify-center items-center gap-10">
          {MOCK_COMPANIES.map((company) => (
            <SelectionCard
              key={company.companyId} // element 식별용
              id={company.companyId} // props로 넘길 값
              title={company.name}
              description={company.tagline}
              // icon에 ReactNode로 전달: <img>를 감싸서 넘김
              icon={
                <img
                  src={company.logoSrc}
                  alt={`${company.name} 로고`}
                  className="max-w-full max-h-full object-contain"
                />
              }
              selected={selectedCompanyId === company.companyId} // 선택된 상태인지 판단해 스타일 줌
              onSelect={setCompany} // SelectionCard가 넘겨주는 id를 그대로 store에 저장
            />
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            variant="default"
            disabled={selectedCompanyId == null}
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

export default CompanySelectPage;
