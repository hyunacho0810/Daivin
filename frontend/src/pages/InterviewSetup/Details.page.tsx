// import { useEffect, useMemo, useRef, useState } from 'react';
// import { ResumeOption, ResumeItemAPI, SubmissionsAPI } from '@/components/features/interview/type';
import {
  Button,
  // Label,
  // Select,
  // SelectTrigger,
  // SelectValue,
  // SelectContent,
  // SelectItem,
  // Switch,
} from '@/components/atoms/ui';

// type JobOption = {
//   jobId: number;
//   name: string;
// };

// // API 나오기 전까지 하드코딩
// const COMPANY_SLUG_TO_ID: Record<string, number> = {
//   'samsung': 1,
//   'lg-cns' : 2,
// }

function DetailsPage() {
  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="flex h-full flex-col gap-12 px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        {/* 타이틀 */}
        <h2 className="typo-h2 text-neutral-900 text-center">
          면접 조건을 선택해주세요
        </h2>

        {/* 메인영역 */}
        <div className="flex flex-col md:flex-row justify-center items-stretch gap-10"></div>

        {/* 액션 버튼 */}
        <div className="flex justify-end">
          <Button
            variant="default"
            // disabled={!selectedType}
            // onClick={handleNext}
          >
            다음
          </Button>
        </div>
      </div>
    </section>
  );
}

export default DetailsPage;
