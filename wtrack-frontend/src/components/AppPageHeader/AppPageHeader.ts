import type { ReactNode } from 'react';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

export interface AppPageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: readonly BreadcrumbItem[];
  onBack?: () => void;
  backLabel?: string;
  actions?: ReactNode;
  className?: string;
}

export function hasBreadcrumbs(breadcrumbs?: readonly BreadcrumbItem[]): boolean {
  return Boolean(breadcrumbs && breadcrumbs.length > 0);
}
