import { CircularProgress, Typography } from '@mui/material';
import { clampRingPercent, type ProgressRingProps } from './ProgressRing.ts';
import './ProgressRing.css';

export function ProgressRing({
  value,
  size = 64,
  thickness = 5,
  label,
  ariaLabel = 'Progress',
}: ProgressRingProps) {
  const percent = clampRingPercent(value);

  return (
    <div className="wtrack-progress-ring" role="progressbar" aria-valuenow={percent} aria-label={ariaLabel}>
      <CircularProgress
        variant="determinate"
        value={100}
        size={size}
        thickness={thickness}
        className="wtrack-progress-ring__track"
      />
      <CircularProgress
        variant="determinate"
        value={percent}
        size={size}
        thickness={thickness}
        className="wtrack-progress-ring__value"
      />
      <div className="wtrack-progress-ring__label">
        <Typography variant="caption" fontWeight={700}>
          {label ?? `${percent}%`}
        </Typography>
      </div>
    </div>
  );
}
