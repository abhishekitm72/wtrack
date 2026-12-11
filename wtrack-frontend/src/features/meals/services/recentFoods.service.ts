import { MAX_RECENT_FOODS } from '../../../constants/nutrition.constants.ts';
import type { DailyMealSlot, FoodItem } from '../../../database/types.ts';

/** A food added by hand recently, with the amount used the last time. */
export interface RecentFood {
  food: FoodItem;
  usualServings: number;
}

/**
 * Foods added to meals by hand (not copied from the plan), newest first: newest day, then later
 * meals and later items within a day. Each food once, with its newest servings.
 */
export function pickRecentFoods(
  days: readonly { date: string; slots: readonly DailyMealSlot[] }[],
  foodsById: ReadonlyMap<string, FoodItem>,
  limit: number = MAX_RECENT_FOODS,
): RecentFood[] {
  const recent: RecentFood[] = [];
  const seen = new Set<string>();
  const newestDayFirst = [...days].sort((a, b) => b.date.localeCompare(a.date));

  for (const day of newestDayFirst) {
    const laterMealFirst = [...day.slots].sort((a, b) => b.orderIndex - a.orderIndex);
    for (const slot of laterMealFirst) {
      for (const item of [...slot.items].reverse()) {
        if (item.fromPlan || !item.foodId || seen.has(item.foodId)) continue;
        const food = foodsById.get(item.foodId);
        if (!food) continue;
        seen.add(item.foodId);
        recent.push({ food, usualServings: item.servings });
        if (recent.length >= limit) return recent;
      }
    }
  }
  return recent;
}
