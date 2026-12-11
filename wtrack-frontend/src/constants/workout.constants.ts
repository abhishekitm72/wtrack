export const MIN_SET_WEIGHT_KG = 0;
export const MAX_SET_WEIGHT_KG = 1000;

export const MIN_SET_REPS = 0;
export const MAX_SET_REPS = 500;

export const MAX_EXERCISE_HISTORY_SESSIONS = 3;
export const SET_SAVE_DEBOUNCE_MS = 200;

/** Used when an exercise's rep range is empty or can't be read. */
export const DEFAULT_REP_RANGE = { low: 8, high: 12 } as const;

/** The smallest plate is 2.5 kg; barbell lifts move 5 kg (a plate on each side). */
export const WEIGHT_STEP_OPTIONS_KG = [2.5, 5] as const;
export const DEFAULT_WEIGHT_STEP_KG = 2.5;

export const WEIGHT_STEP_SELECT_OPTIONS = [
  { value: '2.5', label: '2.5 kg' },
  { value: '5', label: '5 kg' },
] as const;
