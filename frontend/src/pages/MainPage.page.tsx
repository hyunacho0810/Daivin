import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Pagination } from "@/components/molecules/Pagination";
import { Button } from "@/components/atoms/ui/Button";
import { getInterviews, getInterviewTypeInfo } from "../components/features/main/api";
import type { InterviewRecord } from "../components/features/main/api";

export default function MainPage() {
  // 페이지 상태
  const [page, setPage] = useState(1);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  // 페이지 크기
  const pageSize = 6; // 3x2 그리드
  const totalPages = Math.ceil(interviews.length / pageSize);

  // 현재 페이지에 표시할 데이터
  const currentPageData = interviews.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  // 더미 데이터 (개발용)
  const dummyData: InterviewRecord[] = [
    {
      id: "1",
      title: "삼성전자 소프트웨어 엔지니어 면접",
      date: "2024.03.15",
      thumbnailUrl: undefined,
      companyName: "Samsung Electronics",
      jobName: "소프트웨어 엔지니어",
      interviewType: 0
    },
    {
      id: "2",
      title: "LG CNS 백엔드 개발자 면접",
      date: "2024.03.12",
      thumbnailUrl: undefined,
      companyName: "LG CNS",
      jobName: "백엔드 개발자",
      interviewType: 1
    },
    {
      id: "3",
      title: "네이버 프론트엔드 개발자 면접",
      date: "2024.03.10",
      thumbnailUrl: undefined,
      companyName: "Naver",
      jobName: "프론트엔드 개발자",
      interviewType: 0
    }
  ];

  // 컴포넌트 마운트 시 면접 데이터 로드
  useEffect(() => {
    // 개발용: 더미 데이터 사용
    setInterviews(dummyData);
    setLoading(false);

    // 실제 API 호출 (주석 처리)
    // loadInterviews();
  }, []);

  const loadInterviews = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getInterviews();
      console.log('API 응답 데이터:', data);
      console.log('데이터 개수:', data.length);
      setInterviews(data);
    } catch (err) {
      console.error('Failed to load interviews:', err);
      setError('면접 기록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = () => {
    navigate("/interview/setup/company");
  };

  // 로딩 상태
  if (loading) {
    return (
      <main className="px-8 py-6 max-w-7xl mx-auto">
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold">면접 영상 기록</h1>
          </div>
          <div className="text-center py-12">
            <p className="text-gray-500">면접 기록을 불러오는 중...</p>
          </div>
        </div>
      </main>
    );
  }

  // 에러 상태
  if (error) {
    return (
      <main className="px-8 py-6 max-w-7xl mx-auto">
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold">면접 영상 기록</h1>
          </div>
          <div className="text-center py-12">
            <p className="text-red-500 mb-4">{error}</p>
            <Button onClick={loadInterviews}>다시 시도</Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="px-8 py-6 max-w-7xl mx-auto">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">면접 영상 기록</h1>
        </div>

        {/* 카드 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentPageData.map((record) => {
            const typeInfo = getInterviewTypeInfo(record.companyName);
            
            return (
              <div key={record.id} className="relative">
                {/* 면접 카드 */}
                <div className="border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                  {/* 썸네일 영역 */}
                  <div className="aspect-video bg-gray-100 relative">
                    {record.thumbnailUrl ? (
                      <img 
                        src={record.thumbnailUrl} 
                        alt={record.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-200">
                        <span className="text-gray-400">썸네일 없음</span>
                      </div>
                    )}
                  </div>

                  {/* 카드 내용 */}
                  <div className="p-4">
                    {/* 면접 타입 태그 */}
                    <div className="mb-3">
                      <Button
                        variant={typeInfo.variant}
                        size="sm"
                        typography="small"
                      >
                        {typeInfo.label}
                      </Button>
                    </div>

                    <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                      {record.title}
                    </h3>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>{record.companyName} - {record.jobName}</p>
                      <p>{record.date}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 빈 상태 */}
        {interviews.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">아직 면접 기록이 없습니다</p>
            <Button onClick={handleStartInterview}>
              첫 면접 시작하기
            </Button>
          </div>
        )}

        {/* 하단 영역: 페이지네이션 + 면접 시작하기 버튼 */}
        {interviews.length > 0 && (
          <div className="flex justify-between items-center mt-8">
            <div className="flex-1 flex justify-center">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                siblingCount={1}
                showFirstLast={false}
              />
            </div>
            
            <Button
              variant="default"
              onClick={handleStartInterview}
              className="ml-4"
            >
              면접 시작하기
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}