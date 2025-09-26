import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import Pill from '@/components/atoms/ui/Pill';
import type { PillVariant } from '@/components/atoms/ui/Pill';

export type FeedbackCardProps = {
  category: string;
  status: string;
  statusVariant?: PillVariant;
  title: string;
  description: string;
  className?: string;
};

export default function VideoFeedbackCard({
  category,
  status,
  statusVariant = 'success',
  title,
  description,
  className,
}: FeedbackCardProps) {
  const borderColorMap: { [key: string]: string } = {
    음성: 'border-t-success',
    행동: 'border-t-warning',
    어휘: 'border-t-info',
  };

  const borderColor = borderColorMap[category] || 'border-t-gray-500';

  return (
    <Card
      className={cn(
        'flex flex-col items-center p-8 md:p-10 w-full h-full',
        'bg-white border-t-4 rounded-2xl shadow-sm',
        borderColor,
        className,
      )}
    >
      {/* 상단 영역 - 카테고리, 상태, 제목 */}
      <CardHeader className="flex flex-col items-start gap-6 md:gap-8 w-full p-0">
        {/* 카테고리와 상태뱃지 */}
        <div className="flex justify-between items-start w-full">
          <h3 className="typo-h3 text-neutral-900">{category}</h3>
          <Pill variant={statusVariant} size="md">
            {status}
          </Pill>
        </div>

        {/* 제목 */}
        <CardTitle className="typo-h4 text-neutral-900 text-center w-full">
          {title}
        </CardTitle>
      </CardHeader>

      {/* 하단 영역 - 설명 */}
      <CardContent className="flex justify-center items-center w-full h-full p-0 pt-6 md:pt-8">
        <p className="typo-body-lg text-neutral-900 flex-grow text-center">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}
