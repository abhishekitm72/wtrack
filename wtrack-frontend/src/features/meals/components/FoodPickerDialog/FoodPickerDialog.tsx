import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { List, ListItemButton, Tooltip } from '@mui/material';
import {
  AppButton,
  AppDialog,
  AppEmptyState,
  AppNumberInput,
  AppSearch,
} from '../../../../components/index.ts';
import {
  MAX_SERVINGS,
  MIN_SERVINGS,
  SERVINGS_STEP,
} from '../../../../constants/nutrition.constants.ts';
import {
  filterFoods,
  scaleFoodMacros,
  type FoodFormValues,
} from '../../services/nutrition.service.ts';
import type { FoodItem } from '../../../../database/index.ts';
import { FoodFormDialog } from '../FoodFormDialog/FoodFormDialog.tsx';
import { RECENT_SERVINGS_HELPER, type FoodPickerDialogProps } from './FoodPickerDialog.ts';
import './FoodPickerDialog.css';

export function FoodPickerDialog({
  open,
  title = 'Add Food',
  foods,
  recentFoods = [],
  submitting = false,
  onSelectFood,
  onCreateFood,
  onClose,
}: FoodPickerDialogProps) {
  const [query, setQuery] = useState('');
  const [servings, setServings] = useState(1);
  // Until the Servings field is changed, a recent food adds its usual amount
  const [servingsTouched, setServingsTouched] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setServings(1);
      setServingsTouched(false);
    }
  }, [open]);

  const filtered = useMemo(() => filterFoods(foods, query), [foods, query]);
  const recentShown = useMemo(() => {
    const matching = new Set(filtered.map((food) => food.id));
    return recentFoods.filter((recent) => matching.has(recent.food.id));
  }, [recentFoods, filtered]);
  const otherFoods = useMemo(() => {
    const recentIds = new Set(recentShown.map((recent) => recent.food.id));
    return filtered.filter((food) => !recentIds.has(food.id));
  }, [filtered, recentShown]);

  const renderFoodRow = (food: FoodItem, amount: number) => {
    const scaled = scaleFoodMacros(food, amount);
    return (
      <ListItemButton
        key={food.id}
        disabled={submitting}
        onClick={() => void onSelectFood(food.id, amount)}
        className="wtrack-food-picker__item"
      >
        <div className="wtrack-food-picker__item-top">
          <span className="wtrack-food-picker__item-name">{food.name}</span>
          <span className="wtrack-food-picker__serving-label">
            {amount} × {food.servingSize}
          </span>
        </div>
        <span className="wtrack-food-picker__item-sub">
          {scaled.calories} kcal · P {scaled.proteinGrams}g · C {scaled.carbsGrams}g ·
          F {scaled.fatGrams}g
        </span>
      </ListItemButton>
    );
  };

  const handleCreateSubmit = async (values: FoodFormValues) => {
    if (!onCreateFood) return;
    setCreating(true);
    setCreateError(null);
    try {
      await onCreateFood(values);
      setCreateOpen(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create food.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <AppDialog
        open={open}
        title={title}
        maxWidth="sm"
        disableClose={submitting}
        onClose={onClose}
        actions={
          <AppButton
            label="Close"
            variant="outlined"
            color="inherit"
            disabled={submitting}
            onClick={onClose}
          />
        }
      >
        <div className="wtrack-food-picker">
          <div className="wtrack-food-picker__toolbar">
            <div className="wtrack-food-picker__search-wrap">
              <AppSearch
                value={query}
                onChange={setQuery}
                placeholder="Search foods..."
                ariaLabel="Search food library"
              />
            </div>
            {onCreateFood ? (
              <Tooltip title="New Food">
                <button
                  type="button"
                  className="wtrack-food-picker__add-circle"
                  aria-label="New Food"
                  onClick={() => {
                    setCreateError(null);
                    setCreateOpen(true);
                  }}
                >
                  <AddIcon />
                </button>
              </Tooltip>
            ) : null}
          </div>

          <AppNumberInput
            label="Servings"
            ariaLabel="Servings to add"
            value={servings}
            onChange={(next) => {
              setServings(next);
              setServingsTouched(true);
            }}
            min={MIN_SERVINGS}
            max={MAX_SERVINGS}
            step={SERVINGS_STEP}
            allowDecimal
            size="small"
            helperText={recentFoods.length > 0 ? RECENT_SERVINGS_HELPER : undefined}
          />

          {foods.length === 0 ? (
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="No foods yet"
              description="Add foods with calories and macros to reuse in your meals."
              primaryAction={
                onCreateFood
                  ? {
                      label: 'Create Food',
                      onClick: () => setCreateOpen(true),
                      startIcon: <AddIcon />,
                    }
                  : undefined
              }
            />
          ) : filtered.length === 0 ? (
            <AppEmptyState
              title="No matching foods"
              description="Try another search."
              primaryAction={{
                label: 'Clear Search',
                onClick: () => setQuery(''),
              }}
            />
          ) : (
            <>
              {recentShown.length > 0 ? (
                <div className="wtrack-food-picker__section">
                  <span className="wtrack-food-picker__section-label">Recent</span>
                  <List className="wtrack-food-picker__list" aria-label="Recent foods">
                    {recentShown.map((recent) =>
                      renderFoodRow(recent.food, servingsTouched ? servings : recent.usualServings),
                    )}
                  </List>
                </div>
              ) : null}
              {otherFoods.length > 0 ? (
                <div className="wtrack-food-picker__section">
                  {recentShown.length > 0 ? (
                    <span className="wtrack-food-picker__section-label">All Foods</span>
                  ) : null}
                  <List
                    className="wtrack-food-picker__list"
                    aria-label={recentShown.length > 0 ? 'All foods' : 'Available foods'}
                  >
                    {otherFoods.map((food) => renderFoodRow(food, servings))}
                  </List>
                </div>
              ) : null}
            </>
          )}
        </div>
      </AppDialog>

      {onCreateFood ? (
        <FoodFormDialog
          open={createOpen}
          submitting={creating}
          submitError={createError}
          onSubmit={handleCreateSubmit}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}
    </>
  );
}
