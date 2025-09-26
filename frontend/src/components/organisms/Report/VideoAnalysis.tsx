import VideoFeedbackCard from '@/components/molecules/Report/VideoFeedbackCard';
import type {
  QuestionAnalysis,
  HumanLabel,
} from '@/components/features/report/type';
import type { PillVariant } from '@/components/atoms/ui/Pill';
import { toHumanLabel } from '@/components/features/report/scales';

type Props = {
  currentQuestion: QuestionAnalysis;
};

// 카테고리 매핑
const CATEGORY_MAP = {
  voice: '음성',
  behavior: '행동',
  vocabulary: '어휘',
} as const;

// 라벨에 따른 variant와 테두리 색상 매핑
const LABEL_TO_VARIANT: Record<HumanLabel, PillVariant> = {
  '매우 나쁨': 'error',
  나쁨: 'warning',
  보통: 'neutral',
  좋음: 'success',
  '매우 좋음': 'success',
};

const LABEL_TO_BORDER: Record<HumanLabel, string> = {
  '매우 나쁨': 'border-t-red-500',
  나쁨: 'border-t-orange-500',
  보통: 'border-t-gray-500',
  좋음: 'border-t-green-500',
  '매우 좋음': 'border-t-emerald-500',
};

function VideoAnalysis({ currentQuestion }: Props) {
  const analysis = currentQuestion.videoAnalysis;

  // 객체를 배열로 변환
  const analysisItems = Object.entries(analysis).map(([key, value]) => ({
    key: key as keyof typeof CATEGORY_MAP,
    ...value,
  }));

  return (
    <div
      className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto"
      aria-label="영상 분석 피드백"
    >
      <h2 className="typo-h2 text-neutral-900">영상 분석 피드백</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 w-full">
        {analysisItems.map((item) => {
          const statusLabel = toHumanLabel(item.scale);
          const variant = LABEL_TO_VARIANT[statusLabel];
          const borderColor = LABEL_TO_BORDER[statusLabel];

          return (
            <div key={item.key} className="flex">
              <VideoFeedbackCard
                category={CATEGORY_MAP[item.key]}
                status={statusLabel}
                statusVariant={variant}
                title={item.headline}
                description={item.feedback}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default VideoAnalysis;
