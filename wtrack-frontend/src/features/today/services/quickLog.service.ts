import {
  DEFAULT_REP_RANGE,
  DEFAULT_WEIGHT_STEP_KG,
  WEIGHT_STEP_OPTIONS_KG,
} from '../../../constants/workout.constants.ts';
import type {
  Exercise,
  ExerciseHistorySession,
  ExerciseSession,
  WorkoutSet,
} from '../../../database/types.ts';

export interface RepRange {
  low: number;
  high: number;
}

/** A planned set shown on screen before "Done" saves it. */
export interface DraftSet {
  weightKg: number;
  reps: number;
  /** True once this row's weight was edited directly; first-time entry fills only rows still false. */
  weightEdited: boolean;
}

/**
 * Reads "8-12", "8–12", "8 to 12", "8-12 reps" or "10". A set count in front ("3x10", "3 x 8-12")
 * is skipped. Anything else — no numbers, three or more, or zero reps — means 8–12.
 */
export function parseRepRange(repRange?: string): RepRange {
  const withoutSetCount = (repRange ?? '').replace(/^\s*\d+\s*[x×]\s*/i, '');
  const numbers = withoutSetCount.match(/\d+/g)?.map(Number) ?? [];
  if (numbers.length === 0 || numbers.length > 2) {
    return { ...DEFAULT_REP_RANGE };
  }
  const [first, second = first] = numbers;
  const low = Math.min(first, second);
  return low >= 1 ? { low, high: Math.max(first, second) } : { ...DEFAULT_REP_RANGE };
}

export function resolveWeightStepKg(exercise?: Pick<Exercise, 'weightStepKg'> | null): number {
  const step = exercise?.weightStepKg;
  return WEIGHT_STEP_OPTIONS_KG.some((option) => option === step)
    ? (step as number)
    : DEFAULT_WEIGHT_STEP_KG;
}

function bySetNumber(sets: readonly WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort((a, b) => a.setNumber - b.setNumber);
}

/**
 * The sets still to do for an exercise today (double progression):
 * - sets already logged today: the rest copy the last logged set;
 * - otherwise last session set by set; when every set reached the top of the rep range, the weight
 *   goes up one step and reps go back to the bottom (bodyweight, 0 kg, is not raised);
 * - first time: 0 kg at the bottom of the range, flagged so the weight can be entered once.
 */
export function planDraftSets(input: {
  plannedCount: number;
  loggedSets: readonly WorkoutSet[];
  lastSession: ExerciseHistorySession | null;
  repRange?: string;
  weightStepKg: number;
}): { drafts: DraftSet[]; firstTime: boolean } {
  const { plannedCount, loggedSets, lastSession, repRange, weightStepKg } = input;
  const remaining = Math.max(0, plannedCount - loggedSets.length);
  const range = parseRepRange(repRange);
  const draft = (weightKg: number, reps: number): DraftSet => ({ weightKg, reps, weightEdited: false });

  if (loggedSets.length > 0) {
    const last = bySetNumber(loggedSets)[loggedSets.length - 1];
    return {
      drafts: Array.from({ length: remaining }, () => draft(last.weightKg, last.reps)),
      firstTime: false,
    };
  }

  const previous = lastSession ? bySetNumber(lastSession.sets) : [];
  if (previous.length === 0) {
    return {
      drafts: Array.from({ length: remaining }, () => draft(0, range.low)),
      firstTime: true,
    };
  }

  const reachedTop = previous.every((set) => set.reps >= range.high);
  return {
    drafts: Array.from({ length: remaining }, (_, index) => {
      const source = previous[Math.min(index, previous.length - 1)];
      return reachedTop && source.weightKg > 0
        ? draft(Math.round((source.weightKg + weightStepKg) * 100) / 100, range.low)
        : draft(source.weightKg, source.reps);
    }),
    firstTime: false,
  };
}

/**
 * Sets one row's weight. The first time an exercise is done, it also fills every row whose weight
 * was never edited directly, so typing or tapping ± on one row moves the untouched rows along.
 */
export function applyDraftWeight(
  drafts: readonly DraftSet[],
  index: number,
  weightKg: number,
  firstTime: boolean,
): DraftSet[] {
  return drafts.map((row, rowIndex) => {
    if (rowIndex === index) return { ...row, weightKg, weightEdited: true };
    if (firstTime && !row.weightEdited) return { ...row, weightKg };
    return row;
  });
}

/**
 * The exercise to open: the first incomplete one, or after `afterId`, the next incomplete one
 * after it (wrapping to the top). Null when everything is complete.
 */
export function pickExerciseToOpen(
  sessions: readonly Pick<ExerciseSession, 'id' | 'isCompleted'>[],
  afterId?: string | null,
): string | null {
  const start = afterId ? sessions.findIndex((session) => session.id === afterId) + 1 : 0;
  const ordered = [...sessions.slice(start), ...sessions.slice(0, start)];
  return ordered.find((session) => !session.isCompleted && session.id !== afterId)?.id ?? null;
}
