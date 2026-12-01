import type { ButtonProps } from '@mui/material';
import type { MouseEvent, ReactNode } from 'react';

export type AppButtonVariant = 'contained' | 'outlined' | 'text';
export type AppButtonColor = 'primary' | 'secondary' | 'error' | 'inherit';
export type AppButtonSize = 'small' | 'medium' | 'large';

export interface AppButtonProps {
  label: string;
  variant?: AppButtonVariant;
  color?: AppButtonColor;
  size?: AppButtonSize;
  type?: ButtonProps['type'];
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  ariaLabel?: string;
  className?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export const BUTTON_SPINNER_SIZE = 18;

export function isButtonDisabled(disabled?: boolean, loading?: boolean): boolean {
  return Boolean(disabled || loading);
}
