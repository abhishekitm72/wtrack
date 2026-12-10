export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/*
 * Records that each device creates on its own for a day (the day's workout, its planned
 * exercises, the day's meal log and its planned meals) get ids derived from what they are,
 * so two devices that create the same day produce the same records, which then sync as one
 * instead of appearing twice.
 */

export function workoutSessionIdForDate(dateKey: string): string {
  return `ws-${dateKey}`;
}

export function dailyMealLogIdForDate(dateKey: string): string {
  return `ml-${dateKey}`;
}

/** `occurrence` counts repeats of the same exercise in one day's plan, from 0. */
export function plannedExerciseSessionId(
  dateKey: string,
  exerciseId: string,
  occurrence: number,
): string {
  return `es-${dateKey}-${exerciseId}-${occurrence}`;
}

export function plannedMealSlotId(dateKey: string, mealId: string): string {
  return `slot-${dateKey}-${mealId}`;
}
