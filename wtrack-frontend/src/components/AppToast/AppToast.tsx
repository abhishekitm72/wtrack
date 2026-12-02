import { Alert, Snackbar } from '@mui/material';
import type { AppToastProps } from './AppToast.ts';
import './AppToast.css';

const DEFAULT_AUTO_HIDE_DURATION_MS = 3500;

export function AppToast({
  open,
  message,
  severity = 'success',
  autoHideDuration = DEFAULT_AUTO_HIDE_DURATION_MS,
  toastKey,
  onClose,
}: AppToastProps) {
  const isOpen = open && Boolean(message);

  return (
    <Snackbar
      key={toastKey}
      open={isOpen}
      autoHideDuration={autoHideDuration}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      onClose={(_event, reason) => {
        if (reason === 'clickaway') return;
        onClose?.();
      }}
      className="wtrack-toast"
    >
      <Alert
        severity={severity}
        variant="filled"
        onClose={onClose}
        className="wtrack-toast__alert"
      >
        {message}
      </Alert>
    </Snackbar>
  );
}
