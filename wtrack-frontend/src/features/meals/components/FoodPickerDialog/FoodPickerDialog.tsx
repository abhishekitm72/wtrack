import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { List, ListItemButton, Typography } from '@mui/material';
import {
  AppButton,
  AppDialog,
  AppEmptyState,
  AppNumberInput,
  AppSearch,
  MacroSummary,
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
import { FoodFormDialog } from '../FoodFormDialog/FoodFormDialog.tsx';
import type { FoodPickerDialogProps } from './FoodPickerDialog.ts';
import './FoodPickerDialog.css';

export function FoodPickerDialog({
  open,
  title = 'Add Food',
  foods,
  submitting = false,
  onSelectFood,
  onCreateFood,
  onOpenLibrary,
  onClose,
}: FoodPickerDialogProps) {
  const [query, setQuery] = useState('');
  const [servings, setServings] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setServings(1);
    }
  }, [open]);

  const filtered = useMemo(() => filterFoods(foods, query), [foods, query]);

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
        subtitle="Choose servings and tap a food from your library to add it."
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
            <AppSearch
              value={query}
              onChange={setQuery}
              placeholder="Search foods..."
              ariaLabel="Search food library"
            />
            {onOpenLibrary ? (
              <AppButton
                label="Food Library"
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<MenuBookOutlinedIcon fontSize="small" />}
                onClick={onOpenLibrary}
              />
            ) : null}
            {onCreateFood ? (
              <AppButton
                label="New"
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => {
                  setCreateError(null);
                  setCreateOpen(true);
                }}
              />
            ) : null}
          </div>

          <div className="wtrack-food-picker__servings-bar">
            <Typography variant="body2" fontWeight={600}>
              Servings to add
            </Typography>
            <AppNumberInput
              label="Servings"
              ariaLabel="Servings to add"
              value={servings}
              onChange={setServings}
              min={MIN_SERVINGS}
              max={MAX_SERVINGS}
              step={SERVINGS_STEP}
              allowDecimal
              size="small"
            />
          </div>

          {foods.length === 0 ? (
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="Your food library is empty"
              description="Add foods with calories and macros so you can build meal plans or log meals."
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
              description="Try another search term or create a new food."
              primaryAction={{
                label: 'Clear Search',
                onClick: () => setQuery(''),
              }}
            />
          ) : (
            <List className="wtrack-food-picker__list" aria-label="Available foods">
              {filtered.map((food) => {
                const scaled = scaleFoodMacros(food, servings);
                return (
                  <ListItemButton
                    key={food.id}
                    disabled={submitting}
                    onClick={() => void onSelectFood(food.id, servings)}
                    className="wtrack-food-picker__item"
                  >
                    <div className="wtrack-food-picker__item-top">
                      <Typography variant="subtitle1" fontWeight={600}>
                        {food.name}
                      </Typography>
                      <Typography variant="caption" className="wtrack-food-picker__serving-label">
                        {servings} × {food.servingSize}
                      </Typography>
                    </div>
                    <MacroSummary
                      calories={scaled.calories}
                      proteinGrams={scaled.proteinGrams}
                      carbsGrams={scaled.carbsGrams}
                      fatGrams={scaled.fatGrams}
                    />
                  </ListItemButton>
                );
              })}
            </List>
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
