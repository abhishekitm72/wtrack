import {
  MAX_SET_REPS,
  MAX_SET_WEIGHT_KG,
  MIN_SET_REPS,
  MIN_SET_WEIGHT_KG,
} from '../../../../constants/workout.constants.ts';
import type { WorkoutSet } from '../../../../database/index.ts';

export interface SetPatch {
  weightKg?: number;
  reps?: number;
}

/** One set's weight and reps with ± fields; the parent owns the values. */
export interface WorkoutSetRowProps {
  setNumber: number;
  weightKg: number;
  reps: number;
  weightStepKg: number;
  isPR?: boolean;
  positiveDelta?: string | null;
  weightHelperText?: string;
  disabled?: boolean;
  onChange: (patch: SetPatch) => void;
  onDelete: () => void;
}

/** A saved set: keeps its own values while typing and saves them shortly after. */
export interface LoggedSetRowProps {
  set: WorkoutSet;
  weightStepKg: number;
  isPR: boolean;
  positiveDelta: string | null;
  onSave: (setId: string, patch: SetPatch) => Promise<void>;
  onDelete: (setId: string) => Promise<void>;
}

/** Whether a change can be saved as is (the field clamps out-of-range values when it loses focus). */
export function isSavableSetPatch(patch: SetPatch): boolean {
  const weightOk =
    patch.weightKg === undefined ||
    (Number.isFinite(patch.weightKg) &&
      patch.weightKg >= MIN_SET_WEIGHT_KG &&
      patch.weightKg <= MAX_SET_WEIGHT_KG);
  const repsOk =
    patch.reps === undefined ||
    (Number.isInteger(patch.reps) && patch.reps >= MIN_SET_REPS && patch.reps <= MAX_SET_REPS);
  return weightOk && repsOk;
}
