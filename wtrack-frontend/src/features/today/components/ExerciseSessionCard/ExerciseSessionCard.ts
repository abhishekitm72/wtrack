import type {
  ExerciseHistorySession,
  ExerciseSession,
  WorkoutSet,
} from '../../../../database/index.ts';

export interface ExerciseSessionCardProps {
  exerciseSession: ExerciseSession;
  displayOrder: number;
  notes?: string;
  sets: readonly WorkoutSet[];
  historySessions: readonly ExerciseHistorySession[];
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleComplete: (isCompleted: boolean) => Promise<void>;
  onLogDefaultSets: () => Promise<void>;
  onAddSet: () => Promise<void>;
  onSaveSet: (setId: string, patch: { weightKg?: number; reps?: number }) => Promise<void>;
  onDeleteSet: (setId: string) => Promise<void>;
}

export function formatLogDefaultSetsLabel(defaultSets: number): string {
  return `Log ${defaultSets} ${defaultSets === 1 ? 'Set' : 'Sets'}`;
}

export function formatExerciseSetSummary(loggedCount: number, defaultSets: number): string {
  if (loggedCount === 0) {
    return `${defaultSets} ${defaultSets === 1 ? 'set' : 'sets'} planned`;
  }
  return `${loggedCount} ${loggedCount === 1 ? 'set' : 'sets'} logged`;
}

export function canLogDefaultSets(existingSetCount: number, defaultSets: number): boolean {
  return existingSetCount < defaultSets;
}
