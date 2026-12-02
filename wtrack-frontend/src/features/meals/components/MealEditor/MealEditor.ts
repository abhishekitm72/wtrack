import type {
  CreateFoodInput,
  FoodItem,
  MealTemplate,
  UpdateMealInput,
} from '../../../../database/index.ts';

export interface MealEditorProps {
  meal: MealTemplate;
  foods: readonly FoodItem[];
  onSaveMeal: (mealId: string, patch: UpdateMealInput) => Promise<void>;
  onDeleteMeal: (meal: MealTemplate) => void;
  onAddFood: (mealId: string, foodId: string, servings: number) => Promise<void>;
  onUpdateFoodServings: (mealId: string, itemId: string, servings: number) => Promise<void>;
  onRemoveFood: (mealId: string, itemId: string) => Promise<void>;
  onQuickCreateFood: (input: CreateFoodInput) => Promise<FoodItem>;
  onOpenFoodLibrary?: () => void;
  onClose?: () => void;
}
