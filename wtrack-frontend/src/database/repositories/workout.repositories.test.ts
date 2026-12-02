import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MIN_SPLIT_CYCLE_DAYS } from '../../constants/split.constants.ts';
import {
  addExtraExercisesToSession,
  addSetToExerciseSession,
  assignExercisesToDay,
  createExercise,
  createWTrackDatabase,
  deleteExercise,
  deleteWorkoutSetAndRenumber,
  getExerciseHistory,
  getSplitState,
  logDefaultSetsForExerciseSession,
  markTodayAsRestOverride,
  resolveAndSyncTodaySession,
  setCycleLength,
  setCycleStartDate,
  toggleExerciseCompletion,
  undoRestOverride,
  updateSplitDay,
  updateWorkoutSet,
  type WTrackDatabase,
} from '../index.ts';

function uniqueDbName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

describe('Phase 3 Workout Repositories & Persistence', () => {
  let testDb: WTrackDatabase;
  let dbName: string;

  beforeEach(() => {
    dbName = uniqueDbName('wtrack-p3-repo');
    testDb = createWTrackDatabase(dbName);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates today session once, prevents duplicates on reload, and preserves progress across split edits', async () => {
    const bench = await createExercise({ name: 'Bench Press', defaultSets: 3 }, testDb);
    const fly = await createExercise({ name: 'Cable Fly', defaultSets: 3 }, testDb);
    const dips = await createExercise({ name: 'Dips', defaultSets: 3 }, testDb);

    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-01', testDb);
    await updateSplitDay(split.days[0].id, { name: 'Push Day' }, testDb);
    await assignExercisesToDay(split.days[0].id, [bench.id, fly.id], testDb);

    const firstLoad = await resolveAndSyncTodaySession('2026-06-01', testDb);
    expect(firstLoad.status).toBe('workout');
    expect(firstLoad.isNewlyInitialized).toBe(true);
    expect(firstLoad.exerciseSessions.map((e) => e.exerciseName)).toEqual([
      'Bench Press',
      'Cable Fly',
    ]);

    // Log a set and complete Bench Press
    const benchSessionId = firstLoad.exerciseSessions[0].id;
    await addSetToExerciseSession(benchSessionId, testDb);
    await toggleExerciseCompletion(benchSessionId, true, testDb);

    // Reloading again must NOT duplicate sessions, exercises, or sets
    const secondLoad = await resolveAndSyncTodaySession('2026-06-01', testDb);
    expect(secondLoad.isNewlyInitialized).toBe(false);
    expect(await testDb.workoutSessions.count()).toBe(1);
    expect(secondLoad.exerciseSessions).toHaveLength(2);
    expect(secondLoad.exerciseSessions[0].isCompleted).toBe(true);
    expect(secondLoad.setsByExerciseSessionId[benchSessionId]).toHaveLength(1);

    // Change split: remove Bench & Fly, add Dips -> Bench must be preserved because it has progress; untouched Fly removed; Dips added
    await updateSplitDay(
      split.days[0].id,
      {
        exercises: [{ id: 'a-dips', exerciseId: dips.id, sets: 3, order: 0 }],
      },
      testDb,
    );

    const afterSplitEdit = await resolveAndSyncTodaySession('2026-06-01', testDb);
    const names = afterSplitEdit.exerciseSessions.map((e) => e.exerciseName);
    expect(names).toContain('Dips');
    expect(names).toContain('Bench Press');
    expect(names).not.toContain('Cable Fly');
    expect(afterSplitEdit.setsByExerciseSessionId[benchSessionId]).toHaveLength(1);
  });

  it('logs default sets without duplicating, prefills from history, and renumbers after set deletion', async () => {
    const squat = await createExercise({ name: 'Back Squat', defaultSets: 3 }, testDb);
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-01', testDb);
    for (const day of split.days) {
      await assignExercisesToDay(day.id, [squat.id], testDb);
    }

    // Day 1: fallback 20kg x 10, edit set #1 to 100kg x 5
    const day1 = await resolveAndSyncTodaySession('2026-06-01', testDb);
    const es1 = day1.exerciseSessions[0].id;
    const set1 = await addSetToExerciseSession(es1, testDb);
    expect(set1.weightKg).toBe(20);
    expect(set1.reps).toBe(10);

    await updateWorkoutSet(set1.id, { weightKg: 100, reps: 5 }, testDb);

    // Log default 3 sets when 1 set already exists -> only 2 more created (total 3), prefilled from set #1 (100 x 5)
    const logged = await logDefaultSetsForExerciseSession(es1, 3, testDb);
    expect(logged).toHaveLength(3);
    expect(logged.map((s) => s.setNumber)).toEqual([1, 2, 3]);
    expect(logged[1].weightKg).toBe(100);
    expect(logged[2].reps).toBe(5);

    // Calling logDefaultSets again when 3 already exist does NOT duplicate
    const noDup = await logDefaultSetsForExerciseSession(es1, 3, testDb);
    expect(noDup).toHaveLength(3);

    // Delete set #2 and verify remaining sets renumber to [1, 2]
    const renumbered = await deleteWorkoutSetAndRenumber(logged[1].id, testDb);
    expect(renumbered.map((s) => s.setNumber)).toEqual([1, 2]);

    // Day 2: new set prefills from Day 1 history (100kg x 5) and excludes current session from history
    const day2 = await resolveAndSyncTodaySession('2026-06-02', testDb);
    const es2 = day2.exerciseSessions[0].id;
    const day2Set1 = await addSetToExerciseSession(es2, testDb);
    expect(day2Set1.weightKg).toBe(100);
    expect(day2Set1.reps).toBe(5);

    const historyForDay2 = await getExerciseHistory(squat.id, day2.session!.id, 3, testDb);
    expect(historyForDay2).toHaveLength(1);
    expect(historyForDay2[0].date).toBe('2026-06-01');
  });

  it('adds extra exercises preserving order, handles Rest Today + Undo Rest, and shifts cycle days', async () => {
    const ex1 = await createExercise({ name: 'Bench Press', defaultSets: 3 }, testDb);
    const ex2 = await createExercise({ name: 'Pull-Up', defaultSets: 3 }, testDb);
    const extraA = await createExercise({ name: 'Face Pull', defaultSets: 3 }, testDb);
    const extraB = await createExercise({ name: 'Plank', defaultSets: 2 }, testDb);

    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-01', testDb);
    await updateSplitDay(split.days[0].id, { name: 'Push' }, testDb);
    await assignExercisesToDay(split.days[0].id, [ex1.id], testDb);
    await updateSplitDay(split.days[1].id, { name: 'Pull' }, testDb);
    await assignExercisesToDay(split.days[1].id, [ex2.id], testDb);

    // Initialize Day 1 (Push)
    const today = await resolveAndSyncTodaySession('2026-06-01', testDb);
    const plannedId = today.exerciseSessions[0].id;
    await addSetToExerciseSession(plannedId, testDb);

    // Add 2 extra exercises in order [extraB, extraA] -> must NOT alter Split!
    await addExtraExercisesToSession(today.session!.id, [extraB.id, extraA.id], testDb);
    const splitAfterExtra = await getSplitState(testDb);
    expect(splitAfterExtra.days[0].exercises).toHaveLength(1);

    const withExtras = await resolveAndSyncTodaySession('2026-06-01', testDb);
    const extras = withExtras.exerciseSessions.filter((e) => e.isExtra);
    expect(extras.map((e) => e.exerciseName)).toEqual(['Plank', 'Face Pull']);
    await addSetToExerciseSession(extras[0].id, testDb);

    // Rest Today -> deletes planned exercises & their sets, preserves extras & their sets, shifts June 2 to Push!
    const rested = await markTodayAsRestOverride('2026-06-01', testDb);
    expect(rested.status).toBe('rest-override');
    expect(rested.session?.isRestOverride).toBe(true);
    expect(rested.exerciseSessions.map((e) => e.exerciseName)).toEqual(['Plank', 'Face Pull']);
    expect(rested.exerciseSessions.every((e) => e.isExtra)).toBe(true);
    expect(rested.setsByExerciseSessionId[extras[0].id]).toHaveLength(1);

    // Verify June 2 shifted forward to Push (Day 1)
    const june2Shifted = await resolveAndSyncTodaySession('2026-06-02', testDb);
    expect(june2Shifted.session?.workoutName).toBe('Push');

    // Undo Rest on June 1 -> restores Push planned exercise without duplicating extras
    const undone = await undoRestOverride('2026-06-01', testDb);
    expect(undone.status).toBe('workout');
    expect(undone.session?.isRestOverride).toBe(false);
    expect(undone.exerciseSessions.map((e) => e.exerciseName)).toEqual([
      'Bench Press',
      'Plank',
      'Face Pull',
    ]);

    // Simulate reload by closing & reopening the same IndexedDB database
    testDb.close();
    const reopened = createWTrackDatabase(dbName);
    testDb = reopened;

    const reloaded = await resolveAndSyncTodaySession('2026-06-01', reopened);
    expect(reloaded.exerciseSessions.map((e) => e.exerciseName)).toEqual([
      'Bench Press',
      'Plank',
      'Face Pull',
    ]);
    expect(reloaded.setsByExerciseSessionId[extras[0].id]).toHaveLength(1);
  });

  it('returns at most 3 non-empty historical sessions sorted newest-first', async () => {
    const ex = await createExercise({ name: 'Deadlift', defaultSets: 1 }, testDb);
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-01', testDb);
    for (const day of split.days) {
      await assignExercisesToDay(day.id, [ex.id], testDb);
    }

    // Log on June 1, 2, 3, 4 (leave June 5 empty, test history on June 6)
    for (const [date, weight] of [
      ['2026-06-01', 120],
      ['2026-06-02', 125],
      ['2026-06-03', 130],
      ['2026-06-04', 135],
    ] as const) {
      const snap = await resolveAndSyncTodaySession(date, testDb);
      const set = await addSetToExerciseSession(snap.exerciseSessions[0].id, testDb);
      await updateWorkoutSet(set.id, { weightKg: weight, reps: 5 }, testDb);
    }
    await resolveAndSyncTodaySession('2026-06-05', testDb); // empty session

    const june6 = await resolveAndSyncTodaySession('2026-06-06', testDb);
    const history = june6.historyByExerciseId[ex.id];
    expect(history).toHaveLength(3);
    expect(history.map((h) => h.date)).toEqual(['2026-06-04', '2026-06-03', '2026-06-02']);
  });

  it('handles rest override with zero logged sets and preserves historical sessions when deleting a library exercise', async () => {
    const bench = await createExercise({ name: 'Incline Press', defaultSets: 4 }, testDb);
    const split = await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);
    await setCycleStartDate('2026-06-01', testDb);
    await updateSplitDay(split.days[0].id, { name: 'Chest Day' }, testDb);
    await assignExercisesToDay(split.days[0].id, [bench.id], testDb);
    await updateSplitDay(split.days[1].id, { name: 'Back Day' }, testDb);

    // Day 1: complete a workout with logged sets
    const june1 = await resolveAndSyncTodaySession('2026-06-01', testDb);
    const set1 = await addSetToExerciseSession(june1.exerciseSessions[0].id, testDb);
    await updateWorkoutSet(set1.id, { weightKg: 70, reps: 10 }, testDb);
    await toggleExerciseCompletion(june1.exerciseSessions[0].id, true, testDb);

    // Day 2: mark rest override with ZERO logged sets -> succeeds cleanly and does not disturb June 1
    await resolveAndSyncTodaySession('2026-06-02', testDb);
    const june2Rest = await markTodayAsRestOverride('2026-06-02', testDb);
    expect(june2Rest.status).toBe('rest-override');
    expect(june2Rest.exerciseSessions).toHaveLength(0);

    // Delete Incline Press from Exercise Library -> split cleaned, June 1 historical session & set preserved
    await deleteExercise(bench.id, testDb);

    const updatedSplit = await getSplitState(testDb);
    expect(updatedSplit.days[0].exercises).toHaveLength(0);

    const june1AfterDelete = await resolveAndSyncTodaySession('2026-06-01', testDb);
    expect(june1AfterDelete.exerciseSessions).toHaveLength(1);
    expect(june1AfterDelete.exerciseSessions[0].exerciseName).toBe('Incline Press');
    expect(june1AfterDelete.setsByExerciseSessionId[june1.exerciseSessions[0].id]).toHaveLength(1);
  });
});
