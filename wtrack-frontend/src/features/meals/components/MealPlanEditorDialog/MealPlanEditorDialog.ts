import type {
  CreateFoodInput,
  FoodItem,
  MealPlan,
  StandardMealSlotType,
} from '../../../../database/index.ts';

export interface MealPlanEditorDialogProps {
  open: boolean;
  plan: MealPlan | null;
  foods: readonly FoodItem[];
  onRename: (planId: string, name: string) => Promise<void>;
  onAddFoodToSlot: (
    planId: string,
    slotType: StandardMealSlotType,
    foodId: string,
    servings: number,
  ) => Promise<void>;
  onUpdateServings: (
    planId: string,
    slotType: StandardMealSlotType,
    itemId: string,
    servings: number,
  ) => Promise<void>;
  onRemoveFoodFromSlot: (
    planId: string,
    slotType: StandardMealSlotType,
    itemId: string,
  ) => Promise<void>;
  onQuickCreateFood: (input: CreateFoodInput) => Promise<FoodItem>;
  onClose: () => void;
}
