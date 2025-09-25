// src/components/molecules/Report/NonVerbalCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toHumanLabel } from '@/components/features/report/scales';
import type { ScaleLabel, HumanLabel } from '@/components/features/report/type';
import Pill, { type PillVariant } from '@/components/atoms/ui/Pill';

type Props = {
  title: string;
  icon: React.ReactNode;
  scale: ScaleLabel;
  description: string;
};

const LABEL_TO_VARIANT: Record<HumanLabel, PillVariant> = {
  '매우 나쁨': 'error',
  나쁨: 'warning',
  보통: 'neutral',
  좋음: 'success',
  '매우 좋음': 'success',
};

function NonVerbalCard({ title, icon, scale, description }: Props) {
  const statusLabel = toHumanLabel(scale);
  const variant = LABEL_TO_VARIANT[statusLabel];

  return (
    <Card className="flex flex-col w-full h-full p-4 sm:p-6 lg:p-10">
      <CardHeader className="flex flex-col items-center gap-4 sm:gap-6 p-0">
        <CardTitle className="typo-h4 sm:typo-h3 text-neutral-900 text-center w-full">
          {title}
        </CardTitle>

        <div className="flex flex-col items-center gap-5">
          {/* 아이콘 원형 배경 */}
          {icon}

          {/* 상태 뱃지 (Tailwind 토큰 기반 Pill) */}
          <Pill variant={variant} size="md" aria-label={`상태: ${statusLabel}`}>
            {statusLabel}
          </Pill>
        </div>
      </CardHeader>

      <CardContent className="flex-1 p-0 flex items-start pt-6">
        <p className="typo-body-lg text-neutral-900 text-center leading-relaxed w-full">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

export default NonVerbalCard;
