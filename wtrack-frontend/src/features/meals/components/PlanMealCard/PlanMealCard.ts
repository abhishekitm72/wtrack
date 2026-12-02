import type { MealPlanSlot } from '../../../../database/index.ts';

export interface PlanMealCardProps {
  slot: MealPlanSlot;
  index: number;
  totalMeals: number;
  selected: boolean;
  onSelect: (slotId: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onDelete: (slot: MealPlanSlot) => void;
}
