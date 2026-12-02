import type { NutritionGoals, UpdateNutritionGoalsInput } from '../../../../database/index.ts';

export interface NutritionGoalsDialogProps {
  open: boolean;
  goals: NutritionGoals;
  saving?: boolean;
  onSave: (input: UpdateNutritionGoalsInput) => Promise<void>;
  onClose: () => void;
}
