import type {
  ExerciseHistorySession,
  ExerciseSession,
  WorkoutSet,
} from '../../../../database/index.ts';

export interface ExerciseSessionCardProps {
  exerciseSession: ExerciseSession;
  displayOrder: number;
  notes?: string;
  repRange?: string;
  weightStepKg: number;
  sets: readonly WorkoutSet[];
  historySessions: readonly ExerciseHistorySession[];
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleComplete: (isCompleted: boolean) => Promise<void>;
  /** Saves the sets still on screen and marks the exercise complete. */
  onDone: (drafts: readonly { weightKg: number; reps: number }[]) => Promise<void>;
  onSaveSet: (setId: string, patch: { weightKg?: number; reps?: number }) => Promise<void>;
  onDeleteSet: (setId: string) => Promise<void>;
}

export const FIRST_TIME_WEIGHT_HELPER = 'Enter your starting weight';

export function formatExerciseSetSummary(loggedCount: number, defaultSets: number): string {
  if (loggedCount === 0) {
    return `${defaultSets} ${defaultSets === 1 ? 'set' : 'sets'} planned`;
  }
  return `${loggedCount} ${loggedCount === 1 ? 'set' : 'sets'} logged`;
}
