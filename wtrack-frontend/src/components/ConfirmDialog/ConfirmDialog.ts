import type { AppButtonColor } from '../AppButton/AppButton.ts';

export type ConfirmDialogTone = 'danger' | 'primary';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  warningDetail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function getConfirmButtonColor(tone: ConfirmDialogTone): AppButtonColor {
  return tone === 'danger' ? 'error' : 'primary';
}
