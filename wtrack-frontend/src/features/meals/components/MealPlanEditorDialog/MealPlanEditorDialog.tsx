import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Alert, IconButton, Tooltip, Typography } from '@mui/material';
import {
  AppButton,
  AppDialog,
  AppNumberInput,
  AppTextField,
  MacroSummary,
} from '../../../../components/index.ts';
import {
  MAX_MEAL_PLAN_NAME_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
  SERVINGS_STEP,
  STANDARD_MEAL_SLOTS,
} from '../../../../constants/nutrition.constants.ts';
import type { StandardMealSlotType } from '../../../../database/index.ts';
import {
  computeMealPlanSummary,
  scalePlanItemMacros,
} from '../../services/nutrition.service.ts';
import { FoodPickerDialog } from '../FoodPickerDialog/FoodPickerDialog.tsx';
import type { MealPlanEditorDialogProps } from './MealPlanEditorDialog.ts';
import './MealPlanEditorDialog.css';

export function MealPlanEditorDialog({
  open,
  plan,
  foods,
  onRename,
  onAddFoodToSlot,
  onUpdateServings,
  onRemoveFoodFromSlot,
  onQuickCreateFood,
  onClose,
}: MealPlanEditorDialogProps) {
  const [name, setName] = useState(plan?.name ?? '');
  const [savingName, setSavingName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerSlot, setPickerSlot] = useState<StandardMealSlotType | null>(null);
  const [addingFood, setAddingFood] = useState(false);

  useEffect(() => {
    if (plan) {
      setName(plan.name);
      setError(null);
    }
  }, [plan]);

  if (!plan) return null;

  const summary = computeMealPlanSummary(plan);
  const nameChanged = name.trim() !== plan.name && name.trim().length > 0;

  const handleRename = async () => {
    if (!nameChanged) return;
    setSavingName(true);
    setError(null);
    try {
      await onRename(plan.id, name.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rename meal plan.');
    } finally {
      setSavingName(false);
    }
  };

  const handleSelectFood = async (foodId: string, servings: number) => {
    if (!pickerSlot) return;
    setAddingFood(true);
    setError(null);
    try {
      await onAddFoodToSlot(plan.id, pickerSlot, foodId, servings);
      setPickerSlot(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add food to meal plan.');
    } finally {
      setAddingFood(false);
    }
  };

  return (
    <>
      <AppDialog
        open={open}
        title="Edit Meal Plan"
        subtitle="Configure foods for each meal slot in this plan."
        maxWidth="md"
        onClose={onClose}
        actions={<AppButton label="Done" onClick={onClose} />}
      >
        <div className="wtrack-meal-plan-editor">
          {error ? <Alert severity="error">{error}</Alert> : null}

          <div className="wtrack-meal-plan-editor__name-row">
            <AppTextField
              id="meal-plan-name"
              label="Meal Plan Name"
              value={name}
              onChange={setName}
              maxLength={MAX_MEAL_PLAN_NAME_LENGTH}
            />
            <AppButton
              label="Save"
              variant="outlined"
              disabled={!nameChanged}
              loading={savingName}
              onClick={() => void handleRename()}
            />
          </div>

          <MacroSummary
            calories={summary.calories}
            proteinGrams={summary.proteinGrams}
            carbsGrams={summary.carbsGrams}
            fatGrams={summary.fatGrams}
          />

          {STANDARD_MEAL_SLOTS.map(({ slotType, title }) => {
            const slot = plan.slots.find((s) => s.slotType === slotType);
            const items = slot?.items ?? [];

            return (
              <div key={slotType} className="wtrack-meal-plan-editor__slot">
                <div className="wtrack-meal-plan-editor__slot-header">
                  <Typography variant="subtitle1" fontWeight={700}>
                    {title}
                  </Typography>
                  <AppButton
                    label="Add Food"
                    variant="outlined"
                    size="small"
                    startIcon={<AddIcon fontSize="small" />}
                    onClick={() => setPickerSlot(slotType)}
                  />
                </div>

                {items.length === 0 ? (
                  <Typography variant="body2" className="wtrack-meal-plan-editor__empty">
                    No foods added to {title.toLowerCase()} yet.
                  </Typography>
                ) : (
                  <div className="wtrack-meal-plan-editor__items">
                    {items.map((item) => {
                      const macros = scalePlanItemMacros(item);
                      return (
                        <div key={item.id} className="wtrack-meal-plan-editor__item">
                          <div className="wtrack-meal-plan-editor__item-top">
                            <div>
                              <Typography variant="body2" fontWeight={600}>
                                {item.foodName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {item.servingSize} per serving
                              </Typography>
                            </div>
                            <Tooltip title={`Remove ${item.foodName}`}>
                              <IconButton
                                aria-label={`Remove ${item.foodName}`}
                                size="small"
                                color="error"
                                onClick={() =>
                                  void onRemoveFoodFromSlot(plan.id, slotType, item.id)
                                }
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </div>

                          <div className="wtrack-meal-plan-editor__item-controls">
                            <AppNumberInput
                              label="Servings"
                              ariaLabel={`${item.foodName} servings`}
                              value={item.servings}
                              onChange={(next) =>
                                void onUpdateServings(plan.id, slotType, item.id, next)
                              }
                              min={MIN_SERVINGS}
                              max={MAX_SERVINGS}
                              step={SERVINGS_STEP}
                              allowDecimal
                              size="small"
                            />
                            <MacroSummary
                              calories={macros.calories}
                              proteinGrams={macros.proteinGrams}
                              carbsGrams={macros.carbsGrams}
                              fatGrams={macros.fatGrams}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AppDialog>

      <FoodPickerDialog
        open={pickerSlot !== null}
        title={
          pickerSlot
            ? `Add Food to ${STANDARD_MEAL_SLOTS.find((s) => s.slotType === pickerSlot)?.title ?? ''}`
            : 'Add Food'
        }
        foods={foods}
        submitting={addingFood}
        onSelectFood={handleSelectFood}
        onCreateFood={onQuickCreateFood}
        onClose={() => setPickerSlot(null)}
      />
    </>
  );
}
