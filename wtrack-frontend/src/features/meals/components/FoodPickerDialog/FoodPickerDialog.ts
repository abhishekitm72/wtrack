import type { CreateFoodInput, FoodItem } from '../../../../database/index.ts';

export interface FoodPickerDialogProps {
  open: boolean;
  title?: string;
  foods: readonly FoodItem[];
  submitting?: boolean;
  onSelectFood: (foodId: string, servings: number) => Promise<void> | void;
  onCreateFood?: (input: CreateFoodInput) => Promise<FoodItem>;
  onOpenLibrary?: () => void;
  onClose: () => void;
}
