import type { ReactNode } from 'react';

export interface AppCardProps {
  title?: ReactNode;
  description?: ReactNode;
  header?: ReactNode;
  headerAction?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  selected?: boolean;
  clickable?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

export function getAppCardClassName(
  selected?: boolean,
  clickable?: boolean,
  className?: string,
): string {
  return [
    'wtrack-app-card',
    selected ? 'wtrack-app-card--selected' : '',
    clickable ? 'wtrack-app-card--clickable' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
}
