import type { ReactNode } from 'react';

export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  startIcon?: ReactNode;
}

export interface AppEmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  className?: string;
}

export function hasEmptyStateActions(
  primaryAction?: EmptyStateAction,
  secondaryAction?: EmptyStateAction,
): boolean {
  return Boolean(primaryAction || secondaryAction);
}
