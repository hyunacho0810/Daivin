import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { SelectionCard } from '@/components/molecules/Interview/SelectionCard';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';
// 아이콘 이미지 import
import notice1Icon from '@/components/atoms/Icon/InterviewSetup/notice1.png';
import notice2Icon from '@/components/atoms/Icon/InterviewSetup/notice2.png';
import notice3Icon from '@/components/atoms/Icon/InterviewSetup/notice3.png';
import notice4Icon from '@/components/atoms/Icon/InterviewSetup/notice4.png';

type NoticeItem = {
  id: number;
  title: string;
  description: string;
  iconSrc: string;
};

// TODO: API 연결 전까지 임시 데이터 (features/api.ts에서 실제 API 붙일 예정)
const NOTICE_ITEMS: readonly NoticeItem[] = [
  {
    id: 1,
    title: '답변 준비 시간',
    description: '면접 질문이 끝나면,\n 5초간 답변 준비 시간이 주어집니다.',
    iconSrc: notice1Icon,
  },
  {
    id: 2,
    title: '답변 시간',
    description:
      '제한시간은 없습니다.\n 답변이 끝나면 우측 하단의 제출 버튼을 누르면 됩니다.',
    iconSrc: notice2Icon,
  },
  {
    id: 3,
    title: '중도 나가기',
    description:
      '면접이 완료되기 전 나가면,\n 응답을 완료한 문항까지 분석하여 레포트를 제공합니다.',
    iconSrc: notice3Icon,
  },
  {
    id: 4,
    title: '면접 태도',
    description:
      '면접 태도 판정을 위해,\n바른 자세로 카메라를 응시하며 면접에 응해주세요',
    iconSrc: notice4Icon,
  },
] as const;

function NoticePage() {
  const navigate = useNavigate();
  // 상태 reset
  const resetSetup = useInterviewSetupStore((s) => s.resetSetup);

  const handleStartInterview = () => {
    // UUID 생성하여 면접 세션 ID로 사용
    const sessionId = crypto.randomUUID();
    // 상태 reset
    resetSetup();
    console.log('Reset State', useInterviewSetupStore.getState().setupData);
    console.log('면접 시작:', 'Session ID:', sessionId);
    navigate(`/interview/${sessionId}`);
  };

  return (
    <section className="h-full rounded-2xl bg-white shadow-md">
      <div className="flex flex-col h-full px-6 sm:px-8 py-12 md:py-16 lg:py-20">
        {/* 타이틀 */}
        <h2 className="typo-h2 text-neutral-900 text-center mb-12">
          면접 유의사항을 확인해주세요
        </h2>

        {/* 카드 그리드 - flex로 중앙 정렬 및 균등 배치 */}
        <div className="flex-1 flex items-center justify-center">
          <div className="flex justify-center items-stretch gap-[30px] h-full">
            {NOTICE_ITEMS.map((item) => (
              <SelectionCard
                key={item.id}
                id={item.id}
                title={item.title}
                description={item.description}
                icon={
                  <img
                    src={item.iconSrc}
                    alt={`${item.title}`}
                    className="max-w-full max-h-full object-contain"
                  />
                }
                selected={false}
                onSelect={() => {}}
              />
            ))}
          </div>
        </div>

        {/* 액션 버튼 - 하단 고정 */}
        <div className="flex justify-end mt-12">
          <Button
            variant="default"
            onClick={handleStartInterview}
            className="px-8 py-6 text-lg"
          >
            면접 시작하기
          </Button>
        </div>
      </div>
    </section>
  );
}

export default NoticePage;
