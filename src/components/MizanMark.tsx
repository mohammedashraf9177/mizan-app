import React from 'react';
import { ThemeMode } from '../types/mizan';

interface MizanMarkProps {
  size?: number;
  variant?: 'auto' | 'dark' | 'light';
  className?: string;
}

/**
 * Geometric 5-bar Mizan emblem matching the Android adaptive icon specification.
 * Flat, balanced, zero text, zero crescent-star, zero dome, zero gradients.
 */
export const MizanMark: React.FC<MizanMarkProps> = ({
  size = 28,
  variant = 'auto',
  className = '',
}) => {
  if (variant === 'auto') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 108 108"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 rounded-[24%] ${className}`}
      >
        <rect width="108" height="108" className="fill-[#171A18] dark:fill-[#111312]" />
        <rect
          x="42"
          y="28.75"
          width="24"
          height="6.5"
          rx="3.25"
          className="fill-[#ECEFED]"
        />
        <rect
          x="35"
          y="39.75"
          width="38"
          height="6.5"
          rx="3.25"
          className="fill-[#ECEFED]"
        />
        <rect
          x="31"
          y="50.75"
          width="46"
          height="6.5"
          rx="3.25"
          className="fill-[#7E9C8E]"
        />
        <rect
          x="35"
          y="61.75"
          width="38"
          height="6.5"
          rx="3.25"
          className="fill-[#ECEFED]"
        />
        <rect
          x="42"
          y="72.75"
          width="24"
          height="6.5"
          rx="3.25"
          className="fill-[#ECEFED]"
        />
      </svg>
    );
  }

  const isDark = variant === 'dark';
  const bg = isDark ? '#111312' : '#F4F5F3';
  const bar = isDark ? '#ECEFED' : '#1E2220';
  const accent = isDark ? '#7E9C8E' : '#4E6E61';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 108 108"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="108" height="108" fill={bg} />
      <rect x="42" y="28.75" width="24" height="6.5" rx="3.25" fill={bar} />
      <rect x="35" y="39.75" width="38" height="6.5" rx="3.25" fill={bar} />
      <rect x="31" y="50.75" width="46" height="6.5" rx="3.25" fill={accent} />
      <rect x="35" y="61.75" width="38" height="6.5" rx="3.25" fill={bar} />
      <rect x="42" y="72.75" width="24" height="6.5" rx="3.25" fill={bar} />
    </svg>
  );
};

interface AdaptiveIconPreviewProps {
  mode: ThemeMode;
  mask: 'circle' | 'squircle' | 'rounded';
}

export const AdaptiveIconPreview: React.FC<AdaptiveIconPreviewProps> = ({ mode, mask }) => {
  const radiusClass =
    mask === 'circle'
      ? 'rounded-full'
      : mask === 'squircle'
        ? 'rounded-[32%]'
        : 'rounded-[22%]';

  return (
    <div
      className={`relative h-20 w-20 overflow-hidden border border-[var(--mz-border-strong)] ${radiusClass}`}
    >
      <MizanMark size={80} variant={mode} className="block h-full w-full" />
    </div>
  );
};
