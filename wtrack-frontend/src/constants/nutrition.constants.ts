export const ACTIVE_NUTRITION_GOALS_ID = 'active' as const;

export const DEFAULT_CALORIE_GOAL = 1870;
export const DEFAULT_PROTEIN_GOAL_G = 160;
export const DEFAULT_CARBS_GOAL_G = 150;
export const DEFAULT_FAT_GOAL_G = 70;

export const KCAL_PER_GRAM_PROTEIN = 4;
export const KCAL_PER_GRAM_CARBS = 4;
export const KCAL_PER_GRAM_FAT = 9;

export const MIN_NUTRITION_GOAL = 0;
export const MAX_CALORIE_GOAL = 2500;
export const MAX_MACRO_GOAL_G = 1000;

export const MIN_FOOD_MACRO = 0;
export const MAX_FOOD_CALORIES = 5000;
export const MAX_FOOD_MACRO_G = 500;
export const MIN_SERVINGS = 0.25;
export const MAX_SERVINGS = 50;
export const SERVINGS_STEP = 0.25;

export const MAX_FOOD_NAME_LENGTH = 80;
export const MAX_SERVING_SIZE_LENGTH = 40;
export const MAX_MEAL_PLAN_NAME_LENGTH = 80;
export const MAX_EXTRA_MEAL_TITLE_LENGTH = 60;

export const STANDARD_MEAL_SLOTS = [
  { slotType: 'breakfast', title: 'Breakfast' },
  { slotType: 'lunch', title: 'Lunch' },
  { slotType: 'pre-workout', title: 'Pre Workout' },
  { slotType: 'post-workout', title: 'Post Workout' },
  { slotType: 'snacks1', title: 'Snacks 1' },
  { slotType: 'snacks2', title: 'Snacks 2' },
  { slotType: 'before-bed', title: 'Before Bed' },
] as const;
