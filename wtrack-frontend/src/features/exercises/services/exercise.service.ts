import {
  DEFAULT_EXERCISE_SETS,
  MAX_EXERCISE_NAME_LENGTH,
  MAX_EXERCISE_NOTES_LENGTH,
  MAX_EXERCISE_SETS,
  MIN_EXERCISE_SETS,
} from '../../../constants/split.constants.ts';
import type { Exercise } from '../../../database/index.ts';

export interface ExerciseFormValues {
  name: string;
  notes: string;
  defaultSets: number;
}

export interface ExerciseFormErrors {
  name?: string;
  notes?: string;
  defaultSets?: string;
}

export function createInitialExerciseFormValues(exercise?: Exercise | null): ExerciseFormValues {
  if (!exercise) {
    return {
      name: '',
      notes: '',
      defaultSets: DEFAULT_EXERCISE_SETS,
    };
  }
  return {
    name: exercise.name,
    notes: exercise.notes,
    defaultSets: exercise.defaultSets,
  };
}

export function validateExerciseForm(values: ExerciseFormValues): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {};
  const trimmedName = values.name.trim();
  const trimmedNotes = values.notes.trim();

  if (!trimmedName) {
    errors.name = 'Exercise name is required.';
  } else if (trimmedName.length > MAX_EXERCISE_NAME_LENGTH) {
    errors.name = `Exercise name must be at most ${MAX_EXERCISE_NAME_LENGTH} characters.`;
  }

  if (trimmedNotes.length > MAX_EXERCISE_NOTES_LENGTH) {
    errors.notes = `Notes must be at most ${MAX_EXERCISE_NOTES_LENGTH} characters.`;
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
  return Boolean(errors.name || errors.notes || errors.defaultSets);
}

export function filterExercises(exercises: readonly Exercise[], query: string): Exercise[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...exercises];
  }
  return exercises.filter(
    (exercise) =>
      exercise.name.toLowerCase().includes(normalized) ||
      exercise.notes.toLowerCase().includes(normalized),
  );
}

export function formatSetsLabel(sets: number): string {
  return `${sets} ${sets === 1 ? 'set' : 'sets'}`;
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
