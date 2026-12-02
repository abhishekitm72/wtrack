import { useMemo, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import LunchDiningOutlinedIcon from '@mui/icons-material/LunchDiningOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import TuneIcon from '@mui/icons-material/Tune';
import {
  Alert,
  Button,
  CircularProgress,
  LinearProgress,
  Typography,
} from '@mui/material';
import {
  AppButton,
  AppCard,
  AppDialog,
  AppEmptyState,
  AppTextField,
  MacroProgress,
  ProgressRing,
} from '../../../../components/index.ts';
import { MAX_EXTRA_MEAL_TITLE_LENGTH } from '../../../../constants/nutrition.constants.ts';
import type { DailyMealSlot } from '../../../../database/index.ts';
import { useTodayMeals } from '../../hooks/useTodayMeals.ts';
import { computeDailyNutritionSummary } from '../../services/nutrition.service.ts';
import { FoodPickerDialog } from '../FoodPickerDialog/FoodPickerDialog.tsx';
import { MealSlotCard } from '../MealSlotCard/MealSlotCard.tsx';
import { NutritionGoalsDialog } from '../NutritionGoalsDialog/NutritionGoalsDialog.tsx';
import type { TodayMealsSectionProps } from './TodayMealsSection.ts';
import './TodayMealsSection.css';

export function TodayMealsSection({
  dateKey,
  database,
  onNavigateToMeals,
}: TodayMealsSectionProps) {
  const {
    snapshot,
    loading,
    error,
    addFoodToSlot,
    removeFoodFromSlot,
    setSlotCompleted,
    addExtraMeal,
    deleteExtraMeal,
    updateGoals,
    quickCreateFood,
  } = useTodayMeals(dateKey, database);

  const [goalsOpen, setGoalsOpen] = useState(false);
  const [savingGoals, setSavingGoals] = useState(false);

  const [pickerSlot, setPickerSlot] = useState<DailyMealSlot | null>(null);
  const [addingFood, setAddingFood] = useState(false);

  const [extraMealOpen, setExtraMealOpen] = useState(false);
  const [extraMealTitle, setExtraMealTitle] = useState('');
  const [extraMealError, setExtraMealError] = useState<string | null>(null);
  const [creatingExtra, setCreatingExtra] = useState(false);

  const visibleSlots = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.slots.filter((slot) => slot.items.length > 0 || slot.isExtra);
  }, [snapshot]);

  const summary = useMemo(() => {
    if (!snapshot) return null;
    return computeDailyNutritionSummary(visibleSlots, snapshot.goals);
  }, [snapshot, visibleSlots]);

  if (loading || !snapshot || !summary) {
    return (
      <div className="wtrack-today-meals__loading" role="status" aria-label="Loading today meals">
        <CircularProgress />
      </div>
    );
  }

  const formattedGoalCalories = new Intl.NumberFormat().format(snapshot.goals.calories);
  const formattedLeftCalories = new Intl.NumberFormat().format(summary.remainingCalories);
  const formattedLoggedCalories = new Intl.NumberFormat().format(summary.totals.calories);

  const openExtraMealDialog = () => {
    setExtraMealTitle('');
    setExtraMealError(null);
    setExtraMealOpen(true);
  };

  const handleSelectFood = async (foodId: string, servings: number) => {
    if (!pickerSlot) return;
    setAddingFood(true);
    try {
      await addFoodToSlot(pickerSlot.id, foodId, servings);
      setPickerSlot(null);
    } finally {
      setAddingFood(false);
    }
  };

  const handleCreateExtraMeal = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = extraMealTitle.trim();
    if (!trimmed) {
      setExtraMealError('Meal name is required.');
      return;
    }
    setCreatingExtra(true);
    setExtraMealError(null);
    try {
      await addExtraMeal(trimmed);
      setExtraMealTitle('');
      setExtraMealOpen(false);
    } catch (err) {
      setExtraMealError(err instanceof Error ? err.message : 'Unable to add extra meal.');
    } finally {
      setCreatingExtra(false);
    }
  };

  const emptyDescription = snapshot.activeMealPlan
    ? `Your attached plan (${snapshot.activeMealPlan.name}) has no foods yet. Add foods to its slots in Meals, or log an extra meal for today.`
    : 'Plan your meals in Meals and attach a meal plan to today’s split day, or add an extra meal for today.';

  return (
    <div className="wtrack-today-meals">
      {error ? <Alert severity="error">{error}</Alert> : null}

      {visibleSlots.length === 0 ? (
        <AppEmptyState
          icon={<RestaurantIcon />}
          title="No meals planned for today"
          description={emptyDescription}
          primaryAction={
            onNavigateToMeals
              ? {
                  label: 'Go to Meals',
                  onClick: onNavigateToMeals,
                  startIcon: <RestaurantIcon />,
                }
              : {
                  label: 'Add Extra Meal',
                  onClick: openExtraMealDialog,
                  startIcon: <AddIcon />,
                }
          }
          secondaryAction={
            onNavigateToMeals
              ? {
                  label: 'Add Extra Meal',
                  onClick: openExtraMealDialog,
                  startIcon: <AddIcon />,
                }
              : undefined
          }
        />
      ) : (
        <div className="wtrack-today-meals__workspace">
          <div className="wtrack-today-meals__hero-col">
            <AppCard className="wtrack-today-meals__hero-card">
              <div className="wtrack-today-meals__hero">
                <div className="wtrack-today-meals__hero-top">
                  <span className="wtrack-today-meals__plan-badge">
                    <LunchDiningOutlinedIcon fontSize="small" />
                    <span>{snapshot.activeMealPlan ? snapshot.activeMealPlan.name : 'Extra Meals'}</span>
                  </span>

                  <Button
                    size="small"
                    startIcon={<TuneIcon fontSize="small" />}
                    onClick={() => setGoalsOpen(true)}
                    className="wtrack-today-meals__pill-btn"
                  >
                    Goals
                  </Button>
                </div>

                <div className="wtrack-today-meals__calorie-row">
                  <div>
                    <div className="wtrack-today-meals__calorie-main">
                      <Typography
                        variant="h1"
                        component="span"
                        className="wtrack-today-meals__calorie-number"
                      >
                        {formattedLoggedCalories}
                      </Typography>
                      <Typography variant="body1" className="wtrack-today-meals__calorie-unit">
                        kcal
                      </Typography>
                    </div>
                    <Typography variant="body2" className="wtrack-today-meals__calorie-sub">
                      of {formattedGoalCalories} goal ·{' '}
                      <span className="wtrack-today-meals__calorie-left">
                        {formattedLeftCalories} left
                      </span>
                    </Typography>
                  </div>

                  <ProgressRing
                    value={summary.caloriePercent}
                    ariaLabel="Daily calorie goal progress"
                  />
                </div>

                <LinearProgress
                  variant="determinate"
                  value={summary.caloriePercent}
                  className="wtrack-today-meals__progress-bar"
                  aria-label="Calorie progress"
                />

                <MacroProgress
                  proteinGrams={summary.totals.proteinGrams}
                  proteinGoal={snapshot.goals.proteinGrams}
                  carbsGrams={summary.totals.carbsGrams}
                  carbsGoal={snapshot.goals.carbsGrams}
                  fatGrams={summary.totals.fatGrams}
                  fatGoal={snapshot.goals.fatGrams}
                />
              </div>
            </AppCard>

            <Button
              startIcon={<AddIcon />}
              onClick={openExtraMealDialog}
              className="wtrack-today-meals__extra-btn"
            >
              Add Extra Meal
            </Button>
          </div>

          <div className="wtrack-today-meals__slots-col">
            <div className="wtrack-today-meals__section-bar">
              <span className="wtrack-today-meals__section-eyebrow">MEALS</span>
              <span className="wtrack-today-meals__section-progress">
                {summary.completedSlots} of {summary.totalSlots} done
              </span>
            </div>

            <div className="wtrack-today-meals__slots" aria-label="Today meal slots">
              {visibleSlots.map((slot) => (
                <MealSlotCard
                  key={slot.id}
                  slot={slot}
                  onToggleComplete={setSlotCompleted}
                  onRequestAddFood={(target) => setPickerSlot(target)}
                  onRemoveItem={removeFoodFromSlot}
                  onDeleteExtraSlot={slot.isExtra ? deleteExtraMeal : undefined}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      <NutritionGoalsDialog
        open={goalsOpen}
        goals={snapshot.goals}
        saving={savingGoals}
        onSave={async (input) => {
          setSavingGoals(true);
          try {
            await updateGoals(input);
          } finally {
            setSavingGoals(false);
          }
        }}
        onClose={() => setGoalsOpen(false)}
      />

      <FoodPickerDialog
        open={Boolean(pickerSlot)}
        title={pickerSlot ? `Add Food to ${pickerSlot.title}` : 'Add Food'}
        foods={snapshot.allFoods}
        submitting={addingFood}
        onSelectFood={handleSelectFood}
        onCreateFood={quickCreateFood}
        onClose={() => setPickerSlot(null)}
      />

      <AppDialog
        open={extraMealOpen}
        title="Add Extra Meal"
        maxWidth="xs"
        fullScreenOnMobile={false}
        disableClose={creatingExtra}
        onClose={() => setExtraMealOpen(false)}
        actions={
          <>
            <AppButton
              label="Cancel"
              variant="outlined"
              color="inherit"
              disabled={creatingExtra}
              onClick={() => setExtraMealOpen(false)}
            />
            <AppButton
              label="Add Meal"
              loading={creatingExtra}
              onClick={() => void handleCreateExtraMeal()}
            />
          </>
        }
      >
        <form onSubmit={(event) => void handleCreateExtraMeal(event)} noValidate>
          <AppTextField
            id="extra-meal-title"
            label="Meal Name"
            value={extraMealTitle}
            onChange={(next) => {
              setExtraMealTitle(next);
              if (extraMealError) setExtraMealError(null);
            }}
            placeholder="e.g., Post-Workout Shake"
            required
            autoFocus
            maxLength={MAX_EXTRA_MEAL_TITLE_LENGTH}
            error={extraMealError}
            disabled={creatingExtra}
          />
        </form>
      </AppDialog>
    </div>
  );
}
