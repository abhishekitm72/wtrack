import type { ChipProps } from '@mui/material';
import type { ReactElement } from 'react';

export type AppBadgeTone = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';

export interface AppBadgeProps {
  label: string;
  tone?: AppBadgeTone;
  variant?: ChipProps['variant'];
  size?: ChipProps['size'];
  icon?: ReactElement;
  className?: string;
}

export function getBadgeClassName(tone: AppBadgeTone, className?: string): string {
  return ['wtrack-app-badge', `wtrack-app-badge--${tone}`, className ?? '']
    .filter(Boolean)
    .join(' ');
}
