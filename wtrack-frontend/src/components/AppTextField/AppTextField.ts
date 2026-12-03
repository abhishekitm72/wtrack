import type { ReactNode } from 'react';

export interface AppTextFieldOption {
  value: string;
  label: string;
}

export interface AppTextFieldProps {
  id?: string;
  label: string;
  type?: 'text' | 'number' | 'email' | 'tel' | 'password' | 'date';
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string | null;
  multiline?: boolean;
  rows?: number;
  select?: boolean;
  options?: readonly AppTextFieldOption[];
  autoComplete?: string;
  shrinkLabel?: boolean;
  required?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
  className?: string;
}

export function getTextFieldHelper(error?: string | null, helperText?: string): string | undefined {
  return error ?? helperText;
}
