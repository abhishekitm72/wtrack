import type {
  MonthlyBodyStatsSummary,
  MonthlyCalendarData,
  MonthlyNutritionSummary,
} from '../../services/trends.service.ts';

export interface MonthlySummaryCardProps {
  calendar: MonthlyCalendarData;
  nutrition: MonthlyNutritionSummary;
  bodyStats: MonthlyBodyStatsSummary;
}

export function formatWeightDelta(deltaKg: number | null, checkInCount: number): string {
  if (checkInCount === 0) {
    return 'No check-ins';
  }
  if (deltaKg === null) {
    return `${checkInCount} check-in`;
  }
  const sign = deltaKg > 0 ? '+' : '';
  return `${sign}${deltaKg} kg (${checkInCount} check-ins)`;
}
