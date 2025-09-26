import { Bar, BarChart, XAxis, YAxis, Cell, ReferenceLine } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import type { Bold } from 'lucide-react';

type EvaluationCardProps = {
  title: string;
  score: number;
  averageScore?: number;
  description: string;
};

const chartConfig = {
  score: {
    label: '점수',
    color: 'var(--color-brand-primary)',
  },
  average: {
    label: '평균',
    color: 'var(--color-info-light)',
  },
} satisfies ChartConfig;

function EvaluationCard({
  title,
  score,
  averageScore = 75,
  description,
}: EvaluationCardProps) {
  const chartData = [
    { name: '평균', value: averageScore },
    { name: `${score}점`, value: score },
  ];

  // 커스텀 Tick 컴포넌트
  const CustomTick = (props: any) => {
    const { x, y, payload } = props;
    const isScore = payload.value.includes('점');

    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={16}
          textAnchor="middle"
          style={{
            fontSize: '12px',
            fill: isScore ? '#004CFF' : '#707479',
            fontFamily: 'var(--font-sans)',
            fontWeight: isScore ? '600' : '400',
          }}
        >
          {payload.value}
        </text>
      </g>
    );
  };

  return (
    <Card className="flex flex-col w-full h-full p-4 sm:p-6 lg:p-10">
      <CardHeader className="flex flex-col items-start gap-4 sm:gap-6 p-0">
        <CardTitle className="typo-h4 sm:typo-h3 text-neutral-900 text-center w-full">
          {title}
        </CardTitle>

        {/* 차트 영역 */}
        <div className="w-full h-[100px] sm:h-[120px] lg:h-[125px] flex items-center justify-center">
          <ChartContainer
            config={chartConfig}
            className="w-full max-w-[180px] sm:max-w-[200px] h-full"
          >
            <BarChart
              data={chartData}
              margin={{ top: 0, right: 5, left: 5, bottom: 20 }}
              barCategoryGap="15%"
            >
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={<CustomTick />}
              />
              <YAxis hide domain={[0, 100]} />

              {/* 60점 기준선 추가 */}
              <ReferenceLine
                y={60}
                stroke="#E9EDF1" // neutral-300 색상 (옅은 회색)
                strokeDasharray="3 3" // 점선 스타일
              />

              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={50}>
                <Cell fill="#DCF2FF" />
                <Cell fill="#004CFF" />
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>
      </CardHeader>

      <CardContent className="flex-1 p-0 flex items-start">
        <p className="typo-body-lg text-neutral-900 text-center leading-relaxed w-full">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

export default EvaluationCard;
