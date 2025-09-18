import { useState } from "react";
import { Pagination, PaginationInfo } from "@/components/molecules/Pagination";

export default function MainPage() {
  // 페이지 상태
  const [page, setPage] = useState(1);

  // 전체 아이템 수/페이지 크기로 totalPages 계산
  const totalItems = 128;
  const pageSize = 10;
  const totalPages = Math.ceil(totalItems / pageSize);

  return (
    <main className="p-6 space-y-3">
      <h1 className="text-2xl font-bold">면접 영상 기록</h1>

      {/* 페이지 정보(선택) */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
        showFirstLast
        siblingCount={1}
      />

      {/* 네가 만든 컴포넌트 그대로 사용 */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
        siblingCount={1}       // 옵션
        showFirstLast={false}  // 옵션 (코드상 아직 버튼은 없음)
        className="mt-2"
      />
    </main>
  );
}
