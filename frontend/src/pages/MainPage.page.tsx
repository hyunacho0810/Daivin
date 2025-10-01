import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pagination } from '@/components/molecules/Pagination';
import { Button } from '@/components/atoms/ui/Button';
import {
  getInterviews,
  getInterviewTypeInfo,
  deleteInterview,
} from '../components/features/main/api';
import type { InterviewRecord } from '../components/features/main/api';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';

export default function MainPage() {
  // store 상태
  const resetSetup = useInterviewSetupStore((s) => s.resetSetup);

  // 페이지 상태
  const [page, setPage] = useState(1);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [filteredInterviews, setFilteredInterviews] = useState<
    InterviewRecord[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // 필터 및 정렬 상태
  const [sortBy, setSortBy] = useState<'date' | 'name' | 'score'>('date');
  const [selectedCompany, setSelectedCompany] = useState<string>('전체');
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);

  // 메뉴 드롭다운 상태
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const navigate = useNavigate();

  // 페이지 크기
  const pageSize = 6; // 3x2 그리드
  const totalPages = Math.ceil(filteredInterviews.length / pageSize);

  // 현재 페이지에 표시할 데이터
  const currentPageData = filteredInterviews.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  // 컴포넌트 마운트 시 면접 데이터 로드
  useEffect(() => {
    // 실제 API 호출 (주석 처리)
    loadInterviews();
  }, []);

  // 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenMenuId(null);
      setShowCompanyDropdown(false);
    };

    if (openMenuId || showCompanyDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuId, showCompanyDropdown]);

  // 필터링 및 정렬 로직
  useEffect(() => {
    let filtered = [...interviews];

    // 회사 필터링
    if (selectedCompany !== '전체') {
      filtered = filtered.filter((interview) => {
        const typeInfo = getInterviewTypeInfo(interview.companyName);
        return typeInfo.label === selectedCompany;
      });
    }

    // 정렬
    filtered.sort((a, b) => {
      if (sortBy === 'date') {
        // 날짜 기준 내림차순 (최신순)
        return (
          new Date(b.date.replace(/\./g, '-')).getTime() -
          new Date(a.date.replace(/\./g, '-')).getTime()
        );
      } else if (sortBy === 'name') {
        // 이름 기준 오름차순
        return a.title.localeCompare(b.title, 'ko');
      } else {
        // 점수순 내림차순 (높은 점수부터)
        if (a.overallScore === null && b.overallScore === null) return 0;
        if (a.overallScore === null) return 1; // null은 맨 뒤로
        if (b.overallScore === null) return -1; // null은 맨 뒤로
        return b.overallScore - a.overallScore;
      }
    });

    setFilteredInterviews(filtered);
    setPage(1); // 필터/정렬 변경 시 첫 페이지로 이동
  }, [interviews, selectedCompany, sortBy]);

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
    resetSetup();
    navigate('/interview/setup/company');
  };

  const handleRefresh = () => {
    // 필터와 정렬 초기화
    setSelectedCompany('전체');
    setSortBy('date');
    setShowCompanyDropdown(false);
    // API 새로고침
    loadInterviews();
  };

  const handleDeleteInterview = async (id: string) => {
    if (!confirm('정말 이 면접을 삭제하시겠습니까?')) {
      return;
    }

    try {
      console.log(`면접 삭제 시도 - ID: ${id}`);
      await deleteInterview(id);
      console.log('면접 삭제 성공');
      // 삭제 후 목록 새로고침
      await loadInterviews();
      setOpenMenuId(null); // 메뉴 닫기
    } catch (error: any) {
      console.error('면접 삭제 중 오류 발생:', error);
      console.error('에러 응답:', error.response);
      const errorMsg = error.response?.data?.message || error.message || '알 수 없는 오류';
      alert(`면접 삭제에 실패했습니다.\n오류: ${errorMsg}\n상태: ${error.response?.status || 'N/A'}`);
    }
  };

  // 로딩 상태
  if (loading) {
    return (
      <main className="px-8 py-6 max-w-7xl mx-auto">
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold cursor-default">면접 영상 기록</h1>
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
            <h1 className="text-2xl font-bold cursor-default">면접 영상 기록</h1>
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
    <main className="px-8 py-6 max-w-6xl mx-auto">
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold cursor-default">면접 영상 기록</h1>
        </div>

        {/* 필터 및 정렬 버튼 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
          {/* 정렬 버튼 */}
          <div className="flex gap-2">
            <Button
              variant={sortBy === 'date' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('date')}
              className={`rounded-4xl ${sortBy === 'date' ? 'bg-black text-white hover:bg-black/90' : ''}`}
            >
              등록일 순
            </Button>
            <Button
              variant={sortBy === 'name' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('name')}
              className={`rounded-4xl ${sortBy === 'name' ? 'bg-black text-white hover:bg-black/90' : ''}`}
            >
              이름 순
            </Button>
            <Button
              variant={sortBy === 'score' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSortBy('score')}
              className={`rounded-4xl ${sortBy === 'score' ? 'bg-black text-white hover:bg-black/90' : ''}`}
            >
              점수 순
            </Button>
          </div>

          {/* 구분선 */}
          <div className="w-px h-6 bg-gray-300"></div>

          {/* 기업 필터 드롭다운 */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
              className="rounded-4xl flex items-center gap-2"
            >
              기업
              <svg
                className={`w-4 h-4 transition-transform ${showCompanyDropdown ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </Button>

            {showCompanyDropdown && (
              <div className="absolute top-full mt-1 left-0 bg-white border border-gray-200 rounded-md shadow-lg z-10 min-w-[120px]">
                <div className="py-1">
                  {['전체', '삼성 전자', 'LG CNS'].map((company) => (
                    <button
                      key={company}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 ${
                        selectedCompany === company
                          ? 'bg-gray-100 font-medium'
                          : ''
                      }`}
                      onClick={() => {
                        setSelectedCompany(company);
                        setShowCompanyDropdown(false);
                      }}
                    >
                      {company}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 필터 초기화 버튼 */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            className="flex items-center gap-2 text-gray-600"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
            필터 초기화
          </Button>
          </div>

          {/* 면접 시작하기 버튼 */}
          <Button
            variant="default"
            onClick={handleStartInterview}
            className="bg-brand-primary text-white hover:bg-brand-primary/90 cursor-pointer"
          >
            면접 시작하기
          </Button>
        </div>

        {/* 카드 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {currentPageData.map((record) => {
            const typeInfo = getInterviewTypeInfo(record.companyName);

            return (
              <div key={record.id} className="relative">
                {/* 면접 카드 */}
                <div
                  className="border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => {
                    if (record.status === 'COMPLETED') {
                      navigate(`/report/${record.id}`);
                    } else {
                      setShowModal(true);
                    }
                  }}
                >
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
                  <div className="p-4 relative">
                    {/* 메뉴 버튼 - 카드 하단 영역 우측 상단 */}
                    <div className="absolute top-3 right-3 z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation(); // 카드 클릭 이벤트 막기
                          setOpenMenuId(openMenuId === record.id ? null : record.id);
                        }}
                        className="p-1 hover:bg-gray-100 transition-colors"
                      >
                        <svg
                          className="w-4 h-4 text-gray-600"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>

                      {/* 드롭다운 메뉴 */}
                      {openMenuId === record.id && (
                        <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-20 min-w-[100px]">
                          <div className="py-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteInterview(record.id);
                              }}
                              className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                            >
                              삭제
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 면접 타입 태그 */}
                    <div className="mb-3">
                      <Button
                        variant={typeInfo.variant}
                        size="sm"
                        typography="small"
                        className="h-7 py-0 rounded-xl"
                      >
                        {typeInfo.label}
                      </Button>
                    </div>

                    <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                      {record.title}
                    </h3>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        {record.date}
                        {record.overallScore !== null && ` | ${record.overallScore}점`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 빈 상태 */}
        {filteredInterviews.length === 0 && interviews.length > 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">
              선택한 조건에 맞는 면접 기록이 없습니다
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedCompany('전체');
                setSortBy('date');
              }}
            >
              필터 초기화
            </Button>
          </div>
        )}

        {/* 빈 상태 - 전체 데이터가 없는 경우 */}
        {interviews.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">아직 면접 기록이 없습니다</p>
            <Button onClick={handleStartInterview}>첫 면접 시작하기</Button>
          </div>
        )}

        {/* 하단 영역: 페이지네이션 */}
        {filteredInterviews.length > 0 && (
          <div className="flex justify-center mt-8">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
              siblingCount={1}
              showFirstLast={false}
            />
          </div>
        )}

        {/* 모달 */}
        {showModal && (
          <div className="fixed inset-0 bg-gray-900/60 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md mx-4">
              <h3 className="text-lg font-semibold mb-4">알림</h3>
              <p className="text-gray-600 mb-6">
                아직 해당 면접의 레포트가 생성되지 않았습니다.
              </p>
              <div className="flex justify-end">
                <Button variant="default" onClick={() => setShowModal(false)}>
                  확인
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
