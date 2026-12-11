export interface MacroSummaryProps {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  /** Show the calories chip (default). Off where the calories are shown elsewhere on the card. */
  showCalories?: boolean;
  className?: string;
}

export function formatMacroValue(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(rounded);
}
