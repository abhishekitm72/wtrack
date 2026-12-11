import {
  DEFAULT_EXERCISE_SETS,
  MAX_EXERCISE_NAME_LENGTH,
  MAX_EXERCISE_NOTES_LENGTH,
  MAX_EXERCISE_REP_RANGE_LENGTH,
  MAX_EXERCISE_SETS,
  MIN_EXERCISE_SETS,
} from '../../../constants/split.constants.ts';
import { DEFAULT_WEIGHT_STEP_KG } from '../../../constants/workout.constants.ts';
import type { Exercise } from '../../../database/index.ts';

export interface ExerciseFormValues {
  name: string;
  notes: string;
  defaultSets: number;
  repRange: string;
  weightStepKg: number;
}

export interface ExerciseFormErrors {
  name?: string;
  notes?: string;
  defaultSets?: string;
  repRange?: string;
}

export function createInitialExerciseFormValues(exercise?: Exercise | null): ExerciseFormValues {
  if (!exercise) {
    return {
      name: '',
      notes: '',
      defaultSets: DEFAULT_EXERCISE_SETS,
      repRange: '',
      weightStepKg: DEFAULT_WEIGHT_STEP_KG,
    };
  }
  return {
    name: exercise.name,
    notes: exercise.notes,
    defaultSets: exercise.defaultSets,
    repRange: exercise.repRange ?? '',
    weightStepKg: exercise.weightStepKg ?? DEFAULT_WEIGHT_STEP_KG,
  };
}

export function validateExerciseForm(values: ExerciseFormValues): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {};
  const trimmedName = values.name.trim();
  const trimmedNotes = values.notes.trim();
  const trimmedRepRange = values.repRange.trim();

  if (!trimmedName) {
    errors.name = 'Exercise name is required.';
  } else if (trimmedName.length > MAX_EXERCISE_NAME_LENGTH) {
    errors.name = `Exercise name must be at most ${MAX_EXERCISE_NAME_LENGTH} characters.`;
  }

  if (trimmedNotes.length > MAX_EXERCISE_NOTES_LENGTH) {
    errors.notes = `Notes must be at most ${MAX_EXERCISE_NOTES_LENGTH} characters.`;
  }

  if (trimmedRepRange.length > MAX_EXERCISE_REP_RANGE_LENGTH) {
    errors.repRange = `Rep range must be at most ${MAX_EXERCISE_REP_RANGE_LENGTH} characters.`;
  }

  if (
    !Number.isInteger(values.defaultSets) ||
    values.defaultSets < MIN_EXERCISE_SETS ||
    values.defaultSets > MAX_EXERCISE_SETS
  ) {
    errors.defaultSets = `Default sets must be between ${MIN_EXERCISE_SETS} and ${MAX_EXERCISE_SETS}.`;
  }

  return errors;
}

export function hasExerciseFormErrors(errors: ExerciseFormErrors): boolean {
  return Boolean(errors.name || errors.notes || errors.defaultSets || errors.repRange);
}

export function filterExercises(exercises: readonly Exercise[], query: string): Exercise[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...exercises];
  }
  return exercises.filter(
    (exercise) =>
      exercise.name.toLowerCase().includes(normalized) ||
      exercise.notes.toLowerCase().includes(normalized) ||
      (exercise.repRange ?? '').toLowerCase().includes(normalized),
  );
}

export function formatSetsLabel(sets: number): string {
  return `${sets} ${sets === 1 ? 'set' : 'sets'}`;
}

export function formatRepRangeLabel(repRange?: string): string {
  const trimmed = (repRange ?? '').trim();
  if (!trimmed) {
    return '';
  }
  return /\breps?\b/i.test(trimmed) ? trimmed : `${trimmed} reps`;
}

export function formatSetsAndRepsLabel(sets: number, repRange?: string): string {
  const setsLabel = formatSetsLabel(sets);
  const repsLabel = formatRepRangeLabel(repRange);
  return repsLabel ? `${setsLabel} · ${repsLabel}` : setsLabel;
}

export function toggleOrderedSelection(selectedIds: readonly string[], id: string): string[] {
  if (selectedIds.includes(id)) {
    return selectedIds.filter((item) => item !== id);
  }
  return [...selectedIds, id];
}

export function getSelectionOrder(selectedIds: readonly string[], id: string): number | null {
  const index = selectedIds.indexOf(id);
  return index === -1 ? null : index + 1;
}
