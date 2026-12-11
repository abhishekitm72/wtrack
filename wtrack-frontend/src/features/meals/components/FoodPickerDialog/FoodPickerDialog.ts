import type { CreateFoodInput, FoodItem } from '../../../../database/index.ts';
import type { RecentFood } from '../../services/recentFoods.service.ts';

export interface FoodPickerDialogProps {
  open: boolean;
  title?: string;
  foods: readonly FoodItem[];
  /** Foods added by hand lately, shown first with their usual amount (Today only). */
  recentFoods?: readonly RecentFood[];
  submitting?: boolean;
  onSelectFood: (foodId: string, servings: number) => Promise<void> | void;
  onCreateFood?: (input: CreateFoodInput) => Promise<FoodItem>;
  onClose: () => void;
}

export const RECENT_SERVINGS_HELPER = 'Recent foods use your usual amount until you change this.';
