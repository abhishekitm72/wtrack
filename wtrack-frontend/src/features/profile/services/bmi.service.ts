import type { AppBadgeTone } from '../../../components/index.ts';

export type BmiUnitSystem = 'metric' | 'imperial';

export type BmiCategoryId = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface BmiCategoryMeta {
  id: BmiCategoryId;
  label: string;
  rangeLabel: string;
  tone: AppBadgeTone;
}

export interface BmiResult {
  bmi: number;
  category: BmiCategoryId;
  label: string;
  tone: AppBadgeTone;
  /** Position along the 15–35 visual scale clamped to [0, 100]. */
  indicatorPercent: number;
  healthyWeightMinKg: number;
  healthyWeightMaxKg: number;
}

export const BMI_CATEGORIES: readonly BmiCategoryMeta[] = [
  { id: 'underweight', label: 'Underweight', rangeLabel: '< 18.5', tone: 'info' },
  { id: 'normal', label: 'Normal', rangeLabel: '18.5 – 24.9', tone: 'success' },
  { id: 'overweight', label: 'Overweight', rangeLabel: '25.0 – 29.9', tone: 'warning' },
  { id: 'obese', label: 'Obese', rangeLabel: '≥ 30.0', tone: 'error' },
];

const KG_PER_LB = 0.45359237;
const CM_PER_INCH = 2.54;
const SCALE_MIN_BMI = 15;
const SCALE_MAX_BMI = 35;

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function kgToLb(kg: number): number {
  return roundTo1(kg / KG_PER_LB);
}

export function lbToKg(lb: number): number {
  return roundTo1(lb * KG_PER_LB);
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / CM_PER_INCH;
  let feet = Math.floor(totalInches / 12);
  let inches = roundTo1(totalInches - feet * 12);
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = feet * 12 + inches;
  return roundTo1(totalInches * CM_PER_INCH);
}

export function getBmiCategoryMeta(bmi: number): BmiCategoryMeta {
  if (bmi < 18.5) return BMI_CATEGORIES[0];
  if (bmi < 25) return BMI_CATEGORIES[1];
  if (bmi < 30) return BMI_CATEGORIES[2];
  return BMI_CATEGORIES[3];
}

export function calculateBmi(weightKg: number, heightCm: number): BmiResult | null {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    return null;
  }

  const heightMeters = heightCm / 100;
  const rawBmi = weightKg / (heightMeters * heightMeters);
  if (!Number.isFinite(rawBmi) || rawBmi <= 0) {
    return null;
  }

  const bmi = roundTo1(rawBmi);
  const meta = getBmiCategoryMeta(bmi);
  const clampedPercent = Math.min(
    100,
    Math.max(0, Math.round(((rawBmi - SCALE_MIN_BMI) / (SCALE_MAX_BMI - SCALE_MIN_BMI)) * 100)),
  );

  return {
    bmi,
    category: meta.id,
    label: meta.label,
    tone: meta.tone,
    indicatorPercent: clampedPercent,
    healthyWeightMinKg: roundTo1(18.5 * heightMeters * heightMeters),
    healthyWeightMaxKg: roundTo1(24.9 * heightMeters * heightMeters),
  };
}
