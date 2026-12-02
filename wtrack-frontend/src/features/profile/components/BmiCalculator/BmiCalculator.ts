export interface BmiCalculatorProps {
  savedHeightCm: number | null;
  latestWeightKg: number | null;
  fallbackWeightKg?: number | null;
  onSaveHeight: (heightCm: number | null) => Promise<void>;
}
