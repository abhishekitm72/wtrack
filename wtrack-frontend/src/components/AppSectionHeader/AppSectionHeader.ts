import type { ReactNode } from 'react';

export interface AppSectionHeaderProps {
  title: string;
  subtitle?: string;
  count?: number;
  action?: ReactNode;
  className?: string;
}

export function formatSectionCount(count?: number): string | null {
  return count !== undefined ? String(count) : null;
}
