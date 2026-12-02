export interface MacroProgressProps {
  proteinGrams: number;
  proteinGoal: number;
  carbsGrams: number;
  carbsGoal: number;
  fatGrams: number;
  fatGoal: number;
}

export function computeMacroFillPercent(actual: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((actual / goal) * 100)));
}

export function formatGramValue(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(rounded);
}
