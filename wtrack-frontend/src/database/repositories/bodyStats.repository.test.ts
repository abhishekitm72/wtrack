import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createBodyStat,
  createWTrackDatabase,
  deleteBodyStat,
  getAllBodyStats,
  updateBodyStat,
  type WTrackDatabase,
} from '../index.ts';

describe('bodyStats.repository', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    testDb = createWTrackDatabase(
      `wtrack-bodystats-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates, sorts newest-first, updates, deletes, and persists body stats check-ins', async () => {
    const first = await createBodyStat(
      {
        date: '2026-11-24',
        bodyWeightKg: 75.4,
        bodyFatPercent: 15.8,
        waistCm: 81.5,
        targetWeightKg: 72.0,
        note: 'Week 1',
      },
      testDb,
    );

    const second = await createBodyStat(
      {
        date: '2026-12-01',
        bodyWeightKg: 74.2,
        neckCm: 38.5,
        chestCm: 101.5,
        bellyCm: 84.0,
        waistCm: 80.5,
        hipCm: 96.0,
        leftArmCm: 36.4,
        rightArmCm: 36.7,
        leftThighCm: 57.8,
        rightThighCm: 58.0,
        targetWeightKg: 72.0,
        note: 'Fasted morning',
      },
      testDb,
    );

    const list = await getAllBodyStats(testDb);
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe(second.id);
    expect(list[1].id).toBe(first.id);

    const updated = await updateBodyStat(
      second.id,
      { bodyWeightKg: 73.9, note: 'Updated note' },
      testDb,
    );
    expect(updated.bodyWeightKg).toBe(73.9);
    expect(updated.note).toBe('Updated note');
    expect(updated.waistCm).toBe(80.5);

    await deleteBodyStat(first.id, testDb);
    const remaining = await getAllBodyStats(testDb);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(second.id);
  });
});
