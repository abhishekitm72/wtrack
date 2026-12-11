import { ACTIVE_USER_PROFILE_ID } from '../../constants/profile.constants.ts';
import { STARTER_EXERCISES, STARTER_FOODS } from '../../constants/starterLibrary.constants.ts';
import { slugify, starterExerciseId, starterFoodId } from '../../utils/id.ts';
import { db, type WTrackDatabase } from '../db.ts';
import { createDefaultUserProfile } from './profile.repository.ts';
import type { Exercise, FoodItem } from '../types.ts';

export interface StarterLibraryResult {
  exercisesAdded: number;
  foodsAdded: number;
}

/** A word without a plain plural ending: "curls" → "curl", "crunches" → "crunch", "press" stays. */
function singular(word: string): string {
  if (/(ch|sh|ss|x)es$/.test(word)) return word.slice(0, -2);
  if (/[^s]s$/.test(word)) return word.slice(0, -1);
  return word;
}

/** Names that differ only in case, spacing, punctuation or a plural match: "Push Ups" = "Push-Up". */
const nameKey = (name: string) => slugify(name).split('-').map(singular).join('-');

/**
 * Adds the starter exercises and foods to this account, once. Call it only once this device has
 * the account's data (after a successful sync), so the user's own copies are seen and kept.
 *
 * - "Once" is recorded on the synced profile (`starterLibraryAddedAt`), so every device skips it
 *   afterwards and anything the user deletes never comes back.
 * - A listed item is skipped when the library already has it, by id or by name (ignoring case,
 *   spacing, punctuation and a plural ending).
 * - Items get ids derived from their names and are saved as never edited, so two devices adding
 *   at the same time produce one copy, and any stored copy or deletion wins in sync.
 *
 * Returns `null` when the starter library was already added to this account.
 */
export async function addStarterLibraryOnce(
  database: WTrackDatabase = db,
): Promise<StarterLibraryResult | null> {
  return database.transaction(
    'rw',
    [database.exercises, database.foods, database.userProfile],
    async () => {
      const profile = await database.userProfile.get(ACTIVE_USER_PROFILE_ID);
      if (profile?.starterLibraryAddedAt) return null;

      const [exercises, foods] = await Promise.all([
        database.exercises.toArray(),
        database.foods.toArray(),
      ]);
      const now = new Date().toISOString();

      const exerciseIds = new Set(exercises.map((e) => e.id));
      const exerciseNames = new Set(exercises.map((e) => nameKey(e.name)));
      const newExercises: Exercise[] = STARTER_EXERCISES.filter(
        (item) =>
          !exerciseIds.has(starterExerciseId(item.name)) &&
          !exerciseNames.has(nameKey(item.name)),
      ).map((item) => ({
        id: starterExerciseId(item.name),
        name: item.name,
        notes: item.bodyPart,
        defaultSets: item.defaultSets,
        repRange: item.repRange,
        weightStepKg: item.weightStepKg,
        createdAt: now,
        updatedAt: now,
      }));

      const foodIds = new Set(foods.map((f) => f.id));
      const foodNames = new Set(foods.map((f) => nameKey(f.name)));
      const newFoods: FoodItem[] = STARTER_FOODS.filter(
        (item) => !foodIds.has(starterFoodId(item.name)) && !foodNames.has(nameKey(item.name)),
      ).map((item) => ({
        id: starterFoodId(item.name),
        ...item,
        createdAt: now,
        updatedAt: now,
      }));

      await database.exercises.bulkAdd(newExercises);
      await database.foods.bulkAdd(newFoods);
      // The marker leaves the profile's `updatedAt` alone, so it never undoes a profile edit made on
      // another device (sync uploads it anyway). A profile made here because this device has none
      // yet is dated 1970, so it never replaces the account's stored one.
      await database.userProfile.put({
        ...(profile ?? { ...createDefaultUserProfile(), updatedAt: new Date(0).toISOString() }),
        starterLibraryAddedAt: now,
      });

      return { exercisesAdded: newExercises.length, foodsAdded: newFoods.length };
    },
  );
}
