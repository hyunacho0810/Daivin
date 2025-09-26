import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/atoms/ui/Button';
import ReportSummaryPage from '../pages/Report/ReportSummary.page';
import ReportDetailPage from '../pages/Report/ReportDetail.page';
import type { Report } from '@/components/features/report/type';
import { fetchReport } from '@/components/features/report/api';

function ReportLayout() {
  const { interviewId } = useParams<{ interviewId: string }>();
  const [activeTab, setActiveTab] = useState<'summary' | 'detail'>('summary');
  const [report, setReport] = useState<Report | null>(null);

  // sticky 버튼 쪽 그림자를 위한 state/ref
  const [isShadowVisible, setIsShadowVisible] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // sticky 버튼 쪽 그림자를 위한 observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsShadowVisible(!entry.isIntersecting);
      },
      { threshold: [0] },
    );

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, []);

  // API 요청해서 데이터 로드
  useEffect(() => {
    (async () => {
      try {
        const data = await fetchReport(Number(interviewId));
        setReport(data);
      } catch (e) {
        setReport(null);
        console.error('[fetchReport] 실패:', e); // 에러로그 출력
      }
    })();
  }, [interviewId]);

  /** "YYYY-MM-DDTHH:mm:ss" → "YYYY.MM.DD" */
  function formatDotYmdFromLocalDateTime(s?: string): string {
    if (!s) return '';
    // "2025-09-25T10:00:00" → ["2025-09-25", "10:00:00"]
    const datePart = s.split('T')[0] ?? '';
    // "2025-09-25" → "2025.09.25"
    return datePart.replaceAll('-', '.');
  }
  return (
    <div className="min-h-[calc(100vh-56px)] bg-gray-50">
      {/* 전체 컨테이너 */}
      <div className="mx-auto w-full max-w-7xl px-6 py-12 md:py-16">
        {/* 메인 콘텐츠 카드 */}
        <div className="bg-white rounded-2xl shadow-lg p-10 md:p-12 lg:p-16">
          {/* 헤더 섹션 */}
          <div className="flex flex-col items-start pb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2.5">
              {report?.title} 결과
            </h1>
            <p className="text-lg font-medium text-gray-500">
              {formatDotYmdFromLocalDateTime(report?.createdAt)}
            </p>
          </div>

          {/* Sentinel element for IntersectionObserver */}
          <div ref={sentinelRef} />

          {/* 탭 네비게이션 */}
          <div
            className={`sticky top-0 z-10 flex justify-start gap-4 bg-white/90 py-4 backdrop-blur-sm -mx-10 md:-mx-12 lg:-mx-16 px-10 md:px-12 lg:px-16 transition-shadow ${
              isShadowVisible ? 'shadow-md' : ''
            }`}
          >
            <Button
              variant={activeTab === 'summary' ? 'default' : 'outline'}
              onClick={() => setActiveTab('summary')}
              className={`px-6 py-6 rounded-full text-lg font-semibold transition-all ${
                activeTab === 'summary'
                  ? 'bg-blue-600 text-white border-2 border-blue-600 hover:bg-blue-700'
                  : 'bg-white text-blue-600 border-2 border-blue-600 hover:bg-blue-50 hover:text-blue-600'
              }`}
            >
              종합 리포트
            </Button>
            <Button
              variant={activeTab === 'detail' ? 'default' : 'outline'}
              onClick={() => setActiveTab('detail')}
              className={`px-6 py-6 rounded-full text-lg font-semibold transition-all ${
                activeTab === 'detail'
                  ? 'bg-blue-600 text-white border-2 border-blue-600 hover:bg-blue-700'
                  : 'bg-white text-blue-600 border-2 border-blue-600 hover:bg-blue-50 hover:text-blue-600'
              }`}
            >
              질문별 피드백
            </Button>
          </div>

          {/* 탭 콘텐츠 */}
          <div className="flex flex-col w-full mx-auto bg-report-bg rounded-2xl">
            {report && interviewId ? (
              <>
                {activeTab === 'summary' && (
                  <ReportSummaryPage report={report} />
                )}
                {activeTab === 'detail' && (
                  <ReportDetailPage report={report} interviewId={interviewId} />
                )}
              </>
            ) : (
              <div className="p-10 text-center text-neutral-500">
                리포트를 불러오는 중이거나 표시할 데이터가 없습니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReportLayout;
