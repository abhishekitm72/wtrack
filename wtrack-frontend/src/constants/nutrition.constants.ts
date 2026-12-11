export const ACTIVE_NUTRITION_GOALS_ID = 'active' as const;

export const DEFAULT_CALORIE_GOAL = 0;
export const DEFAULT_PROTEIN_GOAL_G = 0;
export const DEFAULT_CARBS_GOAL_G = 0;
export const DEFAULT_FAT_GOAL_G = 0;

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
export const MAX_MEAL_TITLE_LENGTH = 60;
export const MAX_EXTRA_MEAL_TITLE_LENGTH = 60;

/** The food picker's "Recent" section: foods added by hand in this many days, at most this many. */
export const RECENT_FOODS_DAYS = 30;
export const MAX_RECENT_FOODS = 8;
