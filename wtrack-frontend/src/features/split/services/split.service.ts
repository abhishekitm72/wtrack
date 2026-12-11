import type {
  Exercise,
  SplitDay,
  SplitDayExercise,
} from '../../../database/index.ts';

export interface ResolvedDayExercise {
  assignment: SplitDayExercise;
  exercise: Exercise | undefined;
}

export function getSplitDayNumberLabel(dayIndex: number): string {
  return `Day ${dayIndex + 1}`;
}

export function getSplitDayDisplayName(day: SplitDay): string {
  if (day.name.trim()) {
    return day.name.trim();
  }
  return day.type === 'rest' ? 'Rest Day' : `Workout Day ${day.dayIndex + 1}`;
}

export function moveItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

/** Shown for an exercise a split day still points to but the library no longer has. */
export const REMOVED_EXERCISE_LABEL = 'Removed exercise';

export function resolveDayExercises(
  day: SplitDay,
  exerciseMap: ReadonlyMap<string, Exercise>,
): ResolvedDayExercise[] {
  return [...day.exercises]
    .sort((a, b) => a.order - b.order)
    .map((assignment) => ({
      assignment,
      exercise: exerciseMap.get(assignment.exerciseId),
    }));
}
