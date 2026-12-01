import { Alert, Typography } from '@mui/material';
import { AppButton } from '../AppButton/AppButton.tsx';
import { AppDialog } from '../AppDialog/AppDialog.tsx';
import { getConfirmButtonColor, type ConfirmDialogProps } from './ConfirmDialog.ts';
import './ConfirmDialog.css';

export function ConfirmDialog({
  open,
  title,
  message,
  warningDetail,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AppDialog
      open={open}
      title={title}
      maxWidth="xs"
      fullScreenOnMobile={false}
      disableClose={loading}
      onClose={onCancel}
      actions={
        <>
          <AppButton
            label={cancelLabel}
            variant="outlined"
            color="inherit"
            disabled={loading}
            onClick={onCancel}
          />
          <AppButton
            label={confirmLabel}
            color={getConfirmButtonColor(tone)}
            loading={loading}
            onClick={onConfirm}
          />
        </>
      }
    >
      <div className="wtrack-confirm-dialog__body">
        <Typography variant="body1">{message}</Typography>
        {warningDetail ? <Alert severity="warning">{warningDetail}</Alert> : null}
      </div>
    </AppDialog>
  );
}
