import { useEffect, useState, type FormEvent } from 'react';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import { Alert } from '@mui/material';
import { AppButton, AppDialog, AppNumberInput } from '../../../../components/index.ts';
import {
  MAX_CALORIE_GOAL,
  MAX_MACRO_GOAL_G,
  MIN_NUTRITION_GOAL,
} from '../../../../constants/nutrition.constants.ts';
import {
  calculateCaloriesFromMacros,
  validateNutritionGoals,
  type NutritionGoalsErrors,
} from '../../services/nutrition.service.ts';
import type { NutritionGoalsDialogProps } from './NutritionGoalsDialog.ts';
import './NutritionGoalsDialog.css';

export function NutritionGoalsDialog({
  open,
  goals,
  saving = false,
  onSave,
  onClose,
}: NutritionGoalsDialogProps) {
  const [calories, setCalories] = useState(goals.calories);
  const [proteinGrams, setProteinGrams] = useState(goals.proteinGrams);
  const [carbsGrams, setCarbsGrams] = useState(goals.carbsGrams);
  const [fatGrams, setFatGrams] = useState(goals.fatGrams);
  const [errors, setErrors] = useState<NutritionGoalsErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCalories(goals.calories);
      setProteinGrams(goals.proteinGrams);
      setCarbsGrams(goals.carbsGrams);
      setFatGrams(goals.fatGrams);
      setErrors({});
      setSubmitError(null);
    }
  }, [open, goals]);

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    const draft = { calories, proteinGrams, carbsGrams, fatGrams };
    const nextErrors = validateNutritionGoals(draft);
    setErrors(nextErrors);
    if (
      nextErrors.calories ||
      nextErrors.proteinGrams ||
      nextErrors.carbsGrams ||
      nextErrors.fatGrams
    ) {
      return;
    }
    setSubmitError(null);
    try {
      await onSave(draft);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save goals.');
    }
  };

  return (
    <AppDialog
      open={open}
      title="Daily Nutrition Goals"
      subtitle="Set your daily calorie and macro targets."
      maxWidth="sm"
      disableClose={saving}
      onClose={onClose}
      actions={
        <>
          <AppButton
            label="Cancel"
            variant="outlined"
            color="inherit"
            disabled={saving}
            onClick={onClose}
          />
          <AppButton
            label="Save Goals"
            loading={saving}
            onClick={() => void handleSubmit()}
          />
        </>
      }
    >
      <form className="wtrack-goals-dialog" onSubmit={(event) => void handleSubmit(event)} noValidate>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}

        <div className="wtrack-goals-dialog__macros">
          <AppNumberInput
            id="goal-protein"
            label="Protein"
            value={proteinGrams}
            onChange={setProteinGrams}
            min={MIN_NUTRITION_GOAL}
            max={MAX_MACRO_GOAL_G}
            step={5}
            unit="g"
            showSteppers={false}
            error={errors.proteinGrams}
            disabled={saving}
          />
          <AppNumberInput
            id="goal-carbs"
            label="Carbs"
            value={carbsGrams}
            onChange={setCarbsGrams}
            min={MIN_NUTRITION_GOAL}
            max={MAX_MACRO_GOAL_G}
            step={5}
            unit="g"
            showSteppers={false}
            error={errors.carbsGrams}
            disabled={saving}
          />
          <AppNumberInput
            id="goal-fat"
            label="Fat"
            value={fatGrams}
            onChange={setFatGrams}
            min={MIN_NUTRITION_GOAL}
            max={MAX_MACRO_GOAL_G}
            step={5}
            unit="g"
            showSteppers={false}
            error={errors.fatGrams}
            disabled={saving}
          />
        </div>

        <div className="wtrack-goals-dialog__calories-row">
          <AppNumberInput
            id="goal-calories"
            label="Daily Calories"
            value={calories}
            onChange={setCalories}
            min={MIN_NUTRITION_GOAL}
            max={MAX_CALORIE_GOAL}
            step={50}
            unit="kcal"
            showSteppers={false}
            error={errors.calories}
            disabled={saving}
          />
          <AppButton
            label="Calc from Macros"
            variant="outlined"
            size="small"
            startIcon={<CalculateOutlinedIcon fontSize="small" />}
            onClick={() =>
              setCalories(calculateCaloriesFromMacros(proteinGrams, carbsGrams, fatGrams))
            }
            disabled={saving}
          />
        </div>
      </form>
    </AppDialog>
  );
}
