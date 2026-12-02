import type { BodyStatCheckIn, CreateBodyStatInput } from '../../../../database/index.ts';
import type { BodyStatFormDraft } from '../../services/trends.service.ts';

export interface LogBodyStatsDialogProps {
  open: boolean;
  defaultDateKey: string;
  initialEntry: BodyStatCheckIn | null;
  defaultTargetWeightKg?: number | null;
  onClose: () => void;
  onSave: (payload: CreateBodyStatInput, editingId: string | null) => Promise<void>;
}

function formatNum(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

export function createInitialBodyStatDraft(
  defaultDateKey: string,
  entry: BodyStatCheckIn | null,
  defaultTargetWeightKg: number | null = null,
): BodyStatFormDraft {
  if (entry) {
    return {
      date: entry.date,
      bodyWeightKg: formatNum(entry.bodyWeightKg),
      bodyFatPercent: formatNum(entry.bodyFatPercent),
      neckCm: formatNum(entry.neckCm),
      chestCm: formatNum(entry.chestCm),
      bellyCm: formatNum(entry.bellyCm),
      waistCm: formatNum(entry.waistCm),
      hipCm: formatNum(entry.hipCm),
      leftArmCm: formatNum(entry.leftArmCm),
      rightArmCm: formatNum(entry.rightArmCm),
      leftThighCm: formatNum(entry.leftThighCm),
      rightThighCm: formatNum(entry.rightThighCm),
      targetWeightKg: formatNum(entry.targetWeightKg),
      note: entry.note,
    };
  }

  return {
    date: defaultDateKey,
    bodyWeightKg: '',
    bodyFatPercent: '',
    neckCm: '',
    chestCm: '',
    bellyCm: '',
    waistCm: '',
    hipCm: '',
    leftArmCm: '',
    rightArmCm: '',
    leftThighCm: '',
    rightThighCm: '',
    targetWeightKg: formatNum(defaultTargetWeightKg),
    note: '',
  };
}
