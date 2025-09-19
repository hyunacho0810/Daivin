import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { SelectionCard } from '@/components/molecules/Interview/SelectionCard';
import samsungLogo from '@/assets/Company/samsung.png';
import lgcnsLogo from '@/assets/Company/lgcns.png';

type Company = {
  id: string;
  name: string;
  tagline: string;
  logoSrc: string;
};

// TODO: API 연결 전까지 임시 데이터 (features/api.ts에서 실제 API 붙일 예정)
const MOCK_COMPANIES: readonly Company[] = [
  {
    id: 'samsung',
    name: '삼성전자',
    tagline: '세계 1위 반도체·스마트폰 제조기업',
    logoSrc: samsungLogo,
  },
  {
    id: 'lgcns',
    name: 'LG CNS',
    tagline: 'IT 컨설팅 및 시스템 통합 전문기업',
    logoSrc: lgcnsLogo,
  },
] as const;

function CompanySelectPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleNext = () => {
    if (!selectedId) return;
    navigate('/interview/setup/type', { state: { companyId: selectedId } });
  };

  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="grid h-full grid-rows-[auto_1fr_auto] gap-12 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        {/* 타이틀 */}
        <h2 className="typo-h2 text-neutral-900 text-center">
          어느 기업의 면접을 준비하시나요?
        </h2>

        {/* 카드 그리드 */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 items-start">
          {MOCK_COMPANIES.map((company) => (
            <SelectionCard
              key={company.id}
              id={company.id}
              title={company.name}
              description={company.tagline}
              logoSrc={company.logoSrc}
              selected={selectedId === company.id}
              onSelect={setSelectedId}
              size="auto"
              layout="vertical"
            />
          ))}
        </div>

        {/* 액션 버튼 */}
        <div className="flex justify-end">
          <Button variant="default" disabled={!selectedId} onClick={handleNext}>
            다음
          </Button>
        </div>
      </div>
    </section>
  );
}

export default CompanySelectPage;
