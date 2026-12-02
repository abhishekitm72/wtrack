import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ClearIcon from '@mui/icons-material/Clear';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Alert, IconButton, TextField, Tooltip, Typography } from '@mui/material';
import { AppButton, AppTextField, MacroSummary } from '../../../../components/index.ts';
import { MAX_MEAL_SLOT_TITLE_LENGTH } from '../../../../constants/nutrition.constants.ts';
import { scalePlanItemMacros, sumPlanSlotMacros } from '../../services/nutrition.service.ts';
import { FoodPickerDialog } from '../FoodPickerDialog/FoodPickerDialog.tsx';
import type { PlanMealEditorProps } from './PlanMealEditor.ts';
import './PlanMealEditor.css';

export function PlanMealEditor({
  slot,
  foods,
  onSaveSlot,
  onAddFood,
  onRemoveFood,
  onQuickCreateFood,
  onOpenFoodLibrary,
  onClose,
}: PlanMealEditorProps) {
  const [titleInput, setTitleInput] = useState(slot.title);
  const [timeInput, setTimeInput] = useState(slot.time);
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [addingFood, setAddingFood] = useState(false);

  useEffect(() => {
    setTitleInput(slot.title);
    setTimeInput(slot.time);
    setMetaError(null);
  }, [slot.id, slot.title, slot.time]);

  const handleSaveTitleAndTime = async (nextTitle: string, nextTime: string) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) {
      setMetaError('Meal name is required.');
      return;
    }
    if (trimmed === slot.title && nextTime === slot.time) {
      return;
    }
    setSavingMeta(true);
    setMetaError(null);
    try {
      await onSaveSlot(slot.id, { title: trimmed, time: nextTime });
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Unable to update meal.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSelectFood = async (foodId: string, servings: number) => {
    setAddingFood(true);
    try {
      await onAddFood(slot.id, foodId, servings);
      setPickerOpen(false);
    } finally {
      setAddingFood(false);
    }
  };

  const totals = sumPlanSlotMacros(slot);

  return (
    <div className="wtrack-plan-meal-editor">
      {metaError ? <Alert severity="error">{metaError}</Alert> : null}

      <div className="wtrack-plan-meal-editor__fields">
        <AppTextField
          id="edit-meal-slot-title"
          label="Meal Name"
          value={titleInput}
          onChange={(next) => {
            setTitleInput(next);
            if (metaError) setMetaError(null);
          }}
          placeholder="e.g., Breakfast, Post-Workout"
          required
          maxLength={MAX_MEAL_SLOT_TITLE_LENGTH}
          disabled={savingMeta}
        />

        <div className="wtrack-plan-meal-editor__time-wrap">
          <TextField
            id="edit-meal-slot-time"
            label="Meal Time"
            type="time"
            value={timeInput}
            onChange={(event) => {
              const nextTime = event.target.value;
              setTimeInput(nextTime);
              void handleSaveTitleAndTime(titleInput, nextTime);
            }}
            fullWidth
            disabled={savingMeta}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {timeInput ? (
            <Tooltip title="Clear meal time">
              <IconButton
                size="small"
                aria-label="Clear meal time"
                disabled={savingMeta}
                onClick={() => {
                  setTimeInput('');
                  void handleSaveTitleAndTime(titleInput, '');
                }}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {titleInput.trim() !== slot.title ? (
        <div>
          <AppButton
            label="Save Name"
            size="small"
            loading={savingMeta}
            onClick={() => void handleSaveTitleAndTime(titleInput, timeInput)}
          />
        </div>
      ) : null}

      <div className="wtrack-plan-meal-editor__foods-header">
        <span className="wtrack-plan-meal-editor__section-label">
          Foods ({slot.items.length})
        </span>
        <AppButton
          label="Add Food"
          ariaLabel={`Add food to ${slot.title}`}
          size="small"
          startIcon={<AddIcon fontSize="small" />}
          onClick={() => setPickerOpen(true)}
        />
      </div>

      {slot.items.length === 0 ? (
        <Typography variant="body2" className="wtrack-plan-meal-editor__empty">
          No foods added yet. Tap Add Food to select from your Food Library.
        </Typography>
      ) : (
        <>
          <div className="wtrack-plan-meal-editor__food-list" aria-label="Assigned meal foods">
            {slot.items.map((item) => {
              const scaled = scalePlanItemMacros(item);
              return (
                <div key={item.id} className="wtrack-plan-meal-editor__food-item">
                  <div className="wtrack-plan-meal-editor__food-info">
                    <Typography variant="body2" fontWeight={600}>
                      {item.foodName}
                    </Typography>
                    <Typography variant="caption" className="wtrack-plan-meal-editor__food-sub">
                      {item.servings} × {item.servingSize} · {scaled.calories} kcal · P{' '}
                      {scaled.proteinGrams}g · C {scaled.carbsGrams}g · F {scaled.fatGrams}g
                    </Typography>
                  </div>

                  <Tooltip title={`Remove ${item.foodName}`}>
                    <IconButton
                      aria-label={`Remove ${item.foodName} from ${slot.title}`}
                      size="small"
                      color="error"
                      onClick={() => void onRemoveFood(slot.id, item.id)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              );
            })}
          </div>

          <MacroSummary
            calories={totals.calories}
            proteinGrams={totals.proteinGrams}
            carbsGrams={totals.carbsGrams}
            fatGrams={totals.fatGrams}
          />
        </>
      )}

      <FoodPickerDialog
        open={pickerOpen}
        title={`Add Food to ${slot.title}`}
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
