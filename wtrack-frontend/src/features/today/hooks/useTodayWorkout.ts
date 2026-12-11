import { useCallback, useEffect, useState } from 'react';
import {
  addExtraExercisesToSession,
  completeExerciseWithSets,
  createExercise,
  deleteWorkoutSetAndRenumber,
  markTodayAsRestOverride,
  resolveAndSyncTodaySession,
  toggleExerciseCompletion,
  undoRestOverride,
  updateWorkoutSet,
  type CreateExerciseInput,
  type Exercise,
  type TodayWorkoutSnapshot,
  type WTrackDatabase,
} from '../../../database/index.ts';
import { toLocalDateKey } from '../../../utils/date.ts';

export interface UseTodayWorkoutResult {
  snapshot: TodayWorkoutSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  completeExercise: (
    exerciseSessionId: string,
    drafts: readonly { weightKg: number; reps: number }[],
  ) => Promise<void>;
  saveSet: (setId: string, patch: { weightKg?: number; reps?: number }) => Promise<void>;
  deleteSet: (setId: string) => Promise<void>;
  setExerciseCompleted: (exerciseSessionId: string, isCompleted: boolean) => Promise<void>;
  addExtraExercises: (exerciseIds: readonly string[]) => Promise<void>;
  quickCreateExercise: (input: CreateExerciseInput) => Promise<Exercise>;
  restToday: () => Promise<void>;
  undoRestToday: () => Promise<void>;
}

export function useTodayWorkout(
  dateKey?: string,
  database?: WTrackDatabase,
): UseTodayWorkoutResult {
  const effectiveDate = dateKey ?? toLocalDateKey(new Date());
  const [snapshot, setSnapshot] = useState<TodayWorkoutSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(
    async (showLoading: boolean) => {
      if (showLoading) {
        setLoading(true);
      }
      setError(null);
      try {
        const next = await resolveAndSyncTodaySession(effectiveDate, database);
        setSnapshot(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load today workout.');
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [effectiveDate, database],
  );

  useEffect(() => {
    void loadSnapshot(true);
  }, [loadSnapshot]);

  const refresh = useCallback(async () => {
    await loadSnapshot(false);
  }, [loadSnapshot]);

  const completeExercise = useCallback(
    async (exerciseSessionId: string, drafts: readonly { weightKg: number; reps: number }[]) => {
      await completeExerciseWithSets(exerciseSessionId, drafts, database);
      await loadSnapshot(false);
    },
    [database, loadSnapshot],
  );

  const saveSet = useCallback(
    async (setId: string, patch: { weightKg?: number; reps?: number }) => {
      const updated = await updateWorkoutSet(setId, patch, database);
      setSnapshot((prev) => {
        if (!prev) return prev;
        const currentList = prev.setsByExerciseSessionId[updated.exerciseSessionId] ?? [];
        const nextList = currentList.map((item) => (item.id === updated.id ? updated : item));
        return {
          ...prev,
          setsByExerciseSessionId: {
            ...prev.setsByExerciseSessionId,
            [updated.exerciseSessionId]: nextList,
          },
        };
      });
    },
    [database],
  );

  const deleteSet = useCallback(
    async (setId: string) => {
      await deleteWorkoutSetAndRenumber(setId, database);
      await loadSnapshot(false);
    },
    [database, loadSnapshot],
  );

  const setExerciseCompleted = useCallback(
    async (exerciseSessionId: string, isCompleted: boolean) => {
      const updated = await toggleExerciseCompletion(exerciseSessionId, isCompleted, database);
      setSnapshot((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          exerciseSessions: prev.exerciseSessions.map((es) =>
            es.id === updated.id ? updated : es,
          ),
        };
      });
    },
    [database],
  );

  const addExtraExercises = useCallback(
    async (exerciseIds: readonly string[]) => {
      if (!snapshot?.session) {
        return;
      }
      await addExtraExercisesToSession(snapshot.session.id, exerciseIds, database);
      await loadSnapshot(false);
    },
    [snapshot, database, loadSnapshot],
  );

  const quickCreateExercise = useCallback(
    async (input: CreateExerciseInput) => {
      const created = await createExercise(input, database);
      await loadSnapshot(false);
      return created;
    },
    [database, loadSnapshot],
  );

  const restToday = useCallback(async () => {
    const next = await markTodayAsRestOverride(effectiveDate, database);
    setSnapshot(next);
  }, [effectiveDate, database]);

  const undoRestToday = useCallback(async () => {
    const next = await undoRestOverride(effectiveDate, database);
    setSnapshot(next);
  }, [effectiveDate, database]);

  return {
    snapshot,
    loading,
    error,
    refresh,
    completeExercise,
    saveSet,
    deleteSet,
    setExerciseCompleted,
    addExtraExercises,
    quickCreateExercise,
    restToday,
    undoRestToday,
  };
}
