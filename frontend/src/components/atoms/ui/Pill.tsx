// src/components/atoms/ui/Pill.tsx
import React from 'react';
import { cn } from '@/lib/utils';

export type PillVariant = 'success' | 'warning' | 'error' | 'neutral' | 'info';
export type PillSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASS: Record<PillVariant, string> = {
  // 배경은 light, 텍스트는 기본 톤
  success: 'bg-success-light text-success',
  warning: 'bg-warning-light text-warning',
  error: 'bg-error-light text-error',
  info: 'bg-info-light text-info',
  neutral: 'bg-neutral-300 text-neutral-700',
};

const SIZE_CLASS: Record<PillSize, string> = {
  sm: 'px-2 py-1 text-xs leading-[14px] rounded-full',
  md: 'px-[9px] py-[5px] text-[15px] leading-[18px] rounded-full',
  lg: 'px-3 py-1.5 text-base rounded-full',
};

export type PillProps = {
  variant?: PillVariant;
  size?: PillSize;
  className?: string;
  children: React.ReactNode;
  'aria-label'?: string;
};

export default function Pill({
  variant = 'neutral',
  size = 'md',
  className,
  children,
  ...rest
}: PillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center font-semibold whitespace-nowrap',
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
