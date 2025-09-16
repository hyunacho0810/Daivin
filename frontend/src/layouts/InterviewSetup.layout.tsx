import { Outlet, useLocation } from "react-router-dom";
import { StepIndicator } from "@/components/molecules/Interview/StepIndicator";

const STEP_ORDER = ["company", "type", "details", "environment", "notice"] as const
type StepKey = (typeof STEP_ORDER)[number]

function getCurrentStep(pathname: string): number {
  // /interview/setup/<key>
  const seg = pathname.split("/").filter(Boolean); // ["interview","setup","company"]
  const key = (seg[2] ?? "company") as StepKey;
  const idx = STEP_ORDER.indexOf(key);
  return idx >= 0 ? idx : 0;
}

function InterviewSetupLayout() {
  const { pathname } = useLocation();
  const currentStep = getCurrentStep(pathname);

  return (
    <div className="flex flex-col min-h-screen bg-neutral-50">
      {/* 페이지 좌우 여백만 주고, 폭은 아래에서 제한 */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 mx-auto">
        {/* 스텝 인디케이터는 더 슬림하게 */}
        <div className="mx-auto w-full max-w-3xl">
          <StepIndicator currentStep={currentStep} />
        </div>

        {/* 본문(기업 선택 카드 그리드 등) 영역 상한: 1024px */}
        <div className="mx-auto mt-8 w-full max-w-screen-lg min-h-[clamp(520px,70vh,752px)] flex">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default InterviewSetupLayout;