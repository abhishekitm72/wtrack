export interface MacroSummaryProps {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  className?: string;
}

export function formatMacroValue(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(rounded);
}
