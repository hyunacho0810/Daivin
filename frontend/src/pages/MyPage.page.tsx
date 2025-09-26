import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, FileText, BarChart3 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/atoms/ui/Button';
import {
  fetchSubmissions,
  deleteSubmission,
} from '../components/features/form/api';
import type { SubmissionItem } from '../components/features/form/type';
import { updateUserName } from '../components/features/user/api';
import { getUserStatistics, type UserStatistics } from '../api/http';

// 회사 로고 이미지 import
import samsungLogo from '../components/atoms/Icon/company_logo/Samsung.png';
import lgCnsLogo from '../components/atoms/Icon/company_logo/LG_CNS.png';
import editIcon from '../assets/MyPage/edit.png';
import mypage1Icon from '../assets/MyPage/mypage_1.png';
import mypage2Icon from '../assets/MyPage/mypage_2.png';
import mypage3Icon from '../assets/MyPage/mypage_3.png';

function MyPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || '홍길동');
  const [isUpdatingName, setIsUpdatingName] = useState(false);

  // 이력서 목록 관련 상태
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasNext, setHasNext] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [originalCursor, setOriginalCursor] = useState<string | null>(null);
  const [originalHasNext, setOriginalHasNext] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<number>>(new Set());

  // 통계 데이터 관련 상태
  const [statistics, setStatistics] = useState<UserStatistics | null>(null);
  const [statisticsLoading, setStatisticsLoading] = useState(false);
  const [statisticsError, setStatisticsError] = useState<string | null>(null);

  const handleNameEdit = () => {
    setIsEditingName(true);
  };

  const handleNameSave = async () => {
    if (!editedName.trim()) {
      alert('이름을 입력해주세요.');
      return;
    }

    if (editedName === user?.name) {
      setIsEditingName(false);
      return;
    }

    setIsUpdatingName(true);

    try {
      const updatedUser = await updateUserName(editedName.trim());
      console.log('API Response:', updatedUser);

      updateUser({ name: updatedUser.name });

      setIsEditingName(false);
    } catch (err: any) {
      console.error('Failed to update name:', err);

      let errorMessage = '이름 수정에 실패했습니다.';
      if (err.response?.status === 401) {
        errorMessage = '권한이 없습니다. 다시 로그인해주세요.';
      } else if (err.response?.data?.body?.message) {
        errorMessage = err.response.data.body.message;
      }

      alert(errorMessage);
      setEditedName(user?.name || '홍길동');
    } finally {
      setIsUpdatingName(false);
    }
  };

  // 회사 등록 버튼 클릭 핸들러
  const handleCompanyRegister = (companySlug: string) => {
    navigate(`/form/${companySlug}`);
  };

  // 이력서 삭제 핸들러
  const handleDeleteSubmission = async (
    submissionId: number,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation(); // 클릭 이벤트 버블링 방지

    if (!confirm('정말로 이 이력서를 삭제하시겠습니까?')) {
      return;
    }

    setDeletingIds((prev) => new Set([...prev, submissionId]));

    try {
      await deleteSubmission(submissionId);

      // 성공적으로 삭제되면 목록에서 제거
      setSubmissions((prev) => prev.filter((item) => item.id !== submissionId));

      // 삭제 후 목록이 비어있고 더 불러올 수 있는 항목이 있다면 자동으로 로드
      if (submissions.length === 1 && hasNext && cursor) {
        loadMoreSubmissions();
      }
    } catch (err: any) {
      console.error('Failed to delete submission:', err);

      // 에러 메시지 처리
      let errorMessage = '이력서 삭제에 실패했습니다.';
      if (err.response?.status === 404) {
        errorMessage = '삭제하려는 이력서를 찾을 수 없습니다.';
      } else if (err.response?.status === 401) {
        errorMessage = '권한이 없습니다. 다시 로그인해주세요.';
      }

      setError(errorMessage);

      // 3초 후 에러 메시지 제거
      setTimeout(() => setError(null), 3000);
    } finally {
      setDeletingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(submissionId);
        return newSet;
      });
    }
  };

  // 이력서 목록 첫 로드
  const loadSubmissions = useCallback(async () => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetchSubmissions({ size: 2 });
      console.log('더보기 API 응답:', response);
      setSubmissions(response.items);
      const nextCursor = response.pageInfo.nextCursor || null;
      const nextHasNext = response.pageInfo.hasNext;

      setCursor(nextCursor);
      setHasNext(nextHasNext);

      // 원래 상태 저장
      setOriginalCursor(nextCursor);
      setOriginalHasNext(nextHasNext);
    } catch (err: any) {
      console.error('Failed to load submissions:', err);
      setError('이력서 목록을 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [loading]);

  // 더 많은 이력서 로드 (무한 스크롤)
  const loadMoreSubmissions = useCallback(async () => {
    if (loading || !hasNext || !cursor) return;

    setLoading(true);

    try {
      const response = await fetchSubmissions({
        size: 2,
        after: cursor,
      });
      setSubmissions((prev) => [...prev, ...response.items]);
      setCursor(response.pageInfo.nextCursor || null);
      setHasNext(response.pageInfo.hasNext);
      setIsExpanded(true);
    } catch (err: any) {
      console.error('Failed to load more submissions:', err);
      setError('더 많은 이력서를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [loading, hasNext, cursor]);

  // 접기 기능
  const collapseSubmissions = () => {
    setSubmissions((prev) => prev.slice(0, 2));
    setIsExpanded(false);
    // 원래 상태로 복원
    setCursor(originalCursor);
    setHasNext(originalHasNext);
  };

  // 사용자 정보가 변경될 때 editedName 업데이트
  useEffect(() => {
    if (user?.name) {
      setEditedName(user.name);
    }
  }, [user?.name]);

  // 통계 데이터 로드
  const loadStatistics = useCallback(async () => {
    if (statisticsLoading) return;

    setStatisticsLoading(true);
    setStatisticsError(null);

    try {
      const data = await getUserStatistics();
      setStatistics(data);
    } catch (err: any) {
      console.error('Failed to load statistics:', err);
      setStatisticsError('통계 데이터를 불러올 수 없습니다.');
    } finally {
      setStatisticsLoading(false);
    }
  }, [statisticsLoading]);

  // 컴포넌트 마운트 시 이력서 목록과 통계 데이터 로드
  useEffect(() => {
    loadSubmissions();
    loadStatistics();
  }, []);

  // 날짜 포맷팅 함수
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date
      .toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
      .replace(/\./g, '.')
      .slice(0, -1);
  };

  // 상태별 태그 스타일
  const getStatusButton = (status: 'SUBMITTED' | 'DRAFT') => {
    if (status === 'DRAFT') {
      return (
        <Button
          variant="secondary"
          size="sm"
          className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 h-6 pointer-events-none cursor-default"
        >
          임시저장
        </Button>
      );
    } else {
      return (
        <Button
          variant="secondary"
          size="sm"
          className="bg-green-100 text-green-800 text-xs px-2 py-1 h-6 pointer-events-none cursor-default"
        >
          완료
        </Button>
      );
    }
  };

  return (
    <div className="pt-4 pb-6 bg-gray-50 min-h-[calc(100svh-56px)]">
      <div className="max-w-6xl mx-auto px-10">
        <h1 className="text-2xl font-bold mb-4 text-gray-800 cursor-default">마이페이지</h1>

        <div className="grid grid-cols-3 gap-6">
        {/* 첫 번째 블록 - 프로필 */}
        <div className="bg-white rounded-xl p-6 shadow-md flex flex-col items-center text-center h-52">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-6 overflow-hidden">
            {user?.picture ? (
              <img
                src={user.picture}
                alt="프로필 이미지"
                className="w-full h-full object-cover"
              />
            ) : (
              <User size={40} className="text-gray-500" />
            )}
          </div>

          {isEditingName ? (
            <div className="w-full">
              {/* 이름 입력 필드와 저장 버튼을 한 줄에 배치 */}
              <div className="flex items-center gap-2 justify-center">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="text-lg font-bold text-gray-800 bg-gray-50 border border-gray-300 rounded px-2 py-1 text-center w-32"
                  autoFocus
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNameSave}
                  disabled={isUpdatingName}
                  className="text-xs border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed px-2 py-1"
                >
                  {isUpdatingName ? (
                    <div className="flex items-center gap-1">
                      <div className="animate-spin rounded-full h-2 w-2 border-b-2 border-brand-primary"></div>
                      저장
                    </div>
                  ) : (
                    '저장'
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl font-bold text-gray-800 cursor-default">
                {user?.name || '홍길동'}
              </span>
              <button
                onClick={handleNameEdit}
                className="bg-transparent border-none cursor-pointer p-1 hover:bg-gray-100 rounded"
              >
                <img src={editIcon} alt="편집" className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* 두 번째 블록 - 이력서 등록하기 */}
        <div className="col-span-2 bg-white rounded-xl p-5 shadow-md h-52">
          <h2 className="text-lg font-bold mb-4 text-gray-800 text-left cursor-default">
            이력서 등록하기
          </h2>

          <div className="flex gap-4 justify-center mt-2">
            {/* 삼성전자 DX 등록하기 */}
            <div
              className="flex flex-col items-center cursor-pointer px-6 py-3 rounded-lg transition-colors bg-gray-100 hover:bg-gray-200 flex-1 max-w-xs"
              onClick={() => handleCompanyRegister('samsungdx')}
            >
              <div className="w-12 h-12 mb-3 flex items-center justify-center bg-white rounded-full border-2 border-neutral-300">
                <img
                  src={samsungLogo}
                  alt="Samsung Logo"
                  className="w-10 h-10 object-contain"
                />
              </div>
              <span className="text-sm font-medium text-gray-800 mb-1 text-center">
                삼성전자 DX 등록하기
              </span>
              <span className="text-xs text-gray-500 text-center">
                새로운 이력서를 등록해보세요
              </span>
            </div>

            {/* LG CNS 등록하기 (비활성화) */}
            <div className="flex flex-col items-center px-6 py-3 rounded-lg transition-colors bg-gray-50 flex-1 max-w-xs opacity-50 cursor-not-allowed">
              <div className="w-12 h-12 mb-3 flex items-center justify-center relative bg-white rounded-full border-2 border-neutral-200">
                <img
                  src={lgCnsLogo}
                  alt="LG CNS Logo"
                  className="w-10 h-10 object-contain opacity-50"
                />
              </div>
              <span className="text-sm font-medium text-gray-400 mb-1 text-center">
                LG CNS 등록하기
              </span>
              <span className="text-xs text-gray-400 text-center">
                준비 중입니다
              </span>
            </div>
          </div>
        </div>

        {/* 세 번째 블록 - 내 활동 (높이 400px로 변경) */}
        <div
          className="bg-white rounded-xl p-8 shadow-md flex flex-col items-start justify-start"
          style={{ height: '400px' }}
        >
          <h2 className="text-lg font-bold text-gray-800 mb-4 cursor-default">내 활동</h2>

          {statisticsLoading ? (
            <div className="flex flex-col items-center justify-center flex-1 w-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mb-4"></div>
              <span className="text-gray-400 text-sm">불러오는 중...</span>
            </div>
          ) : statisticsError ? (
            <div className="flex flex-col items-center justify-center flex-1 w-full">
              <BarChart3 size={40} className="text-red-300 mb-4" />
              <span className="text-red-400 text-sm">{statisticsError}</span>
            </div>
          ) : statistics ? (
            <div className="flex flex-col gap-6 w-full flex-1">
              {/* 등록된 이력서 */}
              <div className="flex items-center gap-4 p-4">
                <div className="w-12 h-12 flex items-center justify-center bg-sky-100 rounded-lg">
                  <img src={mypage1Icon} alt="등록된 이력서" className="w-6 h-6 object-contain" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-800 text-sm">등록된 이력서</h3>
                  <p className="text-lg font-bold text-gray-800">{statistics.submissionCount}개</p>
                </div>
              </div>

              {/* 완료된 면접 */}
              <div className="flex items-center gap-4 p-4">
                <div className="w-12 h-12 flex items-center justify-center bg-sky-100 rounded-lg">
                  <img src={mypage2Icon} alt="완료된 면접" className="w-6 h-6 object-contain" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-800 text-sm">완료된 면접</h3>
                  <p className="text-lg font-bold text-gray-800">{statistics.interviewCount}개</p>
                </div>
              </div>

              {/* 평균점수 */}
              <div className="flex items-center gap-4 p-4">
                <div className="w-12 h-12 flex items-center justify-center bg-sky-100 rounded-lg">
                  <img src={mypage3Icon} alt="평균점수" className="w-6 h-6 object-contain" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-gray-800 text-sm">평균점수</h3>
                  <p className="text-lg font-bold text-gray-800">{statistics.averageScore}점</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 w-full">
              <FileText size={40} className="text-gray-300 mb-4" />
              <span className="text-gray-400 text-sm">데이터가 없습니다</span>
            </div>
          )}
        </div>

        {/* 네 번째 블록 - 등록된 이력서 */}
        <div
          className={`col-span-2 bg-white rounded-xl p-8 shadow-md flex flex-col items-start justify-start ${
            isExpanded ? 'min-h-[450px]' : 'h-[400px]'
          }`}
        >
          <h2 className="text-lg font-bold text-gray-800 mb-4 cursor-default">
            등록된 이력서
          </h2>

          <div className="w-full flex-1 overflow-auto">
            {error && (
              <div className="text-red-500 text-sm mb-4 p-2 bg-red-50 rounded">
                {error}
              </div>
            )}

            {loading && submissions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mb-4"></div>
                <span className="text-gray-400 text-sm">불러오는 중...</span>
              </div>
            ) : submissions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full">
                <BarChart3 size={40} className="text-gray-300 mb-4" />
                <span className="text-gray-400 text-sm">
                  등록된 이력서가 없습니다
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-4 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer"
                    onClick={() => navigate(`/form/submission/${item.id}`)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-white rounded flex items-center justify-center">
                        <img
                          src={item.companyId === 1 ? samsungLogo : lgCnsLogo}
                          alt="Company Logo"
                          className="w-8 h-8 object-contain"
                        />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-800">
                          {item.title}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {formatDate(item.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusButton(item.status)}
                      <button
                        className={`text-gray-400 hover:text-red-600 transition-colors p-1 rounded ${
                          deletingIds.has(item.id)
                            ? 'pointer-events-none opacity-50'
                            : ''
                        }`}
                        onClick={(e) => handleDeleteSubmission(item.id, e)}
                        disabled={deletingIds.has(item.id)}
                      >
                        {deletingIds.has(item.id) ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
                        ) : (
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                ))}

                {hasNext && !isExpanded && (
                  <div className="flex justify-end pt-4">
                    <Button
                      onClick={loadMoreSubmissions}
                      disabled={loading}
                      variant="ghost"
                      size="sm"
                      className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
                    >
                      {loading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>
                          <span>불러오는 중...</span>
                        </>
                      ) : (
                        <>
                          <span>펼치기</span>
                          <svg
                            className="w-4 h-4"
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
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {isExpanded && (
                  <div className="flex justify-end pt-4">
                    <Button
                      onClick={collapseSubmissions}
                      variant="ghost"
                      size="sm"
                      className="flex items-center gap-2 text-gray-600 hover:text-gray-800"
                    >
                      <span>접기</span>
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 15l7-7 7 7"
                        />
                      </svg>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

export default MyPage;