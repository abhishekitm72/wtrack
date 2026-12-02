import type { AlertColor } from '@mui/material';

export type AppToastSeverity = AlertColor;

export interface AppToastState {
  id: number;
  severity: AppToastSeverity;
  message: string;
}

export interface AppToastProps {
  open: boolean;
  message: string | null;
  severity?: AppToastSeverity;
  autoHideDuration?: number;
  toastKey?: number | string;
  onClose?: () => void;
}
