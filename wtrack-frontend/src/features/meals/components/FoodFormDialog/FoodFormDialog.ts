import type { FoodItem } from '../../../../database/index.ts';
import type { FoodFormValues } from '../../services/nutrition.service.ts';

export interface FoodFormDialogProps {
  open: boolean;
  food?: FoodItem | null;
  submitting?: boolean;
  submitError?: string | null;
  onSubmit: (values: FoodFormValues) => Promise<void> | void;
  onClose: () => void;
}

export function createInitialFoodFormValues(food?: FoodItem | null): FoodFormValues {
  if (!food) {
    return {
      name: '',
      servingSize: '100 g',
      calories: 0,
      proteinGrams: 0,
      carbsGrams: 0,
      fatGrams: 0,
    };
  }
  return {
    name: food.name,
    servingSize: food.servingSize,
    calories: food.calories,
    proteinGrams: food.proteinGrams,
    carbsGrams: food.carbsGrams,
    fatGrams: food.fatGrams,
  };
}
