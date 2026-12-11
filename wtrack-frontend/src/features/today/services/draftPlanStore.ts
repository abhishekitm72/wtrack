import type { DraftSet } from './quickLog.service.ts';

/** An exercise card's planned rows, and the plan key they were made for. */
export interface StoredDraftPlan {
  key: string;
  drafts: DraftSet[];
  firstTime: boolean;
}

// Kept in memory only, so switching Workout/Meals or leaving Today keeps typed rows until a reload.
const plansByExerciseSessionId = new Map<string, StoredDraftPlan>();

/** The rows last shown for this exercise, if they were made for the same plan key. */
export function recallDraftPlan(exerciseSessionId: string, key: string): StoredDraftPlan | null {
  const stored = plansByExerciseSessionId.get(exerciseSessionId);
  return stored && stored.key === key ? stored : null;
}

export function rememberDraftPlan(exerciseSessionId: string, plan: StoredDraftPlan): void {
  plansByExerciseSessionId.set(exerciseSessionId, plan);
}
