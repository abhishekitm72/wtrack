import {
  MAX_SET_REPS,
  MAX_SET_WEIGHT_KG,
  MIN_SET_REPS,
  MIN_SET_WEIGHT_KG,
} from '../../../../constants/workout.constants.ts';
import type { WorkoutSet } from '../../../../database/index.ts';

export interface WorkoutSetRowProps {
  set: WorkoutSet;
  isPR: boolean;
  positiveDelta: string | null;
  onSave: (setId: string, patch: { weightKg?: number; reps?: number }) => Promise<void>;
  onDelete: (setId: string) => Promise<void>;
}

export function parseWeightDraft(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const parsed = Number.parseFloat(trimmed);
  if (!Number.isFinite(parsed) || parsed < MIN_SET_WEIGHT_KG || parsed > MAX_SET_WEIGHT_KG) {
    return null;
  }
  return Math.round(parsed * 100) / 100;
}

export function parseRepsDraft(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(parsed) || parsed < MIN_SET_REPS || parsed > MAX_SET_REPS) {
    return null;
  }
  return parsed;
}
