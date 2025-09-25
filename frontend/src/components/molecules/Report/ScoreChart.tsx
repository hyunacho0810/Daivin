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
  const scale = size / 250; // 기본 크기(250)에 대한 비율
  const innerRadius = Math.round(80 * scale);
  const outerRadius = Math.round(110 * scale);
  const polarRadius = [Math.round(86 * scale), Math.round(74 * scale)];

  // 점수에 따른 endAngle 계산 (100점일 때 거의 완전한 원)
  const maxAngle = 360; // 완전한 원(360도)보다 약간 적게
  const endAngle = (score / 100) * maxAngle;

  // 텍스트 크기도 비례적으로 조정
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
            className="first:fill-muted last:fill-background"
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
