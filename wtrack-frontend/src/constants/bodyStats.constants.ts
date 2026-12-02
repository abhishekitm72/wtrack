export const MIN_BODY_WEIGHT_KG = 20;
export const MAX_BODY_WEIGHT_KG = 350;

export const MIN_BODY_FAT_PERCENT = 2;
export const MAX_BODY_FAT_PERCENT = 75;

export const MIN_MEASUREMENT_CM = 10;
export const MAX_MEASUREMENT_CM = 250;

export const MAX_BODY_STAT_NOTE_LENGTH = 200;

export type BodyTrendTimeframe = '1M' | '3M' | '6M' | 'All';

export const BODY_TREND_TIMEFRAMES: readonly BodyTrendTimeframe[] = ['1M', '3M', '6M', 'All'];

export type BodyTrendMetricKey =
  | 'bodyWeightKg'
  | 'bodyFatPercent'
  | 'waistCm'
  | 'chestCm'
  | 'bellyCm'
  | 'hipCm'
  | 'neckCm'
  | 'leftArmCm'
  | 'rightArmCm'
  | 'leftThighCm'
  | 'rightThighCm';

export interface BodyTrendMetricOption {
  key: BodyTrendMetricKey;
  label: string;
  trendTitle: string;
  emptyNoun: string;
  unit: 'kg' | '%' | 'cm';
}

export const BODY_TREND_METRICS: readonly BodyTrendMetricOption[] = [
  { key: 'bodyWeightKg', label: 'Weight', trendTitle: 'Weight Trend', emptyNoun: 'weight', unit: 'kg' },
  { key: 'bodyFatPercent', label: 'Body Fat', trendTitle: 'Body Fat Trend', emptyNoun: 'body fat', unit: '%' },
  { key: 'waistCm', label: 'Waist', trendTitle: 'Waist Trend', emptyNoun: 'waist', unit: 'cm' },
  { key: 'chestCm', label: 'Chest', trendTitle: 'Chest Trend', emptyNoun: 'chest', unit: 'cm' },
  { key: 'bellyCm', label: 'Belly', trendTitle: 'Belly Trend', emptyNoun: 'belly', unit: 'cm' },
  { key: 'hipCm', label: 'Hip', trendTitle: 'Hip Trend', emptyNoun: 'hip', unit: 'cm' },
  { key: 'neckCm', label: 'Neck', trendTitle: 'Neck Trend', emptyNoun: 'neck', unit: 'cm' },
  { key: 'leftArmCm', label: 'Left Arm', trendTitle: 'Left Arm Trend', emptyNoun: 'left arm', unit: 'cm' },
  { key: 'rightArmCm', label: 'Right Arm', trendTitle: 'Right Arm Trend', emptyNoun: 'right arm', unit: 'cm' },
  { key: 'leftThighCm', label: 'Left Thigh', trendTitle: 'Left Thigh Trend', emptyNoun: 'left thigh', unit: 'cm' },
  { key: 'rightThighCm', label: 'Right Thigh', trendTitle: 'Right Thigh Trend', emptyNoun: 'right thigh', unit: 'cm' },
];

export type NutritionTrendMetricKey = 'calories' | 'proteinGrams' | 'carbsGrams' | 'fatGrams';

export interface NutritionTrendMetricOption {
  key: NutritionTrendMetricKey;
  label: string;
  heading: string;
  unit: 'kcal' | 'g';
}

export const NUTRITION_TREND_METRICS: readonly NutritionTrendMetricOption[] = [
  { key: 'calories', label: 'Calories', heading: 'Daily Calories', unit: 'kcal' },
  { key: 'proteinGrams', label: 'Protein', heading: 'Daily Protein', unit: 'g' },
  { key: 'carbsGrams', label: 'Carbs', heading: 'Daily Carbs', unit: 'g' },
  { key: 'fatGrams', label: 'Fat', heading: 'Daily Fat', unit: 'g' },
];

export const WEEKLY_TREND_DAYS = 7;

export const CALENDAR_WEEKDAY_HEADERS: readonly string[] = [
  'SUN',
  'MON',
  'TUE',
  'WED',
  'THU',
  'FRI',
  'SAT',
];
