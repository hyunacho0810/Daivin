import type { ScaleLabel, HumanLabel } from '@/components/features/report/type';

export const SCALE_TO_LABEL: Record<ScaleLabel, HumanLabel> = {
  1: '매우 나쁨',
  2: '나쁨',
  3: '보통',
  4: '좋음',
  5: '매우 좋음',
} as const;

export const toHumanLabel = (scale: ScaleLabel): HumanLabel =>
  SCALE_TO_LABEL[scale];
