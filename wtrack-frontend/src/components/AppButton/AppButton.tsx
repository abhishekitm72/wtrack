import { Button, CircularProgress } from '@mui/material';
import {
  BUTTON_SPINNER_SIZE,
  isButtonDisabled,
  type AppButtonProps,
} from './AppButton.ts';
import './AppButton.css';

export function AppButton({
  label,
  variant = 'contained',
  color = 'primary',
  size = 'medium',
  type = 'button',
  disabled = false,
  loading = false,
  fullWidth = false,
  startIcon,
  endIcon,
  ariaLabel,
  className,
  onClick,
}: AppButtonProps) {
  const effectiveDisabled = isButtonDisabled(disabled, loading);
  const classes = [
    'wtrack-app-button',
    size === 'small' ? 'wtrack-app-button--small' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Button
      type={type}
      variant={variant}
      color={color}
      size={size}
      fullWidth={fullWidth}
      disabled={effectiveDisabled}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      startIcon={
        loading ? <CircularProgress size={BUTTON_SPINNER_SIZE} color="inherit" /> : startIcon
      }
      endIcon={loading ? undefined : endIcon}
      className={classes}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
