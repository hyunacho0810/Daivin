import { useState, useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/atoms/ui/Button';
import ReportSummaryPage from '../pages/Report/ReportSummary.page';
import ReportDetailPage from '../pages/Report/ReportDetail.page';
import type {
  ScaleLabel,
  HumanLabel,
  Report,
} from '@/components/features/report/type';
import { fetchReport } from '@/components/features/report/api';
import { MOCK_REPORT } from './report.mock';

// 숫자로 오는 scale을 라벨로 변경하기 위한 상수
const SCALE_TO_LABEL: Record<ScaleLabel, HumanLabel> = {
  1: '매우 나쁨',
  2: '나쁨',
  3: '보통',
  4: '좋음',
  5: '매우 좋음',
} as const;

function ReportLayout() {
  const { interviewId } = useParams<{ interviewId: string }>();
  const [activeTab, setActiveTab] = useState<'summary' | 'detail'>('summary');
  const [report, setReport] = useState<Report>(MOCK_REPORT);
  // const [report, setReport] = useState<Report | null>(null);

  // 라벨 변경 함수(props로 내려줄 것)
  const toHumanLabel = useCallback((scale: ScaleLabel): HumanLabel => {
    return SCALE_TO_LABEL[scale];
  }, []);

  // API 요청해서 Report 데이터 로드
  // useEffect(() => {
  //   if (!interviewId) return;
  //   const id = Number(interviewId);
  //   if (Number.isNaN(id)) return;

  //   (async () => {
  //     try {
  //       const data = await fetchReport(id);
  //       setReport(data);
  //     } catch (e) {
  //       setReport(null);
  //       console.error('[fetchReport] 실패:', e); // 에러로그 출력
  //     }
  //   })();
  // }, [interviewId]);

  // console.log(report);

  return (
    <div className="min-h-[calc(100vh-56px)] bg-gray-50">
      {/* 전체 컨테이너 */}
      <div className="mx-auto w-full max-w-7xl px-6 py-12 md:py-16">
        {/* 메인 콘텐츠 카드 */}
        <div className="bg-white rounded-2xl shadow-lg p-10 md:p-12 lg:p-16">
          {/* 헤더 섹션 */}
          <div className="flex flex-col items-start pb-12">
            <h1 className="text-3xl font-bold text-gray-900 mb-2.5">
              삼성전자 DX 직무 면접 결과
            </h1>
            <p className="text-lg font-medium text-gray-500">2025.09.11</p>
          </div>

          {/* 탭 네비게이션 */}
          <div className="flex justify-start gap-4 pb-8">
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
            {/* {activeTab === 'summary' && report && ( */}
            {activeTab === 'summary' && (
              <ReportSummaryPage report={report} toHumanLabel={toHumanLabel} />
            )}
            {activeTab === 'detail' && <ReportDetailPage />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReportLayout;
export { SCALE_TO_LABEL };
