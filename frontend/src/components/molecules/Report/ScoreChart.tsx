'use client';

import { memo } from 'react';
import {
  Label,
  PolarGrid,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from 'recharts';

type Props = {
  score: number; // 예: 80
  size?: number; // 픽셀, 기본 250
  colorClass?: string;
};

function ScoreChart({ score, size = 250, colorClass = 'text-warning' }: Props) {
  const data = [{ value: score }];

  // 크기에 비례해서 radius 값들을 계산
  const scale = size / 250;
  const innerRadius = Math.round(75 * scale);
  const outerRadius = Math.round(125 * scale); // 110 -> 125로 증가
  const polarRadius = [Math.round(86 * scale), Math.round(74 * scale)];

  // 점수에 따른 endAngle 계산
  const maxAngle = 360;
  const endAngle = (score / 100) * maxAngle;

  const textSizeClass =
    size <= 150 ? 'text-xl' : size <= 200 ? 'text-2xl' : 'text-xl';

  return (
    <div style={{ width: size, height: size }} className={`${colorClass}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          data={data}
          startAngle={0}
          endAngle={endAngle}
          innerRadius={innerRadius}
          outerRadius={outerRadius}
        >
          <PolarGrid
            gridType="circle"
            radialLines={false}
            stroke="none"
            className="first:fill-transparent last:fill-background" // first:fill-muted를 transparent로 변경
            polarRadius={polarRadius}
          />
          <RadialBar
            dataKey="value"
            fill="currentColor"
            background
            cornerRadius={Math.round(10 * scale)}
          />
          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
            <Label
              content={({ viewBox }) => {
                if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                  const { cx, cy } = viewBox;
                  return (
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={cx}
                        y={cy}
                        className={`fill-foreground ${textSizeClass} font-extrabold`}
                      >
                        {score}점
                      </tspan>
                    </text>
                  );
                }
                return null;
              }}
            />
          </PolarRadiusAxis>
        </RadialBarChart>
      </ResponsiveContainer>
    </div>
  );
}
export default memo(ScoreChart);
