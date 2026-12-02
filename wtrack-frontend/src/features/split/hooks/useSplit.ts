import { useCallback, useEffect, useState } from 'react';
import {
  addSplitDay,
  assignExercisesToDay,
  configureSplitComposition,
  createExercise,
  deleteSplitDay,
  getAllExercises,
  getAllMealPlans,
  getAllRestOverrideDates,
  getSplitState,
  removeExerciseFromDay,
  reorderDayExercises,
  reorderSplitDays,
  setCycleLength,
  updateDayExerciseSets,
  updateSplitDay,
  type AddSplitDayInput,
  type CreateExerciseInput,
  type Exercise,
  type MealPlan,
  type SplitDay,
  type SplitState,
  type UpdateSplitDayInput,
  type WTrackDatabase,
} from '../../../database/index.ts';

export interface UseSplitResult {
  splitState: SplitState;
  exercises: Exercise[];
  mealPlans: MealPlan[];
  restOverrideDates: string[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  changeCycleLength: (length: number) => Promise<SplitState>;
  applySplitComposition: (workingDays: number, restDays: number) => Promise<SplitState>;
  createDay: (input?: AddSplitDayInput) => Promise<SplitDay>;
  saveDay: (dayId: string, patch: UpdateSplitDayInput) => Promise<SplitDay>;
  removeDay: (dayId: string) => Promise<SplitState>;
  reorderDays: (orderedIds: string[]) => Promise<void>;
  assignExercises: (dayId: string, exerciseIds: string[]) => Promise<SplitDay>;
  reorderExercises: (dayId: string, orderedAssignmentIds: string[]) => Promise<SplitDay>;
  changeExerciseSets: (dayId: string, assignmentId: string, sets: number) => Promise<SplitDay>;
  removeAssignedExercise: (dayId: string, assignmentId: string) => Promise<SplitDay>;
  quickCreateExercise: (input: CreateExerciseInput) => Promise<Exercise>;
}

const EMPTY_SPLIT_STATE: SplitState = { cycleLength: 0, cycleStartDate: null, days: [] };

export function useSplit(database?: WTrackDatabase): UseSplitResult {
  const [splitState, setSplitState] = useState<SplitState>(EMPTY_SPLIT_STATE);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [restOverrideDates, setRestOverrideDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextSplit, nextExercises, nextMealPlans, nextOverrides] = await Promise.all([
        getSplitState(database),
        getAllExercises(database),
        getAllMealPlans(database),
        getAllRestOverrideDates(database),
      ]);
      setSplitState(nextSplit);
      setExercises(nextExercises);
      setMealPlans(nextMealPlans);
      setRestOverrideDates(nextOverrides);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workout split.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const changeCycleLength = useCallback(
    async (length: number) => {
      const next = await setCycleLength(length, database);
      setSplitState(next);
      return next;
    },
    [database],
  );

  const applySplitComposition = useCallback(
    async (workingDays: number, restDays: number) => {
      const next = await configureSplitComposition(workingDays, restDays, database);
      setSplitState(next);
      return next;
    },
    [database],
  );

  const createDay = useCallback(
    async (input?: AddSplitDayInput) => {
      const created = await addSplitDay(input, database);
      const next = await getSplitState(database);
      setSplitState(next);
      return created;
    },
    [database],
  );

  const saveDay = useCallback(
    async (dayId: string, patch: UpdateSplitDayInput) => {
      const updated = await updateSplitDay(dayId, patch, database);
      const next = await getSplitState(database);
      setSplitState(next);
      return updated;
    },
    [database],
  );

  const removeDay = useCallback(
    async (dayId: string) => {
      const next = await deleteSplitDay(dayId, database);
      setSplitState(next);
      return next;
    },
    [database],
  );

  const reorderDays = useCallback(
    async (orderedIds: string[]) => {
      const reordered = await reorderSplitDays(orderedIds, database);
      setSplitState((prev) => ({ ...prev, days: reordered }));
    },
    [database],
  );

  const assignExercises = useCallback(
    async (dayId: string, exerciseIds: string[]) => {
      const updated = await assignExercisesToDay(dayId, exerciseIds, database);
      const next = await getSplitState(database);
      setSplitState(next);
      return updated;
    },
    [database],
  );

  const reorderExercises = useCallback(
    async (dayId: string, orderedAssignmentIds: string[]) => {
      const updated = await reorderDayExercises(dayId, orderedAssignmentIds, database);
      const next = await getSplitState(database);
      setSplitState(next);
      return updated;
    },
    [database],
  );

  const changeExerciseSets = useCallback(
    async (dayId: string, assignmentId: string, sets: number) => {
      const updated = await updateDayExerciseSets(dayId, assignmentId, sets, database);
      const next = await getSplitState(database);
      setSplitState(next);
      return updated;
    },
    [database],
  );

  const removeAssignedExercise = useCallback(
    async (dayId: string, assignmentId: string) => {
      const updated = await removeExerciseFromDay(dayId, assignmentId, database);
      const next = await getSplitState(database);
      setSplitState(next);
      return updated;
    },
    [database],
  );

  const quickCreateExercise = useCallback(
    async (input: CreateExerciseInput) => {
      const created = await createExercise(input, database);
      const nextExercises = await getAllExercises(database);
      setExercises(nextExercises);
      return created;
    },
    [database],
  );

  return {
    splitState,
    exercises,
    mealPlans,
    restOverrideDates,
    loading,
    error,
    refresh,
    changeCycleLength,
    applySplitComposition,
    createDay,
    saveDay,
    removeDay,
    reorderDays,
    assignExercises,
    reorderExercises,
    changeExerciseSets,
    removeAssignedExercise,
    quickCreateExercise,
  };
}
