import { useMemo, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import LunchDiningOutlinedIcon from '@mui/icons-material/LunchDiningOutlined';
import TuneIcon from '@mui/icons-material/Tune';
import {
  Alert,
  Button,
  CircularProgress,
  LinearProgress,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import {
  AppButton,
  AppCard,
  AppDialog,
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

export function TodayMealsSection({ dateKey, database }: TodayMealsSectionProps) {
  const {
    snapshot,
    loading,
    error,
    selectMealPlan,
    addFoodToSlot,
    removeFoodFromSlot,
    setSlotCompleted,
    addExtraMeal,
    deleteExtraMeal,
    updateGoals,
    quickCreateFood,
  } = useTodayMeals(dateKey, database);

  const [planMenuAnchor, setPlanMenuAnchor] = useState<HTMLElement | null>(null);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [savingGoals, setSavingGoals] = useState(false);

  const [pickerSlot, setPickerSlot] = useState<DailyMealSlot | null>(null);
  const [addingFood, setAddingFood] = useState(false);

  const [extraMealOpen, setExtraMealOpen] = useState(false);
  const [extraMealTitle, setExtraMealTitle] = useState('');
  const [extraMealError, setExtraMealError] = useState<string | null>(null);
  const [creatingExtra, setCreatingExtra] = useState(false);

  const summary = useMemo(() => {
    if (!snapshot) return null;
    return computeDailyNutritionSummary(snapshot.slots, snapshot.goals);
  }, [snapshot]);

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

  return (
    <div className="wtrack-today-meals">
      {error ? <Alert severity="error">{error}</Alert> : null}

      <div className="wtrack-today-meals__workspace">
        <div className="wtrack-today-meals__hero-col">
          <AppCard className="wtrack-today-meals__hero-card">
            <div className="wtrack-today-meals__hero">
              <div className="wtrack-today-meals__hero-top">
                <Button
                  size="small"
                  startIcon={<LunchDiningOutlinedIcon fontSize="small" />}
                  endIcon={<KeyboardArrowDownIcon fontSize="small" />}
                  onClick={(event) => setPlanMenuAnchor(event.currentTarget)}
                  className="wtrack-today-meals__pill-btn"
                  aria-label="Select today meal plan"
                >
                  {snapshot.activeMealPlan ? snapshot.activeMealPlan.name : 'No Meal Plan'}
                </Button>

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
            onClick={() => {
              setExtraMealTitle('');
              setExtraMealError(null);
              setExtraMealOpen(true);
            }}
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
            {snapshot.slots.map((slot) => (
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

      <Menu
        anchorEl={planMenuAnchor}
        open={Boolean(planMenuAnchor)}
        onClose={() => setPlanMenuAnchor(null)}
      >
        <MenuItem
          selected={snapshot.activeMealPlan === null}
          onClick={() => {
            setPlanMenuAnchor(null);
            void selectMealPlan(null);
          }}
        >
          No Meal Plan
        </MenuItem>
        {snapshot.allMealPlans.map((plan) => (
          <MenuItem
            key={plan.id}
            selected={snapshot.activeMealPlan?.id === plan.id}
            onClick={() => {
              setPlanMenuAnchor(null);
              void selectMealPlan(plan.id);
            }}
          >
            {plan.name}
          </MenuItem>
        ))}
      </Menu>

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
