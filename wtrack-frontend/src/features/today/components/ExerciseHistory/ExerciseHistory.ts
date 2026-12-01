import type { ExerciseHistorySession } from '../../../../database/index.ts';
import { formatWeightKg } from '../../services/exerciseHistory.service.ts';

export interface ExerciseHistoryProps {
  sessions: readonly ExerciseHistorySession[];
}

export function formatHistorySetChip(setNumber: number, weightKg: number, reps: number): string {
  return `#${setNumber}: ${formatWeightKg(weightKg)} kg × ${reps}`;
}
