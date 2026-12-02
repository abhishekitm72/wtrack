import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_SPLIT_CYCLE_DAYS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../constants/split.constants.ts';
import {
  addSplitDay,
  assignExercisesToDay,
  configureSplitComposition,
  createExercise,
  createMealPlanRecord,
  createWTrackDatabase,
  deleteExercise,
  deleteMealPlanRecord,
  deleteSplitDay,
  getAllExercises,
  getExerciseUsageCount,
  getSplitState,
  removeExerciseFromDay,
  reorderDayExercises,
  reorderSplitDays,
  setCycleLength,
  setDayMealPlan,
  updateDayExerciseSets,
  updateExercise,
  updateSplitDay,
  type WTrackDatabase,
} from '../index.ts';

function uniqueDbName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

describe('Dexie Repositories & Data Integrity', () => {
  let testDb: WTrackDatabase;
  let dbName: string;

  beforeEach(() => {
    dbName = uniqueDbName('wtrack-repo-test');
    testDb = createWTrackDatabase(dbName);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  describe('Exercise repository', () => {
    it('creates, edits, and deletes exercises', async () => {
      const bench = await createExercise(
        { name: 'Barbell Bench Press', notes: 'Pause on chest', defaultSets: 4 },
        testDb,
      );
      expect(bench.name).toBe('Barbell Bench Press');
      expect(bench.defaultSets).toBe(4);
      expect(bench.notes).toBe('Pause on chest');

      const updated = await updateExercise(
        bench.id,
        { name: 'Incline Bench Press', defaultSets: 5, notes: '30 degree bench' },
        testDb,
      );
      expect(updated.name).toBe('Incline Bench Press');
      expect(updated.defaultSets).toBe(5);
      expect(updated.notes).toBe('30 degree bench');

      await deleteExercise(bench.id, testDb);
      const remaining = await getAllExercises(testDb);
      expect(remaining).toHaveLength(0);
    });

    it('enforces exercise name and default sets validation (1-12)', async () => {
      await expect(
        createExercise({ name: '   ', defaultSets: 3 }, testDb),
      ).rejects.toThrow(/name is required/i);

      await expect(
        createExercise({ name: 'Squat', defaultSets: 0 }, testDb),
      ).rejects.toThrow(/between 1 and 12/i);

      await expect(
        createExercise({ name: 'Squat', defaultSets: 13 }, testDb),
      ).rejects.toThrow(/between 1 and 12/i);

      await expect(
        createExercise({ name: 'Squat', defaultSets: 3.5 }, testDb),
      ).rejects.toThrow(/between 1 and 12/i);

      const minOk = await createExercise({ name: 'Deadlift', defaultSets: 1 }, testDb);
      const maxOk = await createExercise({ name: 'Pull-Up', defaultSets: 12 }, testDb);
      expect(minOk.defaultSets).toBe(1);
      expect(maxOk.defaultSets).toBe(12);
    });

    it('safely cleans up split day references and preserves order when deleting an exercise', async () => {
      const ex1 = await createExercise({ name: 'Squat', defaultSets: 4 }, testDb);
      const ex2 = await createExercise({ name: 'Leg Press', defaultSets: 3 }, testDb);
      const ex3 = await createExercise({ name: 'Calf Raise', defaultSets: 5 }, testDb);

      const state = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
      const dayId = state.days[0].id;
      await assignExercisesToDay(dayId, [ex1.id, ex2.id, ex3.id], testDb);

      expect(await getExerciseUsageCount(ex2.id, testDb)).toBe(1);

      await deleteExercise(ex2.id, testDb);

      const afterDelete = await getSplitState(testDb);
      expect(afterDelete.days[0].exercises.map((e) => e.exerciseId)).toEqual([ex1.id, ex3.id]);
      expect(afterDelete.days[0].exercises.map((e) => e.order)).toEqual([0, 1]);
    });
  });

  describe('Split repository', () => {
    it('configures repeating split cycles within allowed bounds and rejects invalid lengths', async () => {
      await expect(setCycleLength(MIN_SPLIT_CYCLE_DAYS - 1, testDb)).rejects.toThrow(
        new RegExp(`between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS}`, 'i'),
      );
      await expect(setCycleLength(MAX_SPLIT_CYCLE_DAYS + 1, testDb)).rejects.toThrow(
        new RegExp(`between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS}`, 'i'),
      );

      const minDays = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
      expect(minDays.cycleLength).toBe(MIN_SPLIT_CYCLE_DAYS);
      expect(minDays.days).toHaveLength(MIN_SPLIT_CYCLE_DAYS);
      expect(minDays.days.map((d) => d.dayIndex)).toEqual(
        Array.from({ length: MIN_SPLIT_CYCLE_DAYS }, (_, idx) => idx),
      );

      const maxDays = await setCycleLength(MAX_SPLIT_CYCLE_DAYS, testDb);
      expect(maxDays.cycleLength).toBe(MAX_SPLIT_CYCLE_DAYS);
      expect(maxDays.days).toHaveLength(MAX_SPLIT_CYCLE_DAYS);

      await expect(addSplitDay({}, testDb)).rejects.toThrow(
        new RegExp(`cannot exceed ${MAX_SPLIT_CYCLE_DAYS}`, 'i'),
      );

      const shrunk = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
      expect(shrunk.cycleLength).toBe(MIN_SPLIT_CYCLE_DAYS);
      expect(shrunk.days).toHaveLength(MIN_SPLIT_CYCLE_DAYS);
    });

    it('configures split by working days and rest days while preserving existing workout days', async () => {
      await expect(configureSplitComposition(0, 5, testDb)).rejects.toThrow(
        /working days must be at least 1/i,
      );
      await expect(configureSplitComposition(2, 1, testDb)).rejects.toThrow(
        new RegExp(`between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS}`, 'i'),
      );

      const initial = await configureSplitComposition(4, 1, testDb);
      expect(initial.cycleLength).toBe(5);
      expect(initial.days.filter((d) => d.type === 'workout')).toHaveLength(4);
      expect(initial.days.filter((d) => d.type === 'rest')).toHaveLength(1);

      const ex = await createExercise({ name: 'Incline Press', defaultSets: 3 }, testDb);
      await updateSplitDay(initial.days[0].id, { name: 'Push A' }, testDb);
      await assignExercisesToDay(initial.days[0].id, [ex.id], testDb);

      const expanded = await configureSplitComposition(5, 1, testDb);
      expect(expanded.cycleLength).toBe(6);
      expect(expanded.days.filter((d) => d.type === 'workout')).toHaveLength(5);
      expect(expanded.days.filter((d) => d.type === 'rest')).toHaveLength(1);
      expect(expanded.days[0].name).toBe('Push A');
      expect(expanded.days[0].exercises.map((e) => e.exerciseId)).toEqual([ex.id]);
    });

    it('adds, reorders, updates workout/rest type, and deletes split days safely', async () => {
      const initial = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
      const extraDay = await addSplitDay({ name: 'Recovery', type: 'rest' }, testDb);
      const day1 = initial.days[0];
      const day2 = initial.days[1];

      await updateSplitDay(day1.id, { name: 'Push', type: 'workout' }, testDb);
      await updateSplitDay(day2.id, { name: 'Pull', type: 'workout' }, testDb);

      const reorderedIds = [
        extraDay.id,
        day1.id,
        day2.id,
        ...initial.days.slice(2).map((d) => d.id),
      ];
      const reordered = await reorderSplitDays(reorderedIds, testDb);
      expect(reordered.slice(0, 3).map((d) => d.name)).toEqual(['Recovery', 'Push', 'Pull']);
      expect(reordered.slice(0, 3).map((d) => d.dayIndex)).toEqual([0, 1, 2]);

      const updatedDay = await updateSplitDay(day1.id, { type: 'rest', name: 'Off Day' }, testDb);
      expect(updatedDay.type).toBe('rest');
      expect(updatedDay.exercises).toEqual([]);

      const afterDelete = await deleteSplitDay(extraDay.id, testDb);
      expect(afterDelete.cycleLength).toBe(MIN_SPLIT_CYCLE_DAYS);
      expect(afterDelete.days.map((d) => d.dayIndex)).toEqual(
        Array.from({ length: MIN_SPLIT_CYCLE_DAYS }, (_, idx) => idx),
      );

      await expect(deleteSplitDay(day1.id, testDb)).rejects.toThrow(
        new RegExp(`at least ${MIN_SPLIT_CYCLE_DAYS} day`, 'i'),
      );
    });

    it('assigns exercises preserving selection order, updates sets, reorders, and removes', async () => {
      const exA = await createExercise({ name: 'Overhead Press', defaultSets: 4 }, testDb);
      const exB = await createExercise({ name: 'Lateral Raise', defaultSets: 3 }, testDb);
      const exC = await createExercise({ name: 'Tricep Pushdown', defaultSets: 5 }, testDb);

      const day = await addSplitDay({ name: 'Shoulders', type: 'workout' }, testDb);
      const assigned = await assignExercisesToDay(day.id, [exC.id, exA.id, exB.id], testDb);

      expect(assigned.exercises.map((item) => item.exerciseId)).toEqual([exC.id, exA.id, exB.id]);
      expect(assigned.exercises.map((item) => item.sets)).toEqual([5, 4, 3]);
      expect(assigned.exercises.map((item) => item.order)).toEqual([0, 1, 2]);

      const [first, second, third] = assigned.exercises;
      const reordered = await reorderDayExercises(day.id, [second.id, third.id, first.id], testDb);
      expect(reordered.exercises.map((item) => item.exerciseId)).toEqual([exA.id, exB.id, exC.id]);
      expect(reordered.exercises.map((item) => item.order)).toEqual([0, 1, 2]);

      const setsUpdated = await updateDayExerciseSets(day.id, second.id, 6, testDb);
      expect(setsUpdated.exercises[0].sets).toBe(6);

      await expect(updateDayExerciseSets(day.id, second.id, 13, testDb)).rejects.toThrow(
        /between 1 and 12/i,
      );

      const afterRemove = await removeExerciseFromDay(day.id, third.id, testDb);
      expect(afterRemove.exercises.map((item) => item.exerciseId)).toEqual([exA.id, exC.id]);
      expect(afterRemove.exercises.map((item) => item.order)).toEqual([0, 1]);
    });

    it('attaches, changes, and safely clears meal plans on split days', async () => {
      const highCarb = await createMealPlanRecord('Training Day High Carb', testDb);
      const restPlan = await createMealPlanRecord('Rest Day Maintenance', testDb);
      const day = await addSplitDay({ name: 'Leg Day', type: 'workout' }, testDb);

      const attached = await setDayMealPlan(day.id, highCarb.id, testDb);
      expect(attached.mealPlanId).toBe(highCarb.id);

      const changed = await setDayMealPlan(day.id, restPlan.id, testDb);
      expect(changed.mealPlanId).toBe(restPlan.id);

      await deleteMealPlanRecord(restPlan.id, testDb);
      const afterPlanDelete = await getSplitState(testDb);
      expect(afterPlanDelete.days[0].mealPlanId).toBeNull();
    });

    it('persists exercises, split days, order, and meal plan across database reload', async () => {
      const plan = await createMealPlanRecord('Cut Day', testDb);
      const ex1 = await createExercise({ name: 'Pull-Up', notes: 'Weighted', defaultSets: 4 }, testDb);
      const ex2 = await createExercise({ name: 'Barbell Row', defaultSets: 3 }, testDb);

      const state = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
      await updateSplitDay(state.days[0].id, { name: 'Back Day', mealPlanId: plan.id }, testDb);
      await assignExercisesToDay(state.days[0].id, [ex2.id, ex1.id], testDb);
      await updateSplitDay(state.days[1].id, { name: 'Rest', type: 'rest' }, testDb);

      // Simulate full application reload by closing and reopening the same IndexedDB database
      testDb.close();
      const reopenedDb = createWTrackDatabase(dbName);
      testDb = reopenedDb;

      const reloadedExercises = await getAllExercises(reopenedDb);
      expect(reloadedExercises.map((e) => e.name)).toEqual(['Barbell Row', 'Pull-Up']);

      const reloadedSplit = await getSplitState(reopenedDb);
      expect(reloadedSplit.cycleLength).toBe(MIN_SPLIT_CYCLE_DAYS);
      expect(reloadedSplit.days[0].name).toBe('Back Day');
      expect(reloadedSplit.days[0].mealPlanId).toBe(plan.id);
      expect(reloadedSplit.days[0].exercises.map((e) => e.exerciseId)).toEqual([ex2.id, ex1.id]);
      expect(reloadedSplit.days[1].type).toBe('rest');
    });
  });
});
