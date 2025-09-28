import { Outlet, useMatch } from 'react-router-dom';
import { StepIndicator } from '@/components/molecules/Interview/StepIndicator';

const STEP_ORDER = ['company', 'type', 'details', 'environment', 'notice'];
type StepKey = (typeof STEP_ORDER)[number];
const DEFAULT_STEP: StepKey = 'company';

// 타입 가드: 임의의 문자열이 StepKey 유니온에 속하는지 체크
function isStepKey(v: string): v is StepKey {
  return STEP_ORDER.includes(v);
}

function InterviewSetupLayout() {
  // 현재 URL이 '/interview/setup/:step' 패턴과 매치되면 매치 객체, 아니면 null
  const match = useMatch('/interview/setup/:step');

  // 매치되면 params.step을, 아니면 기본값 'company' 사용
  const raw = match?.params.step ?? DEFAULT_STEP; // { params: { step: 'type' }, ... }

  // 안전하게 유효성 체크(오타/이상값 대비) 후 인덱스 구하기
  const step: StepKey = isStepKey(raw) ? raw : DEFAULT_STEP;
  const currentStep = STEP_ORDER.indexOf(step); // 0~N

  return (
    <div className="flex min-h-[calc(100svh-56px)] flex-col bg-neutral-50 overflow-x-hidden">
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
