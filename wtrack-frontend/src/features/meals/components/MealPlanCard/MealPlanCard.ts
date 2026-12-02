import type { MealPlan, SplitDay } from '../../../../database/index.ts';
import { getSplitDayNumberLabel } from '../../../split/services/split.service.ts';

export interface MealPlanCardProps {
  plan: MealPlan;
  attachedSplitDays: readonly SplitDay[];
  onEdit: (plan: MealPlan) => void;
  onDelete: (plan: MealPlan) => void;
}

export function formatAttachedSplitDaysLabel(days: readonly SplitDay[]): string {
  if (days.length === 0) {
    return 'Not attached to any split day';
  }
  const labels = days.map((day) =>
    day.name.trim() ? `${getSplitDayNumberLabel(day.dayIndex)} (${day.name.trim()})` : getSplitDayNumberLabel(day.dayIndex),
  );
  return `Attached to ${labels.join(', ')}`;
}
