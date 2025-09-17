import { Outlet, useLocation } from 'react-router-dom';
import { StepIndicator } from '@/components/molecules/Interview/StepIndicator';

const STEP_ORDER = [
  'company',
  'type',
  'details',
  'environment',
  'notice',
] as const;
type StepKey = (typeof STEP_ORDER)[number];

function getCurrentStep(pathname: string): number {
  const seg = pathname.split('/').filter(Boolean); // ["interview","setup","company"]
  const key = (seg[2] ?? 'company') as StepKey;
  const idx = STEP_ORDER.indexOf(key);
  return idx >= 0 ? idx : 0;
}

function InterviewSetupLayout() {
  const { pathname } = useLocation();
  const currentStep = getCurrentStep(pathname);

  return (
    <div className="flex min-h-[calc(100svh-56px)] flex-col bg-neutral-50 overflow-x-clip">
      {/* 페이지 폭/패딩은 여기서만 관리 */}
      <main className="box-border mx-auto flex w-full max-w-screen-lg flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
        {/* 스텝 인디케이터 */}
        <div className="mx-auto mb-6 w-full max-w-3xl">
          <StepIndicator currentStep={currentStep} />
        </div>

        {/* 콘텐츠 영역: 뷰포트 높이 기준 고정값 */}
        <div className="h-[65vh] min-h-[500px] max-h-[700px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default InterviewSetupLayout;
