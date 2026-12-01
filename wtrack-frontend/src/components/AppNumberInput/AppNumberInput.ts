export interface AppNumberInputProps {
  id?: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  allowDecimal?: boolean;
  unit?: string;
  helperText?: string;
  error?: string | null;
  disabled?: boolean;
  showSteppers?: boolean;
  size?: 'small' | 'medium';
  ariaLabel?: string;
  className?: string;
}

export function clampNumberValue(value: number, min?: number, max?: number): number {
  let result = value;
  if (min !== undefined && result < min) {
    result = min;
  }
  if (max !== undefined && result > max) {
    result = max;
  }
  return result;
}

export function parseNumericInput(raw: string, allowDecimal: boolean): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return null;
  }
  const parsed = allowDecimal ? Number.parseFloat(trimmed) : Number.parseInt(trimmed, 10);
  if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
    return null;
  }
  return allowDecimal ? parsed : Math.trunc(parsed);
}

export function stepNumberValue(
  current: number,
  delta: number,
  min?: number,
  max?: number,
  allowDecimal = false,
): number {
  const next = allowDecimal ? Number((current + delta).toFixed(4)) : Math.round(current + delta);
  return clampNumberValue(next, min, max);
}
