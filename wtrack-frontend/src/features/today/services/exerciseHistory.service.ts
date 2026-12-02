import {
  FALLBACK_SET_REPS,
  FALLBACK_SET_WEIGHT_KG,
} from '../../../constants/workout.constants.ts';
import type { ExerciseHistorySession, WorkoutSet } from '../../../database/types.ts';

export interface SetPrefill {
  weightKg: number;
  reps: number;
}

export interface ExerciseAnalytics {
  maxPreviousWeightKg: number | null;
  prSetIds: Set<string>;
  hasPR: boolean;
  positiveDeltaBySetId: Record<string, string>;
}

export function formatWeightKg(weightKg: number): string {
  const rounded = Math.round(weightKg * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Computes total workout volume in kilograms (`sum(weightKg * reps)`)
 * across all logged sets in a workout session.
 */
export function computeWorkoutVolumeKg(
  setsByExerciseSessionId: Readonly<Record<string, readonly WorkoutSet[]>>,
): number {
  let total = 0;
  for (const sets of Object.values(setsByExerciseSessionId)) {
    for (const set of sets) {
      if (set.weightKg > 0 && set.reps > 0) {
        total += set.weightKg * set.reps;
      }
    }
  }
  return Math.round(total * 100) / 100;
}

export function formatVolumeKg(volumeKg: number): string {
  const rounded = Math.round(volumeKg * 100) / 100;
  return `${new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(rounded)} kg`;
}

/**
 * Computes prefill values for a new set according to native priority:
 * 1. Last set of the current exercise session
 * 2. Most recent historical set for that exercise
 * 3. Native fallback: 20.0 kg and 10 reps
 */
export function computeNextSetPrefill(
  currentSets: readonly WorkoutSet[],
  historySessions: readonly ExerciseHistorySession[],
): SetPrefill {
  if (currentSets.length > 0) {
    const sorted = [...currentSets].sort((a, b) => a.setNumber - b.setNumber);
    const last = sorted[sorted.length - 1];
    return { weightKg: last.weightKg, reps: last.reps };
  }

  for (const session of historySessions) {
    if (session.sets.length > 0) {
      const sorted = [...session.sets].sort((a, b) => a.setNumber - b.setNumber);
      const latestSet = sorted[sorted.length - 1];
      return { weightKg: latestSet.weightKg, reps: latestSet.reps };
    }
  }

  return {
    weightKg: FALLBACK_SET_WEIGHT_KG,
    reps: FALLBACK_SET_REPS,
  };
}

/**
 * Computes PR flags and positive same-set-number weight deltas against
 * previous non-empty sessions (sorted newest-first, excluding current session).
 */
export function computeExerciseAnalytics(
  currentSets: readonly WorkoutSet[],
  historySessions: readonly ExerciseHistorySession[],
): ExerciseAnalytics {
  let maxPreviousWeightKg: number | null = null;

  for (const session of historySessions) {
    for (const set of session.sets) {
      if (set.weightKg > 0 && (maxPreviousWeightKg === null || set.weightKg > maxPreviousWeightKg)) {
        maxPreviousWeightKg = set.weightKg;
      }
    }
  }

  const prSetIds = new Set<string>();
  const positiveDeltaBySetId: Record<string, string> = {};

  const mostRecentSession = historySessions[0];
  const prevBySetNumber = new Map<number, WorkoutSet>();
  if (mostRecentSession) {
    for (const prevSet of mostRecentSession.sets) {
      prevBySetNumber.set(prevSet.setNumber, prevSet);
    }
  }

  for (const set of currentSets) {
    if (maxPreviousWeightKg !== null && set.weightKg > maxPreviousWeightKg && set.weightKg > 0) {
      prSetIds.add(set.id);
    }

    const prevSameSet = prevBySetNumber.get(set.setNumber);
    if (prevSameSet && prevSameSet.weightKg > 0 && set.weightKg > 0) {
      const delta = Math.round((set.weightKg - prevSameSet.weightKg) * 100) / 100;
      if (delta > 0) {
        positiveDeltaBySetId[set.id] = `+${formatWeightKg(delta)} kg`;
      }
    }
  }

  return {
    maxPreviousWeightKg,
    prSetIds,
    hasPR: prSetIds.size > 0,
    positiveDeltaBySetId,
  };
}
