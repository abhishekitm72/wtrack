import type { ReactNode } from 'react';

export interface AppTextFieldProps {
  id?: string;
  label: string;
  type?: 'text' | 'number' | 'email' | 'tel' | 'password';
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string | null;
  multiline?: boolean;
  rows?: number;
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
