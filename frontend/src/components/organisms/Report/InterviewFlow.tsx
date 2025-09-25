import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Area,
  AreaChart,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { Report } from '@/components/features/report/type';

const scaleLabels = {
  1: '매우 부정',
  2: '부정',
  3: '보통',
  4: '긍정',
  5: '매우 긍정',
};

export default function InterviewFlow({ report }: { report: Report }) {
  const chartData = report.overallAnalysis.interviewFlow.timeline.map(
    (item, index) => ({
      time: index,
      scale: item.scale,
    }),
  );

  const formatYAxisLabel = (value: number) => {
    if (value === 5) return '긍정';
    if (value === 1) return '부정';
    return '';
  };

  const formatXAxisLabel = (value: number) => {
    const totalLength = report.overallAnalysis.interviewFlow.timeline.length;
    if (value === 0) return '면접 시작';
    if (value === totalLength - 1) return '면접 끝';
    return '';
  };

  // 1) 시작/끝 라벨만 안쪽으로 당겨주는 커스텀 Tick
  function XTick({ x, y, payload }: any) {
    // payload.value 는 time(index)
    const i = payload.value as number;
    const isStart = i === 0;
    const isEnd = i === chartData.length - 1;

    // 시작은 오른쪽으로, 끝은 왼쪽으로 살짝 밀기
    const shift = isStart ? 10 : isEnd ? -10 : 0;

    return (
      <text
        x={x + shift}
        y={y! + 10}
        textAnchor="middle"
        fill="#6b7280"
        fontSize={12}
      >
        {formatXAxisLabel(i)}
      </text>
    );
  }

  return (
    <div
      className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto"
      aria-label="면접 흐름 분석"
    >
      <h2 className="typo-h2 text-neutral-900">면접 흐름 분석</h2>

      <Card className="p-12">
        <div className="flex flex-col gap-12">
          {/* 텍스트 영역 */}
          <div className="flex-shrink-0">
            <p className="typo-body-lg text-neutral-900 leading-relaxed text-center">
              {report.overallAnalysis.interviewFlow.feedback}
            </p>
          </div>

          {/* 차트 영역 */}
          <div className="h-64 flex-grow">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid
                  horizontal
                  vertical={false}
                  stroke="#e5e7eb"
                  strokeDasharray="0"
                />

                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd" // 시작/끝 라벨은 유지
                  tick={<XTick />} // ✅ 커스텀 tick 사용 (그래프 폭 그대로)
                />

                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tickFormatter={formatYAxisLabel}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#6b7280', dx: -8 }} // y축은 살짝 왼쪽으로만
                  width={80}
                  tickMargin={6} // 라벨-축 간 간격
                />

                <Area
                  type="monotone"
                  dataKey="scale"
                  stroke="#004CFF"
                  strokeWidth={1.5}
                  fillOpacity={0.5}
                  fill="#DCF2FF"
                />

                <YAxis
                  yAxisId="right"
                  orientation="right"
                  width={80}
                  tick={false}
                  axisLine={false}
                  tickLine={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>
    </div>
  );
}
