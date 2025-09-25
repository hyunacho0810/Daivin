import Pill, { type PillVariant } from '@/components/atoms/ui/Pill';
import { Card } from '@/components/ui/card';
import type {
  Report,
  ScaleLabel,
  HumanLabel,
} from '@/components/features/report/type';
import { toHumanLabel } from '@/components/features/report/scales';

type Props = {
  report: Report;
};

// 0~100 또는 임의 number → 1~5 ScaleLabel로 정규화
const toScaleLabel = (raw: number): ScaleLabel => {
  if (raw <= 5) {
    const s = Math.max(1, Math.min(5, Math.round(raw)));
    return s as ScaleLabel;
  }
  const v = Math.max(0, Math.min(100, Math.round(raw)));
  const bucket = Math.min(4, Math.floor(v / 20)) + 1; // 0~19→1, 20~39→2, ..., 80~100→5
  return bucket as ScaleLabel;
};

// 1~5 → Pill 색상
const SCALE_TO_VARIANT: Record<ScaleLabel, PillVariant> = {
  1: 'error',
  2: 'warning',
  3: 'neutral',
  4: 'success',
  5: 'success',
};

export default function ResponseCredibility({ report }: Props) {
  const { responseCredibility } = report.overallAnalysis;
  const { consistencyScore, relevanceScore, credibilityFeedback, scale } =
    responseCredibility;

  const scaleLabel: ScaleLabel = toScaleLabel(scale ?? 0);
  const statusLabel: HumanLabel = toHumanLabel(scaleLabel);
  const pillVariant = SCALE_TO_VARIANT[scaleLabel];

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const metrics = [
    { label: '일관성 점수', value: clamp(consistencyScore) },
    { label: '연관성 점수', value: clamp(relevanceScore) },
  ];

  return (
    <section
      className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto"
      aria-label="응답 신뢰도 분석"
    >
      <h2 className="typo-h2 text-neutral-900">응답 신뢰도 분석</h2>

      <Card className="p-10 md:p-12 lg:p-16 flex flex-col items-center gap-12">
        {/* Top: Status Pill + Feedback */}
        <div className="w-full max-w-4xl flex flex-col items-center gap-8">
          <Pill
            variant={pillVariant}
            size="lg"
            className="min-w-[70px]"
            aria-label={`신뢰도 상태: ${statusLabel}`}
          >
            {statusLabel}
          </Pill>
          <p className="w-full typo-body-lg text-neutral-900 text-center">
            {credibilityFeedback}
          </p>
        </div>

        {/* Bottom: Scores */}
        <div className="w-full max-w-4xl flex flex-col sm:flex-row justify-center items-center gap-8 sm:gap-24">
          {metrics.map(({ label, value }) => (
            <div
              key={label}
              className="flex flex-col items-center justify-center gap-4"
              aria-label={`${label}: ${value}점`}
            >
              <div className="w-32 h-32 rounded-full bg-info-light flex items-center justify-center">
                <span className="text-3xl font-semibold text-info">
                  {value}
                </span>
              </div>
              <div className="text-center">
                <span className="text-base font-semibold text-neutral-700">
                  {label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
