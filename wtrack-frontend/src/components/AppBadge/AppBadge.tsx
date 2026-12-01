import { Chip } from '@mui/material';
import { getBadgeClassName, type AppBadgeProps } from './AppBadge.ts';
import './AppBadge.css';

export function AppBadge({
  label,
  tone = 'default',
  variant = 'filled',
  size = 'small',
  icon,
  className,
}: AppBadgeProps) {
  return (
    <Chip
      label={label}
      color={variant === 'outlined' ? tone : 'default'}
      variant={variant}
      size={size}
      icon={icon}
      className={variant === 'filled' ? getBadgeClassName(tone, className) : className}
    />
  );
}
