import { useEffect, useState, type FormEvent } from 'react';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import { Alert } from '@mui/material';
import {
  AppButton,
  AppDialog,
  AppNumberInput,
  AppTextField,
} from '../../../../components/index.ts';
import {
  MAX_FOOD_CALORIES,
  MAX_FOOD_MACRO_G,
  MAX_FOOD_NAME_LENGTH,
  MAX_SERVING_SIZE_LENGTH,
  MIN_FOOD_MACRO,
} from '../../../../constants/nutrition.constants.ts';
import {
  calculateCaloriesFromMacros,
  hasFoodFormErrors,
  validateFoodForm,
  type FoodFormErrors,
  type FoodFormValues,
} from '../../services/nutrition.service.ts';
import {
  createInitialFoodFormValues,
  type FoodFormDialogProps,
} from './FoodFormDialog.ts';
import './FoodFormDialog.css';

export function FoodFormDialog({
  open,
  food,
  submitting = false,
  submitError,
  onSubmit,
  onClose,
}: FoodFormDialogProps) {
  const [values, setValues] = useState<FoodFormValues>(() => createInitialFoodFormValues(food));
  const [errors, setErrors] = useState<FoodFormErrors>({});

  useEffect(() => {
    if (open) {
      setValues(createInitialFoodFormValues(food));
      setErrors({});
    }
  }, [open, food]);

  const handleAutoCalcCalories = () => {
    const calculated = calculateCaloriesFromMacros(
      values.proteinGrams,
      values.carbsGrams,
      values.fatGrams,
    );
    setValues((prev) => ({ ...prev, calories: calculated }));
    if (errors.calories) {
      setErrors((prev) => ({ ...prev, calories: undefined }));
    }
  };

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    const validationErrors = validateFoodForm(values);
    setErrors(validationErrors);
    if (hasFoodFormErrors(validationErrors)) {
      return;
    }
    await onSubmit({
      name: values.name.trim(),
      servingSize: values.servingSize.trim(),
      calories: Math.round(values.calories),
      proteinGrams: values.proteinGrams,
      carbsGrams: values.carbsGrams,
      fatGrams: values.fatGrams,
    });
  };

  return (
    <AppDialog
      open={open}
      title={food ? 'Edit Food' : 'New Food'}
      maxWidth="sm"
      disableClose={submitting}
      onClose={onClose}
      actions={
        <>
          <AppButton
            label="Cancel"
            variant="outlined"
            color="inherit"
            disabled={submitting}
            onClick={onClose}
          />
          <AppButton
            label={food ? 'Save Changes' : 'Create Food'}
            loading={submitting}
            onClick={() => void handleSubmit()}
          />
        </>
      }
    >
      <form className="wtrack-food-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}

        <AppTextField
          id="food-name"
          label="Food Name"
          value={values.name}
          onChange={(next) => {
            setValues((prev) => ({ ...prev, name: next }));
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="e.g., Grilled Chicken Breast"
          required
          autoFocus
          maxLength={MAX_FOOD_NAME_LENGTH}
          error={errors.name}
          disabled={submitting}
        />

        <AppTextField
          id="food-serving-size"
          label="Serving Size"
          value={values.servingSize}
          onChange={(next) => {
            setValues((prev) => ({ ...prev, servingSize: next }));
            if (errors.servingSize) setErrors((prev) => ({ ...prev, servingSize: undefined }));
          }}
          placeholder="e.g., 100 g, 1 scoop, 2 eggs"
          required
          maxLength={MAX_SERVING_SIZE_LENGTH}
          error={errors.servingSize}
          disabled={submitting}
        />

        <div className="wtrack-food-form__macro-grid">
          <AppNumberInput
            id="food-protein"
            label="Protein"
            value={values.proteinGrams}
            onChange={(next) => setValues((prev) => ({ ...prev, proteinGrams: next }))}
            min={MIN_FOOD_MACRO}
            max={MAX_FOOD_MACRO_G}
            step={1}
            allowDecimal
            unit="g"
            showSteppers={false}
            error={errors.proteinGrams}
            disabled={submitting}
          />
          <AppNumberInput
            id="food-carbs"
            label="Carbs"
            value={values.carbsGrams}
            onChange={(next) => setValues((prev) => ({ ...prev, carbsGrams: next }))}
            min={MIN_FOOD_MACRO}
            max={MAX_FOOD_MACRO_G}
            step={1}
            allowDecimal
            unit="g"
            showSteppers={false}
            error={errors.carbsGrams}
            disabled={submitting}
          />
          <AppNumberInput
            id="food-fat"
            label="Fat"
            value={values.fatGrams}
            onChange={(next) => setValues((prev) => ({ ...prev, fatGrams: next }))}
            min={MIN_FOOD_MACRO}
            max={MAX_FOOD_MACRO_G}
            step={1}
            allowDecimal
            unit="g"
            showSteppers={false}
            error={errors.fatGrams}
            disabled={submitting}
          />
        </div>

        <div className="wtrack-food-form__calories-row">
          <AppNumberInput
            id="food-calories"
            label="Calories"
            value={values.calories}
            onChange={(next) => setValues((prev) => ({ ...prev, calories: next }))}
            min={MIN_FOOD_MACRO}
            max={MAX_FOOD_CALORIES}
            step={10}
            unit="kcal"
            showSteppers={false}
            error={errors.calories}
            disabled={submitting}
          />
          <AppButton
            label="Calc from Macros"
            variant="outlined"
            size="small"
            startIcon={<CalculateOutlinedIcon fontSize="small" />}
            onClick={handleAutoCalcCalories}
            disabled={submitting}
          />
        </div>
      </form>
    </AppDialog>
  );
}
