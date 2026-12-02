import {
  ACTIVE_SPLIT_CONFIG_ID,
  MAX_EXERCISE_SETS,
  MAX_SPLIT_CYCLE_DAYS,
  MAX_SPLIT_DAY_NAME_LENGTH,
  MIN_EXERCISE_SETS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../constants/split.constants.ts';
import { generateId } from '../../utils/id.ts';
import { toLocalDateKey } from '../../utils/date.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type {
  AddSplitDayInput,
  SplitDay,
  SplitDayExercise,
  SplitState,
  UpdateSplitDayInput,
} from '../types.ts';

function validateCycleLength(length: number): number {
  if (!Number.isInteger(length) || length < MIN_SPLIT_CYCLE_DAYS || length > MAX_SPLIT_CYCLE_DAYS) {
    throw new Error(
      `Split cycle length must be a whole number between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS} days.`,
    );
  }
  return length;
}

function validateDayName(name: string | undefined): string {
  const trimmed = (name ?? '').trim();
  if (trimmed.length > MAX_SPLIT_DAY_NAME_LENGTH) {
    throw new Error(`Day name must be at most ${MAX_SPLIT_DAY_NAME_LENGTH} characters.`);
  }
  return trimmed;
}

function validateSets(sets: number): number {
  if (!Number.isInteger(sets) || sets < MIN_EXERCISE_SETS || sets > MAX_EXERCISE_SETS) {
    throw new Error(
      `Sets must be a whole number between ${MIN_EXERCISE_SETS} and ${MAX_EXERCISE_SETS}.`,
    );
  }
  return sets;
}

function normalizeDayExercises(exercises: SplitDayExercise[]): SplitDayExercise[] {
  return [...exercises]
    .sort((a, b) => a.order - b.order)
    .map((item, index) => ({
      ...item,
      sets: validateSets(item.sets),
      order: index,
    }));
}

function createEmptySplitDay(
  dayIndex: number,
  input: AddSplitDayInput = {},
  now: string = new Date().toISOString(),
): SplitDay {
  return {
    id: generateId(),
    dayIndex,
    name: validateDayName(input.name),
    type: input.type ?? 'workout',
    exercises: [],
    mealPlanId: input.mealPlanId ?? null,
    updatedAt: now,
  };
}

export async function getSplitState(database: WTrackDatabase = db): Promise<SplitState> {
  const [config, rawDays] = await Promise.all([
    database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
    database.splitDays.orderBy('dayIndex').toArray(),
  ]);

  const days = rawDays.map((day) => ({
    ...day,
    exercises: [...day.exercises].sort((a, b) => a.order - b.order),
  }));

  const cycleLength = config?.cycleLength ?? days.length;
  const cycleStartDate =
    config?.cycleStartDate ?? (days.length > 0 ? toLocalDateKey(new Date()) : null);
  return { cycleLength, cycleStartDate, days };
}

export async function setCycleStartDate(
  cycleStartDate: string,
  database: WTrackDatabase = db,
): Promise<void> {
  await database.transaction('rw', database.splitConfig, database.splitDays, async () => {
    const existingConfig = await database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID);
    const dayCount = await database.splitDays.count();
    await database.splitConfig.put({
      id: ACTIVE_SPLIT_CONFIG_ID,
      cycleLength: existingConfig?.cycleLength ?? dayCount,
      cycleStartDate,
      updatedAt: new Date().toISOString(),
    });
  });
}

export async function setCycleLength(
  targetLength: number,
  database: WTrackDatabase = db,
): Promise<SplitState> {
  const validatedLength = validateCycleLength(targetLength);

  return database.transaction('rw', database.splitConfig, database.splitDays, async () => {
    const [existingConfig, existingDays] = await Promise.all([
      database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
      database.splitDays.orderBy('dayIndex').toArray(),
    ]);
    const now = new Date().toISOString();
    const cycleStartDate = existingConfig?.cycleStartDate ?? toLocalDateKey(new Date());

    let nextDays: SplitDay[];
    if (validatedLength > existingDays.length) {
      const additions: SplitDay[] = [];
      for (let i = existingDays.length; i < validatedLength; i++) {
        additions.push(createEmptySplitDay(i, {}, now));
      }
      await database.splitDays.bulkAdd(additions);
      nextDays = [...existingDays, ...additions];
    } else if (validatedLength < existingDays.length) {
      const toKeep = existingDays.slice(0, validatedLength);
      const toRemove = existingDays.slice(validatedLength);
      await database.splitDays.bulkDelete(toRemove.map((day) => day.id));
      nextDays = toKeep;
    } else {
      nextDays = existingDays;
    }

    const normalizedDays = nextDays.map((day, index) => ({
      ...day,
      dayIndex: index,
    }));

    await database.splitDays.bulkPut(normalizedDays);
    await database.splitConfig.put({
      id: ACTIVE_SPLIT_CONFIG_ID,
      cycleLength: validatedLength,
      cycleStartDate,
      updatedAt: now,
    });

    return { cycleLength: validatedLength, cycleStartDate, days: normalizedDays };
  });
}

/**
 * Configures the repeating split cycle by specifying Working Days + Rest Days
 * (e.g. 4 working + 1 rest = 5-day repeating cycle), preserving existing workout
 * and rest day configurations where possible.
 */
export async function configureSplitComposition(
  workingDays: number,
  restDays: number,
  database: WTrackDatabase = db,
): Promise<SplitState> {
  if (!Number.isInteger(workingDays) || workingDays < 1) {
    throw new Error('Working days must be at least 1.');
  }
  if (!Number.isInteger(restDays) || restDays < 0) {
    throw new Error('Rest days must be 0 or more.');
  }
  const totalDays = validateCycleLength(workingDays + restDays);

  return database.transaction('rw', database.splitConfig, database.splitDays, async () => {
    const [existingConfig, existingDays] = await Promise.all([
      database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
      database.splitDays.orderBy('dayIndex').toArray(),
    ]);

    const now = new Date().toISOString();
    const cycleStartDate = existingConfig?.cycleStartDate ?? toLocalDateKey(new Date());

    const existingWorkouts = existingDays.filter((day) => day.type === 'workout');
    const existingRests = existingDays.filter((day) => day.type === 'rest');

    const nextWorkouts: SplitDay[] = [];
    for (let i = 0; i < workingDays; i += 1) {
      const reused = existingWorkouts[i];
      if (reused) {
        nextWorkouts.push(reused);
      } else {
        nextWorkouts.push(createEmptySplitDay(i, { type: 'workout' }, now));
      }
    }

    const nextRests: SplitDay[] = [];
    for (let i = 0; i < restDays; i += 1) {
      const reused = existingRests[i];
      if (reused) {
        nextRests.push(reused);
      } else {
        nextRests.push(createEmptySplitDay(workingDays + i, { type: 'rest' }, now));
      }
    }

    const nextDays = [...nextWorkouts, ...nextRests].map((day, index) => ({
      ...day,
      dayIndex: index,
      updatedAt: now,
    }));

    const keptIds = new Set(nextDays.map((day) => day.id));
    const removedIds = existingDays.filter((day) => !keptIds.has(day.id)).map((day) => day.id);

    if (removedIds.length > 0) {
      await database.splitDays.bulkDelete(removedIds);
    }
    await database.splitDays.bulkPut(nextDays);
    await database.splitConfig.put({
      id: ACTIVE_SPLIT_CONFIG_ID,
      cycleLength: totalDays,
      cycleStartDate,
      updatedAt: now,
    });

    return { cycleLength: totalDays, cycleStartDate, days: nextDays };
  });
}

export async function addSplitDay(
  input: AddSplitDayInput = {},
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  return database.transaction('rw', database.splitConfig, database.splitDays, async () => {
    const [existingConfig, existingDays] = await Promise.all([
      database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
      database.splitDays.orderBy('dayIndex').toArray(),
    ]);
    if (existingDays.length >= MAX_SPLIT_CYCLE_DAYS) {
      throw new Error(`Split cycle cannot exceed ${MAX_SPLIT_CYCLE_DAYS} days.`);
    }

    const now = new Date().toISOString();
    const cycleStartDate = existingConfig?.cycleStartDate ?? toLocalDateKey(new Date());
    const newDay = createEmptySplitDay(existingDays.length, input, now);
    await database.splitDays.add(newDay);
    await database.splitConfig.put({
      id: ACTIVE_SPLIT_CONFIG_ID,
      cycleLength: existingDays.length + 1,
      cycleStartDate,
      updatedAt: now,
    });

    return newDay;
  });
}

export async function updateSplitDay(
  dayId: string,
  patch: UpdateSplitDayInput,
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  return database.transaction(
    'rw',
    database.splitDays,
    database.exercises,
    database.mealPlans,
    async () => {
      const existing = await database.splitDays.get(dayId);
      if (!existing) {
        throw new Error('Split day not found.');
      }

      const nextType = patch.type ?? existing.type;
      const nextName = patch.name !== undefined ? validateDayName(patch.name) : existing.name;

      let nextMealPlanId = existing.mealPlanId;
      if (patch.mealPlanId !== undefined) {
        if (patch.mealPlanId !== null) {
          const mealPlan = await database.mealPlans.get(patch.mealPlanId);
          if (!mealPlan) {
            throw new Error('Selected meal plan not found.');
          }
        }
        nextMealPlanId = patch.mealPlanId;
      }

      let nextExercises: SplitDayExercise[];
      if (nextType === 'rest') {
        nextExercises = [];
      } else if (patch.exercises !== undefined) {
        const allExerciseIds = new Set(
          (await database.exercises.toArray()).map((exercise) => exercise.id),
        );
        const validEntries = patch.exercises.filter((entry) =>
          allExerciseIds.has(entry.exerciseId),
        );
        nextExercises = normalizeDayExercises(validEntries);
      } else {
        nextExercises = existing.exercises;
      }

      const updated: SplitDay = {
        ...existing,
        name: nextName,
        type: nextType,
        exercises: nextExercises,
        mealPlanId: nextMealPlanId,
        updatedAt: new Date().toISOString(),
      };

      await database.splitDays.put(updated);
      return updated;
    },
  );
}

export async function deleteSplitDay(
  dayId: string,
  database: WTrackDatabase = db,
): Promise<SplitState> {
  return database.transaction('rw', database.splitConfig, database.splitDays, async () => {
    const [existingConfig, existingDays] = await Promise.all([
      database.splitConfig.get(ACTIVE_SPLIT_CONFIG_ID),
      database.splitDays.orderBy('dayIndex').toArray(),
    ]);
    if (!existingDays.some((day) => day.id === dayId)) {
      throw new Error('Split day not found.');
    }
    if (existingDays.length <= MIN_SPLIT_CYCLE_DAYS) {
      throw new Error(`A split cycle must have at least ${MIN_SPLIT_CYCLE_DAYS} day.`);
    }

    const now = new Date().toISOString();
    const cycleStartDate = existingConfig?.cycleStartDate ?? toLocalDateKey(new Date());
    await database.splitDays.delete(dayId);

    const remaining = existingDays
      .filter((day) => day.id !== dayId)
      .map((day, index) => ({
        ...day,
        dayIndex: index,
        updatedAt: now,
      }));

    await database.splitDays.bulkPut(remaining);
    await database.splitConfig.put({
      id: ACTIVE_SPLIT_CONFIG_ID,
      cycleLength: remaining.length,
      cycleStartDate,
      updatedAt: now,
    });

    return { cycleLength: remaining.length, cycleStartDate, days: remaining };
  });
}

export async function reorderSplitDays(
  orderedDayIds: string[],
  database: WTrackDatabase = db,
): Promise<SplitDay[]> {
  return database.transaction('rw', database.splitDays, async () => {
    const existingDays = await database.splitDays.orderBy('dayIndex').toArray();
    if (orderedDayIds.length !== existingDays.length) {
      throw new Error('Reorder list must include all split days.');
    }

    const dayMap = new Map(existingDays.map((day) => [day.id, day]));
    const now = new Date().toISOString();
    const reordered: SplitDay[] = orderedDayIds.map((id, index) => {
      const day = dayMap.get(id);
      if (!day) {
        throw new Error(`Unknown split day id: ${id}`);
      }
      return {
        ...day,
        dayIndex: index,
        updatedAt: now,
      };
    });

    await database.splitDays.bulkPut(reordered);
    return reordered;
  });
}

export async function assignExercisesToDay(
  dayId: string,
  exerciseIds: string[],
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  return database.transaction('rw', database.splitDays, database.exercises, async () => {
    const day = await database.splitDays.get(dayId);
    if (!day) {
      throw new Error('Split day not found.');
    }
    if (day.type === 'rest') {
      throw new Error('Cannot assign exercises to a rest day.');
    }

    const exercises = await database.exercises.bulkGet(exerciseIds);
    const existingOrderCount = day.exercises.length;
    const additions: SplitDayExercise[] = [];

    exerciseIds.forEach((exerciseId, idx) => {
      const exercise = exercises[idx];
      if (!exercise) {
        return;
      }
      additions.push({
        id: generateId(),
        exerciseId,
        sets: validateSets(exercise.defaultSets),
        order: existingOrderCount + additions.length,
      });
    });

    const updated: SplitDay = {
      ...day,
      exercises: normalizeDayExercises([...day.exercises, ...additions]),
      updatedAt: new Date().toISOString(),
    };

    await database.splitDays.put(updated);
    return updated;
  });
}

export async function reorderDayExercises(
  dayId: string,
  orderedAssignmentIds: string[],
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  return database.transaction('rw', database.splitDays, async () => {
    const day = await database.splitDays.get(dayId);
    if (!day) {
      throw new Error('Split day not found.');
    }
    if (orderedAssignmentIds.length !== day.exercises.length) {
      throw new Error('Reorder list must include all assigned exercises.');
    }

    const map = new Map(day.exercises.map((item) => [item.id, item]));
    const reordered: SplitDayExercise[] = orderedAssignmentIds.map((id, index) => {
      const entry = map.get(id);
      if (!entry) {
        throw new Error(`Unknown assigned exercise id: ${id}`);
      }
      return { ...entry, order: index };
    });

    const updated: SplitDay = {
      ...day,
      exercises: reordered,
      updatedAt: new Date().toISOString(),
    };

    await database.splitDays.put(updated);
    return updated;
  });
}

export async function updateDayExerciseSets(
  dayId: string,
  assignmentId: string,
  sets: number,
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  const validSets = validateSets(sets);

  return database.transaction('rw', database.splitDays, async () => {
    const day = await database.splitDays.get(dayId);
    if (!day) {
      throw new Error('Split day not found.');
    }

    const found = day.exercises.some((item) => item.id === assignmentId);
    if (!found) {
      throw new Error('Assigned exercise not found.');
    }

    const updated: SplitDay = {
      ...day,
      exercises: day.exercises.map((item) =>
        item.id === assignmentId ? { ...item, sets: validSets } : item,
      ),
      updatedAt: new Date().toISOString(),
    };

    await database.splitDays.put(updated);
    return updated;
  });
}

export async function removeExerciseFromDay(
  dayId: string,
  assignmentId: string,
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  return database.transaction('rw', database.splitDays, async () => {
    const day = await database.splitDays.get(dayId);
    if (!day) {
      throw new Error('Split day not found.');
    }

    const remaining = day.exercises.filter((item) => item.id !== assignmentId);
    const updated: SplitDay = {
      ...day,
      exercises: normalizeDayExercises(remaining),
      updatedAt: new Date().toISOString(),
    };

    await database.splitDays.put(updated);
    return updated;
  });
}

export async function setDayMealPlan(
  dayId: string,
  mealPlanId: string | null,
  database: WTrackDatabase = db,
): Promise<SplitDay> {
  return updateSplitDay(dayId, { mealPlanId }, database);
}
