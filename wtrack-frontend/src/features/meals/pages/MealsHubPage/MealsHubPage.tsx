import { useEffect, useMemo, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import {
  Button,
  CircularProgress,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  AppButton,
  AppCard,
  AppDialog,
  AppEmptyState,
  AppTextField,
  AppToast,
  ConfirmDialog,
  type AppToastState,
} from '../../../../components/index.ts';
import { MAX_MEAL_TITLE_LENGTH } from '../../../../constants/nutrition.constants.ts';
import type { MealTemplate } from '../../../../database/index.ts';
import { moveItem } from '../../../split/services/split.service.ts';
import { MealEditor } from '../../components/MealEditor/MealEditor.tsx';
import { MealRow } from '../../components/MealRow/MealRow.tsx';
import { useMeals } from '../../hooks/useMeals.ts';
import { computeMealsSummary, formatMealTime } from '../../services/nutrition.service.ts';
import { FoodLibraryPage } from '../FoodLibraryPage/FoodLibraryPage.tsx';
import type { MealsHubPageProps, MealsSubView } from './MealsHubPage.ts';
import './MealsHubPage.css';

export function MealsHubPage({ database, initialView = 'meals' }: MealsHubPageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const [subView, setSubView] = useState<MealsSubView>(initialView);
  const {
    meals,
    foods,
    loading,
    error,
    refresh,
    addMeal,
    saveMeal,
    moveMeals,
    removeMeal,
    addFood,
    removeFood,
    quickCreateFood,
  } = useMeals(database);

  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newMealTitle, setNewMealTitle] = useState('');
  const [newMealTime, setNewMealTime] = useState('');
  const [newMealError, setNewMealError] = useState<string | null>(null);
  const [creatingMeal, setCreatingMeal] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MealTemplate | null>(null);
  const [deletingMeal, setDeletingMeal] = useState(false);

  const [toast, setToast] = useState<AppToastState | null>(null);

  const showToast = (severity: AppToastState['severity'], message: string) => {
    setToast({ id: Date.now() + Math.random(), severity, message });
  };

  useEffect(() => {
    if (subView === 'meals') {
      void refresh();
    }
  }, [subView, refresh]);

  useEffect(() => {
    if (error) {
      showToast('error', error);
    }
  }, [error]);

  useEffect(() => {
    if (meals.length === 0) {
      setSelectedMealId(null);
      setMobileEditorOpen(false);
      return;
    }
    const stillExists = meals.some((meal) => meal.id === selectedMealId);
    if (!stillExists) {
      setSelectedMealId(meals[0].id);
    }
  }, [meals, selectedMealId]);

  const selectedMeal = useMemo(
    () => meals.find((meal) => meal.id === selectedMealId) ?? null,
    [meals, selectedMealId],
  );

  const summary = useMemo(() => computeMealsSummary(meals), [meals]);

  const handleOpenAddMeal = () => {
    setNewMealTitle('');
    setNewMealTime('');
    setNewMealError(null);
    setAddDialogOpen(true);
  };

  const handleCreateMeal = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = newMealTitle.trim();
    if (!trimmed) {
      setNewMealError('Meal name is required.');
      return;
    }
    setCreatingMeal(true);
    setNewMealError(null);
    try {
      const created = await addMeal({ title: trimmed, time: newMealTime });
      setAddDialogOpen(false);
      setSelectedMealId(created.id);
      showToast('success', `${created.title} added.`);
      if (!isDesktop) {
        setMobileEditorOpen(true);
      }
    } catch (err) {
      setNewMealError(err instanceof Error ? err.message : 'Unable to add meal.');
    } finally {
      setCreatingMeal(false);
    }
  };

  const handleSelectMeal = (mealId: string) => {
    setSelectedMealId(mealId);
    if (!isDesktop) {
      setMobileEditorOpen(true);
    }
  };

  const handleMoveMeal = async (fromIndex: number, toIndex: number) => {
    try {
      const ids = meals.map((meal) => meal.id);
      const reordered = moveItem(ids, fromIndex, toIndex);
      await moveMeals(reordered);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to reorder meals.');
    }
  };

  const handleSaveMeal = async (
    mealId: string,
    patch: Parameters<typeof saveMeal>[1],
  ) => {
    await saveMeal(mealId, patch);
    showToast('success', 'Meal saved.');
  };

  const handleConfirmDeleteMeal = async () => {
    if (!deleteTarget) return;
    setDeletingMeal(true);
    try {
      const deletedTitle = deleteTarget.title;
      await removeMeal(deleteTarget.id);
      setDeleteTarget(null);
      setMobileEditorOpen(false);
      showToast('success', `${deletedTitle} deleted.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete meal.');
    } finally {
      setDeletingMeal(false);
    }
  };

  const editorProps = selectedMeal
    ? {
        meal: selectedMeal,
        foods,
        onSaveMeal: handleSaveMeal,
        onDeleteMeal: (meal: MealTemplate) => setDeleteTarget(meal),
        onAddFood: async (mealId: string, foodId: string, servings: number) => {
          await addFood(mealId, foodId, servings);
        },
        onRemoveFood: async (mealId: string, itemId: string) => {
          await removeFood(mealId, itemId);
        },
        onQuickCreateFood: quickCreateFood,
        onOpenFoodLibrary: () => setSubView('library'),
      }
    : null;

  return (
    <div className="wtrack-meals-hub">
      {subView === 'library' ? (
        <FoodLibraryPage database={database} onBack={() => setSubView('meals')} />
      ) : (
        <section
          className="wtrack-meals-hub__content page-container page-container--wide"
          aria-label="Meals"
        >
          <header className="wtrack-meals-hub__header">
            <div className="wtrack-meals-hub__title-row">
              <Typography variant="h2" component="h1">
                Meals
              </Typography>

              <Button
                variant="text"
                size="small"
                startIcon={<MenuBookOutlinedIcon fontSize="small" />}
                onClick={() => setSubView('library')}
                className="wtrack-meals-hub__library-btn"
              >
                Library
              </Button>
            </div>

            {meals.length > 0 ? (
              <Typography variant="body2" className="wtrack-meals-hub__subtitle">
                {meals.length} {meals.length === 1 ? 'meal' : 'meals'} · {summary.calories} kcal ·
                P {summary.proteinGrams}g · C {summary.carbsGrams}g · F {summary.fatGrams}g
              </Typography>
            ) : null}
          </header>

          {loading ? (
            <div className="wtrack-meals-hub__loading" role="status" aria-label="Loading meals">
              <CircularProgress />
            </div>
          ) : meals.length === 0 ? (
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="No meals yet"
              description="Add your daily meals with a name and time."
              primaryAction={{
                label: 'Add Meal',
                onClick: handleOpenAddMeal,
                startIcon: <AddIcon />,
              }}
            />
          ) : (
            <div className="wtrack-meals-hub__layout">
              <div className="wtrack-meals-hub__list" aria-label="Daily meals">
                {meals.map((meal, index) => (
                  <MealRow
                    key={meal.id}
                    meal={meal}
                    index={index}
                    totalMeals={meals.length}
                    selected={selectedMeal?.id === meal.id}
                    onSelect={handleSelectMeal}
                    onMoveUp={(idx) => void handleMoveMeal(idx, idx - 1)}
                    onMoveDown={(idx) => void handleMoveMeal(idx, idx + 1)}
                  />
                ))}
              </div>

              {isDesktop && editorProps ? (
                <div className="wtrack-meals-hub__editor-pane">
                  <AppCard>
                    <MealEditor {...editorProps} />
                  </AppCard>
                </div>
              ) : null}
            </div>
          )}

          {!loading ? (
            <Tooltip title="Add Meal">
              <button
                type="button"
                className="wtrack-meals-hub__fab"
                aria-label="Add Meal"
                onClick={handleOpenAddMeal}
              >
                <AddIcon />
              </button>
            </Tooltip>
          ) : null}

          {!isDesktop && editorProps && selectedMeal ? (
            <AppDialog
              open={mobileEditorOpen}
              title={
                selectedMeal.time
                  ? `${selectedMeal.title} · ${formatMealTime(selectedMeal.time)}`
                  : selectedMeal.title
              }
              maxWidth="sm"
              onClose={() => setMobileEditorOpen(false)}
            >
              <MealEditor {...editorProps} onClose={() => setMobileEditorOpen(false)} />
            </AppDialog>
          ) : null}

          <AppDialog
            open={addDialogOpen}
            title="Add Meal"
            maxWidth="xs"
            fullScreenOnMobile={false}
            disableClose={creatingMeal}
            onClose={() => setAddDialogOpen(false)}
            actions={
              <>
                <AppButton
                  label="Cancel"
                  variant="outlined"
                  color="inherit"
                  disabled={creatingMeal}
                  onClick={() => setAddDialogOpen(false)}
                />
                <AppButton
                  label="Add Meal"
                  loading={creatingMeal}
                  onClick={() => void handleCreateMeal()}
                />
              </>
            }
          >
            <form
              className="wtrack-meals-hub__dialog-form"
              onSubmit={(event) => void handleCreateMeal(event)}
              noValidate
            >
              <AppTextField
                id="new-meal-title"
                label="Meal Name"
                value={newMealTitle}
                onChange={(next) => {
                  setNewMealTitle(next);
                  if (newMealError) setNewMealError(null);
                }}
                placeholder="e.g., Breakfast, Lunch, Dinner, Snacks"
                required
                autoFocus
                maxLength={MAX_MEAL_TITLE_LENGTH}
                error={newMealError}
                disabled={creatingMeal}
              />

              <TextField
                id="new-meal-time"
                label="Meal Time (optional)"
                type="time"
                value={newMealTime}
                onChange={(event) => setNewMealTime(event.target.value)}
                fullWidth
                disabled={creatingMeal}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </form>
          </AppDialog>

          <ConfirmDialog
            open={Boolean(deleteTarget)}
            title="Delete Meal"
            message={deleteTarget ? `Delete "${deleteTarget.title}"?` : ''}
            confirmLabel="Delete Meal"
            tone="danger"
            loading={deletingMeal}
            onConfirm={() => void handleConfirmDeleteMeal()}
            onCancel={() => setDeleteTarget(null)}
          />

          <AppToast
            open={Boolean(toast)}
            toastKey={toast?.id}
            severity={toast?.severity}
            message={toast?.message ?? null}
            onClose={() => setToast(null)}
          />
        </section>
      )}
    </div>
  );
}
