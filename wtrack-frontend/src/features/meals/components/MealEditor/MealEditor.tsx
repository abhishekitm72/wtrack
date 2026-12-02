import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ClearIcon from '@mui/icons-material/Clear';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Alert, Button, Divider, IconButton, TextField, Tooltip, Typography } from '@mui/material';
import { AppButton, AppNumberInput, AppTextField } from '../../../../components/index.ts';
import {
  MAX_MEAL_TITLE_LENGTH,
  MAX_SERVINGS,
  MIN_SERVINGS,
  SERVINGS_STEP,
} from '../../../../constants/nutrition.constants.ts';
import { scaleMealItemMacros, sumMealMacros } from '../../services/nutrition.service.ts';
import { FoodPickerDialog } from '../FoodPickerDialog/FoodPickerDialog.tsx';
import type { MealEditorProps } from './MealEditor.ts';
import './MealEditor.css';

export function MealEditor({
  meal,
  foods,
  onSaveMeal,
  onDeleteMeal,
  onAddFood,
  onUpdateFoodServings,
  onRemoveFood,
  onQuickCreateFood,
  onOpenFoodLibrary,
  onClose,
}: MealEditorProps) {
  const [titleInput, setTitleInput] = useState(meal.title);
  const [timeInput, setTimeInput] = useState(meal.time);
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [addingFood, setAddingFood] = useState(false);

  useEffect(() => {
    setTitleInput(meal.title);
    setTimeInput(meal.time);
    setMetaError(null);
  }, [meal.id, meal.title, meal.time]);

  const handleSaveMeta = async (nextTitle: string, nextTime: string) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) {
      setMetaError('Meal name is required.');
      return;
    }
    if (trimmed === meal.title && nextTime === meal.time) {
      return;
    }
    setSavingMeta(true);
    setMetaError(null);
    try {
      await onSaveMeal(meal.id, { title: trimmed, time: nextTime });
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Unable to update meal.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSelectFood = async (foodId: string, servings: number) => {
    setAddingFood(true);
    try {
      await onAddFood(meal.id, foodId, servings);
      setPickerOpen(false);
    } finally {
      setAddingFood(false);
    }
  };

  const handleServingsChange = async (itemId: string, nextServings: number) => {
    if (!Number.isFinite(nextServings) || nextServings < MIN_SERVINGS || nextServings > MAX_SERVINGS) {
      return;
    }
    try {
      await onUpdateFoodServings(meal.id, itemId, nextServings);
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Unable to update servings.');
    }
  };

  const totals = sumMealMacros(meal);

  return (
    <div className="wtrack-meal-editor">
      {metaError ? <Alert severity="error">{metaError}</Alert> : null}

      <div className="wtrack-meal-editor__fields">
        <AppTextField
          id="edit-meal-title"
          label="Meal Name"
          value={titleInput}
          onChange={(next) => {
            setTitleInput(next);
            if (metaError) setMetaError(null);
          }}
          placeholder="e.g., Breakfast, Lunch, Snacks"
          required
          maxLength={MAX_MEAL_TITLE_LENGTH}
          disabled={savingMeta}
        />

        <div className="wtrack-meal-editor__time-wrap">
          <TextField
            id="edit-meal-time"
            label="Time"
            type="time"
            value={timeInput}
            onChange={(event) => {
              const nextTime = event.target.value;
              setTimeInput(nextTime);
              void handleSaveMeta(titleInput, nextTime);
            }}
            fullWidth
            disabled={savingMeta}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {timeInput ? (
            <Tooltip title="Clear time">
              <IconButton
                size="small"
                aria-label="Clear meal time"
                disabled={savingMeta}
                onClick={() => {
                  setTimeInput('');
                  void handleSaveMeta(titleInput, '');
                }}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {titleInput.trim() !== meal.title ? (
        <div>
          <AppButton
            label="Save Name"
            size="small"
            loading={savingMeta}
            onClick={() => void handleSaveMeta(titleInput, timeInput)}
          />
        </div>
      ) : null}

      <Divider />

      <div className="wtrack-meal-editor__foods-header">
        <span className="wtrack-meal-editor__section-label">
          Foods ({meal.items.length})
        </span>
        <Button
          size="small"
          startIcon={<AddIcon fontSize="small" />}
          aria-label={`Add food to ${meal.title}`}
          onClick={() => setPickerOpen(true)}
        >
          Add Food
        </Button>
      </div>

      {meal.items.length === 0 ? (
        <Typography variant="body2" className="wtrack-meal-editor__empty">
          No foods added yet.
        </Typography>
      ) : (
        <>
          <div className="wtrack-meal-editor__food-list" aria-label="Assigned meal foods">
            {meal.items.map((item) => {
              const scaled = scaleMealItemMacros(item);
              return (
                <div key={item.id} className="wtrack-meal-editor__food-item">
                  <div className="wtrack-meal-editor__food-top">
                    <div className="wtrack-meal-editor__food-info">
                      <span className="wtrack-meal-editor__food-name">{item.foodName}</span>
                      <span className="wtrack-meal-editor__food-sub">
                        {scaled.calories} kcal · P {scaled.proteinGrams}g · C {scaled.carbsGrams}g
                        · F {scaled.fatGrams}g
                      </span>
                    </div>

                    <Tooltip title={`Remove ${item.foodName}`}>
                      <IconButton
                        aria-label={`Remove ${item.foodName} from ${meal.title}`}
                        size="small"
                        color="error"
                        onClick={() => void onRemoveFood(meal.id, item.id)}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </div>

                  <AppNumberInput
                    label="Servings"
                    ariaLabel={`${item.foodName} servings`}
                    value={item.servings}
                    onChange={(nextServings) => void handleServingsChange(item.id, nextServings)}
                    min={MIN_SERVINGS}
                    max={MAX_SERVINGS}
                    step={SERVINGS_STEP}
                    allowDecimal
                    unit={`× ${item.servingSize}`}
                    size="small"
                  />
                </div>
              );
            })}
          </div>

          <Typography variant="body2" className="wtrack-meal-editor__totals">
            Total: <strong>{totals.calories} kcal</strong> · P {totals.proteinGrams}g · C{' '}
            {totals.carbsGrams}g · F {totals.fatGrams}g
          </Typography>
        </>
      )}

      <Divider />

      <div className="wtrack-meal-editor__danger-row">
        <Button
          size="small"
          color="error"
          startIcon={<DeleteOutlineIcon fontSize="small" />}
          aria-label={`Delete ${meal.title}`}
          onClick={() => onDeleteMeal(meal)}
        >
          Delete Meal
        </Button>
      </div>

      <FoodPickerDialog
        open={pickerOpen}
        title={`Add Food to ${meal.title}`}
        foods={foods}
        submitting={addingFood}
        onSelectFood={handleSelectFood}
        onCreateFood={onQuickCreateFood}
        onOpenLibrary={
          onOpenFoodLibrary
            ? () => {
                setPickerOpen(false);
                onClose?.();
                onOpenFoodLibrary();
              }
            : undefined
        }
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
