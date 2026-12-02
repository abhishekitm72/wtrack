import {
  NUTRITION_TREND_METRICS,
  type NutritionTrendMetricKey,
  type NutritionTrendMetricOption,
} from '../../../../constants/bodyStats.constants.ts';
import type { DailyMealLogWithSlots, NutritionGoals } from '../../../../database/index.ts';

export interface NutritionTrendsCardProps {
  todayDateKey: string;
  weeklyMealLogs: readonly DailyMealLogWithSlots[];
  goals: NutritionGoals;
  selectedMetric: NutritionTrendMetricKey;
  onSelectMetric: (metric: NutritionTrendMetricKey) => void;
}

export function getNutritionMetricMeta(
  metric: NutritionTrendMetricKey,
): NutritionTrendMetricOption {
  return (
    NUTRITION_TREND_METRICS.find((item) => item.key === metric) ?? NUTRITION_TREND_METRICS[0]
  );
}

export function formatNutritionTick(value: number, unit: 'kcal' | 'g'): string {
  if (unit === 'kcal' && value >= 1000) {
    const k = Math.round((value / 1000) * 10) / 10;
    return `${k}k`;
  }
  return `${Math.round(value)}`;
}

export function formatNutritionAverage(value: number, unit: 'kcal' | 'g'): string {
  if (unit === 'kcal') {
    return `${Math.round(value).toLocaleString()} kcal`;
  }
  return `${value} g`;
}

export function getMetricModifierClass(metric: NutritionTrendMetricKey): string {
  switch (metric) {
    case 'calories':
      return 'calories';
    case 'proteinGrams':
      return 'protein';
    case 'carbsGrams':
      return 'carbs';
    case 'fatGrams':
      return 'fat';
  }
}
