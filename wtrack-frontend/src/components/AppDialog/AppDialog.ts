import type { DialogProps } from '@mui/material';
import type { ReactNode } from 'react';

export interface AppDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  maxWidth?: DialogProps['maxWidth'];
  fullScreenOnMobile?: boolean;
  disableClose?: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
}

export function canCloseDialog(disableClose?: boolean): boolean {
  return !disableClose;
}
