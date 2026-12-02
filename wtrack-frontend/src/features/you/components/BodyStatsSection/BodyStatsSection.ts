import type { BodyStatCheckIn } from '../../../../database/index.ts';

export interface BodyStatsSectionProps {
  checkIns: readonly BodyStatCheckIn[];
  onOpenLogDialog: () => void;
  onEditCheckIn: (entry: BodyStatCheckIn) => void;
  onDeleteCheckIn: (entry: BodyStatCheckIn) => void;
}

export interface BodyStatMeasurementChip {
  label: string;
  value: string;
}

export function getMeasurementSummaryChips(entry: BodyStatCheckIn): BodyStatMeasurementChip[] {
  const chips: BodyStatMeasurementChip[] = [];
  if (entry.bodyFatPercent !== null) {
    chips.push({ label: 'BF', value: `${entry.bodyFatPercent}%` });
  }
  if (entry.waistCm !== null) {
    chips.push({ label: 'Waist', value: `${entry.waistCm} cm` });
  }
  if (entry.chestCm !== null) {
    chips.push({ label: 'Chest', value: `${entry.chestCm} cm` });
  }
  if (entry.bellyCm !== null) {
    chips.push({ label: 'Belly', value: `${entry.bellyCm} cm` });
  }
  if (entry.hipCm !== null) {
    chips.push({ label: 'Hip', value: `${entry.hipCm} cm` });
  }
  if (entry.neckCm !== null) {
    chips.push({ label: 'Neck', value: `${entry.neckCm} cm` });
  }
  if (entry.leftArmCm !== null || entry.rightArmCm !== null) {
    const parts = [
      entry.leftArmCm !== null ? `L ${entry.leftArmCm}` : null,
      entry.rightArmCm !== null ? `R ${entry.rightArmCm}` : null,
    ].filter(Boolean);
    chips.push({ label: 'Arms', value: `${parts.join(' / ')} cm` });
  }
  if (entry.leftThighCm !== null || entry.rightThighCm !== null) {
    const parts = [
      entry.leftThighCm !== null ? `L ${entry.leftThighCm}` : null,
      entry.rightThighCm !== null ? `R ${entry.rightThighCm}` : null,
    ].filter(Boolean);
    chips.push({ label: 'Thighs', value: `${parts.join(' / ')} cm` });
  }
  return chips;
}
