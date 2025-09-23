import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pagination } from '@/components/molecules/Pagination';
import { Button } from '@/components/atoms/ui/Button';
import { MainCard } from '@/components/molecules/MainCard';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';

// 임시 데이터 타입
interface InterviewRecord {
  id: string;
  title: string;
  date: string;
  duration: number;
  thumbnailUrl?: string;
  isBookmarked: boolean;
}

export default function MainPage() {
  // 페이지 상태
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  // 상태 reset
  const resetSetup = useInterviewSetupStore((s) => s.resetSetup);

  // 임시 데이터 (페이지네이션 테스트를 위해 더 많은 데이터)
  const [mockData, setMockData] = useState<InterviewRecord[]>([
    {
      id: '1',
      title: '삼성전자 2025 상기면',
      date: '2025.08.09',
      duration: 523, // 8분 43초
      isBookmarked: true,
    },
    {
      id: '2',
      title: '네이버 프론트엔드 개발자 면접',
      date: '2025.08.08',
      duration: 612, // 10분 12초
      isBookmarked: false,
    },
    {
      id: '3',
      title: '카카오 백엔드 개발자 최종면접',
      date: '2025.08.07',
      duration: 892, // 14분 52초
      isBookmarked: true,
    },
    {
      id: '4',
      title: 'LG전자 AI 연구원 면접',
      date: '2025.08.06',
      duration: 445, // 7분 25초
      isBookmarked: false,
    },
    {
      id: '5',
      title: '현대자동차 소프트웨어 엔지니어',
      date: '2025.08.05',
      duration: 678, // 11분 18초
      isBookmarked: false,
    },
    {
      id: '6',
      title: '토스 프로덕트 매니저 면접',
      date: '2025.08.04',
      duration: 734, // 12분 14초
      isBookmarked: true,
    },
    {
      id: '7',
      title: 'SK하이닉스 반도체 개발자',
      date: '2025.08.03',
      duration: 556, // 9분 16초
      isBookmarked: false,
    },
    {
      id: '8',
      title: '쿠팡 풀스택 개발자',
      date: '2025.08.02',
      duration: 823, // 13분 43초
      isBookmarked: true,
    },
    {
      id: '9',
      title: '배달의민족 앱 개발자',
      date: '2025.08.01',
      duration: 467, // 7분 47초
      isBookmarked: false,
    },
    {
      id: '10',
      title: '라인 백엔드 엔지니어',
      date: '2025.07.31',
      duration: 789, // 13분 9초
      isBookmarked: true,
    },
    {
      id: '11',
      title: 'NHN 클라우드 개발자',
      date: '2025.07.30',
      duration: 634, // 10분 34초
      isBookmarked: false,
    },
    {
      id: '12',
      title: '우아한형제들 DevOps',
      date: '2025.07.29',
      duration: 723, // 12분 3초
      isBookmarked: true,
    },
    {
      id: '13',
      title: '당근마켓 프론트엔드',
      date: '2025.07.28',
      duration: 587, // 9분 47초
      isBookmarked: false,
    },
    {
      id: '14',
      title: '야놀자 서버 개발자',
      date: '2025.07.27',
      duration: 665, // 11분 5초
      isBookmarked: true,
    },
    {
      id: '15',
      title: '29CM 풀스택 개발자',
      date: '2025.07.26',
      duration: 498, // 8분 18초
      isBookmarked: false,
    },
    {
      id: '16',
      title: '하이퍼커넥트 AI 엔지니어',
      date: '2025.07.25',
      duration: 834, // 13분 54초
      isBookmarked: true,
    },
    {
      id: '17',
      title: '크래프톤 게임 개발자',
      date: '2025.07.24',
      duration: 712, // 11분 52초
      isBookmarked: false,
    },
    {
      id: '18',
      title: '넥슨 서버 프로그래머',
      date: '2025.07.23',
      duration: 589, // 9분 49초
      isBookmarked: true,
    },
    {
      id: '19',
      title: '컬리 데이터 분석가',
      date: '2025.07.22',
      duration: 645, // 10분 45초
      isBookmarked: false,
    },
    {
      id: '20',
      title: '무신사 백엔드 개발자',
      date: '2025.07.21',
      duration: 758, // 12분 38초
      isBookmarked: true,
    },
  ]);

  // 전체 아이템 수/페이지 크기로 totalPages 계산
  const pageSize = 6; // 3x2 그리드
  const totalPages = Math.ceil(mockData.length / pageSize);

  // 현재 페이지에 표시할 데이터
  const currentPageData = mockData.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const handleStartInterview = () => {
    resetSetup();
    navigate('/interview/setup/company');
  };

  const handleBookmarkToggle = (id: string) => {
    setMockData((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isBookmarked: !item.isBookmarked } : item,
      ),
    );
  };

  return (
    <main className="px-8 py-6 max-w-7xl mx-auto">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">면접 영상 기록</h1>
        </div>

        {/* 카드 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentPageData.map((record) => (
            <MainCard
              key={record.id}
              id={record.id}
              title={record.title}
              date={record.date}
              duration={record.duration}
              thumbnailUrl={record.thumbnailUrl}
              isBookmarked={record.isBookmarked}
              onBookmarkToggle={handleBookmarkToggle}
            />
          ))}
        </div>

        {/* 빈 상태 */}
        {mockData.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">아직 면접 기록이 없습니다</p>
            <Button onClick={handleStartInterview}>첫 면접 시작하기</Button>
          </div>
        )}

        {/* 하단 영역: 페이지네이션 + 면접 시작하기 버튼 */}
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
      </div>
    </main>
  );
}
