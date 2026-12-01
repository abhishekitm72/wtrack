import { describe, expect, it } from 'vitest';
import type { ExerciseHistorySession, WorkoutSet } from '../../../database/types.ts';
import {
  computeExerciseAnalytics,
  computeNextSetPrefill,
} from './exerciseHistory.service.ts';

function makeSet(id: string, setNumber: number, weightKg: number, reps: number): WorkoutSet {
  return {
    id,
    exerciseSessionId: 'es-1',
    setNumber,
    weightKg,
    reps,
    completedAt: '2026-05-01T10:00:00.000Z',
    updatedAt: '2026-05-01T10:00:00.000Z',
  };
}

describe('exerciseHistory.service', () => {
  const history: ExerciseHistorySession[] = [
    {
      workoutSessionId: 'ws-prev-2',
      date: '2026-05-08',
      sets: [makeSet('h1', 1, 80, 8), makeSet('h2', 2, 82.5, 6)],
    },
    {
      workoutSessionId: 'ws-prev-1',
      date: '2026-05-04',
      sets: [makeSet('h3', 1, 77.5, 8), makeSet('h4', 2, 85, 5)],
    },
  ];

  it('prefills new sets using priority: current session -> history -> 20kg x 10 fallback', () => {
    // Fallback when neither current nor history exist
    expect(computeNextSetPrefill([], [])).toEqual({ weightKg: 20, reps: 10 });

    // Most recent historical set when current session has no sets
    expect(computeNextSetPrefill([], history)).toEqual({ weightKg: 82.5, reps: 6 });

    // Last set of current session takes highest priority
    const current = [makeSet('c1', 1, 85, 8), makeSet('c2', 2, 90, 5)];
    expect(computeNextSetPrefill(current, history)).toEqual({ weightKg: 90, reps: 5 });
  });

  it('detects PRs strictly above max previous weight across history sessions', () => {
    // Max previous weight across history is 85 kg
    const current = [
      makeSet('c1', 1, 85, 8), // Equal to max -> NOT a PR
      makeSet('c2', 2, 87.5, 5), // Strictly > 85 -> PR!
    ];
    const analytics = computeExerciseAnalytics(current, history);
    expect(analytics.maxPreviousWeightKg).toBe(85);
    expect(analytics.prSetIds.has('c1')).toBe(false);
    expect(analytics.prSetIds.has('c2')).toBe(true);
    expect(analytics.hasPR).toBe(true);
  });

  it('computes positive same-set-number deltas against most recent session only', () => {
    // Most recent session (2026-05-08): set #1 = 80 kg, set #2 = 82.5 kg
    const current = [
      makeSet('c1', 1, 82.5, 8), // +2.5 kg vs set #1 (80)
      makeSet('c2', 2, 82.5, 8), // 0 diff -> no delta
      makeSet('c3', 3, 90, 5), // no set #3 in previous session -> no delta
    ];
    const analytics = computeExerciseAnalytics(current, history);
    expect(analytics.positiveDeltaBySetId['c1']).toBe('+2.5 kg');
    expect(analytics.positiveDeltaBySetId['c2']).toBeUndefined();
    expect(analytics.positiveDeltaBySetId['c3']).toBeUndefined();
  });

  it('does not flag PRs or deltas when there is no previous history', () => {
    const current = [makeSet('c1', 1, 100, 5)];
    const analytics = computeExerciseAnalytics(current, []);
    expect(analytics.hasPR).toBe(false);
    expect(analytics.positiveDeltaBySetId).toEqual({});
  });
});
