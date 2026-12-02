export interface ProgressRingProps {
  value: number;
  size?: number;
  thickness?: number;
  label?: string;
  ariaLabel?: string;
}

export function clampRingPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}
