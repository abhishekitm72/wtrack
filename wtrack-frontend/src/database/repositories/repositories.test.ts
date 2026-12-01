import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addSplitDay,
  assignExercisesToDay,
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

      const state = await setCycleLength(1, testDb);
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
    it('configures repeating split cycles between 1 and 14 days and rejects invalid lengths', async () => {
      await expect(setCycleLength(0, testDb)).rejects.toThrow(/between 1 and 14/i);
      await expect(setCycleLength(15, testDb)).rejects.toThrow(/between 1 and 14/i);

      const fourDays = await setCycleLength(4, testDb);
      expect(fourDays.cycleLength).toBe(4);
      expect(fourDays.days).toHaveLength(4);
      expect(fourDays.days.map((d) => d.dayIndex)).toEqual([0, 1, 2, 3]);

      const fourteenDays = await setCycleLength(14, testDb);
      expect(fourteenDays.cycleLength).toBe(14);
      expect(fourteenDays.days).toHaveLength(14);

      await expect(addSplitDay({}, testDb)).rejects.toThrow(/cannot exceed 14/i);

      const shrunk = await setCycleLength(3, testDb);
      expect(shrunk.cycleLength).toBe(3);
      expect(shrunk.days).toHaveLength(3);
    });

    it('adds, reorders, updates workout/rest type, and deletes split days safely', async () => {
      const day1 = await addSplitDay({ name: 'Push', type: 'workout' }, testDb);
      const day2 = await addSplitDay({ name: 'Pull', type: 'workout' }, testDb);
      const day3 = await addSplitDay({ name: 'Recovery', type: 'rest' }, testDb);

      const reordered = await reorderSplitDays([day3.id, day1.id, day2.id], testDb);
      expect(reordered.map((d) => d.name)).toEqual(['Recovery', 'Push', 'Pull']);
      expect(reordered.map((d) => d.dayIndex)).toEqual([0, 1, 2]);

      const updatedDay = await updateSplitDay(day1.id, { type: 'rest', name: 'Off Day' }, testDb);
      expect(updatedDay.type).toBe('rest');
      expect(updatedDay.exercises).toEqual([]);

      const afterDelete = await deleteSplitDay(day2.id, testDb);
      expect(afterDelete.cycleLength).toBe(2);
      expect(afterDelete.days.map((d) => d.dayIndex)).toEqual([0, 1]);

      await deleteSplitDay(day3.id, testDb);
      await expect(deleteSplitDay(day1.id, testDb)).rejects.toThrow(/at least 1 day/i);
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

      const state = await setCycleLength(2, testDb);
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
      expect(reloadedSplit.cycleLength).toBe(2);
      expect(reloadedSplit.days[0].name).toBe('Back Day');
      expect(reloadedSplit.days[0].mealPlanId).toBe(plan.id);
      expect(reloadedSplit.days[0].exercises.map((e) => e.exerciseId)).toEqual([ex2.id, ex1.id]);
      expect(reloadedSplit.days[1].type).toBe('rest');
    });
  });
});
