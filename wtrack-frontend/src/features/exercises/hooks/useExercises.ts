import { useCallback, useEffect, useState } from 'react';
import {
  createExercise,
  deleteExercise,
  getAllExercises,
  getExerciseUsageCount,
  updateExercise,
  type CreateExerciseInput,
  type Exercise,
  type UpdateExerciseInput,
  type WTrackDatabase,
} from '../../../database/index.ts';

export interface UseExercisesResult {
  exercises: Exercise[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addExercise: (input: CreateExerciseInput) => Promise<Exercise>;
  editExercise: (id: string, patch: UpdateExerciseInput) => Promise<Exercise>;
  removeExercise: (id: string) => Promise<void>;
  checkUsageCount: (id: string) => Promise<number>;
}

export function useExercises(database?: WTrackDatabase): UseExercisesResult {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getAllExercises(database);
      setExercises(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load exercises.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addExercise = useCallback(
    async (input: CreateExerciseInput) => {
      const created = await createExercise(input, database);
      await refresh();
      return created;
    },
    [database, refresh],
  );

  const editExercise = useCallback(
    async (id: string, patch: UpdateExerciseInput) => {
      const updated = await updateExercise(id, patch, database);
      await refresh();
      return updated;
    },
    [database, refresh],
  );

  const removeExercise = useCallback(
    async (id: string) => {
      await deleteExercise(id, database);
      await refresh();
    },
    [database, refresh],
  );

  const checkUsageCount = useCallback(
    async (id: string) => getExerciseUsageCount(id, database),
    [database],
  );

  return {
    exercises,
    loading,
    error,
    refresh,
    addExercise,
    editExercise,
    removeExercise,
    checkUsageCount,
  };
}
