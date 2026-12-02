import type { MealTemplate } from '../../../../database/index.ts';

export interface MealRowProps {
  meal: MealTemplate;
  index: number;
  totalMeals: number;
  selected: boolean;
  onSelect: (mealId: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
}
