import type {
  CreateFoodInput,
  FoodItem,
  MealPlanSlot,
} from '../../../../database/index.ts';

export interface PlanMealEditorProps {
  slot: MealPlanSlot;
  foods: FoodItem[];
  onSaveSlot: (slotId: string, patch: { title?: string; time?: string }) => Promise<void>;
  onAddFood: (slotId: string, foodId: string, servings: number) => Promise<void>;
  onRemoveFood: (slotId: string, itemId: string) => Promise<void>;
  onQuickCreateFood: (input: CreateFoodInput) => Promise<FoodItem>;
  onOpenFoodLibrary?: () => void;
  onClose?: () => void;
}
