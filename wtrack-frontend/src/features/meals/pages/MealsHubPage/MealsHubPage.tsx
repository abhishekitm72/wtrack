import { useEffect, useMemo, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import {
  Button,
  CircularProgress,
  IconButton,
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
  MacroSummary,
} from '../../../../components/index.ts';
import {
  MAX_MEAL_PLAN_NAME_LENGTH,
  MAX_MEAL_SLOT_TITLE_LENGTH,
} from '../../../../constants/nutrition.constants.ts';
import type { MealPlan, MealPlanSlot } from '../../../../database/index.ts';
import { moveItem } from '../../../split/services/split.service.ts';
import { PlanMealCard } from '../../components/PlanMealCard/PlanMealCard.tsx';
import { PlanMealEditor } from '../../components/PlanMealEditor/PlanMealEditor.tsx';
import { useMealPlans } from '../../hooks/useMealPlans.ts';
import { computeMealPlanSummary, formatMealTime } from '../../services/nutrition.service.ts';
import { FoodLibraryPage } from '../FoodLibraryPage/FoodLibraryPage.tsx';
import {
  formatAttachedSplitDaysLabel,
  type MealsHubPageProps,
  type MealsSubView,
} from './MealsHubPage.ts';
import './MealsHubPage.css';

export function MealsHubPage({ database, initialView = 'plans' }: MealsHubPageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const [subView, setSubView] = useState<MealsSubView>(initialView);
  const {
    mealPlans,
    foods,
    splitDays,
    loading,
    error,
    refresh,
    createPlan,
    renamePlan,
    deletePlan,
    addMealSlot,
    updateMealSlot,
    reorderMealSlots,
    deleteMealSlot,
    addFoodToSlot,
    removeFoodFromSlot,
    quickCreateFood,
  } = useMealPlans(database);

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  // Create Meal Plan dialog
  const [createPlanOpen, setCreatePlanOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [createPlanError, setCreatePlanError] = useState<string | null>(null);
  const [creatingPlan, setCreatingPlan] = useState(false);

  // Rename Meal Plan dialog
  const [renamePlanOpen, setRenamePlanOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);

  // Add Dynamic Meal dialog (name + time)
  const [addMealOpen, setAddMealOpen] = useState(false);
  const [newMealTitle, setNewMealTitle] = useState('');
  const [newMealTime, setNewMealTime] = useState('');
  const [addMealError, setAddMealError] = useState<string | null>(null);
  const [creatingMeal, setCreatingMeal] = useState(false);

  // Delete confirmations
  const [deletePlanTarget, setDeletePlanTarget] = useState<MealPlan | null>(null);
  const [deletingPlan, setDeletingPlan] = useState(false);
  const [deleteSlotTarget, setDeleteSlotTarget] = useState<MealPlanSlot | null>(null);
  const [deletingSlot, setDeletingSlot] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (mealPlans.length === 0) {
      setSelectedPlanId(null);
      return;
    }
    const stillExists = mealPlans.some((p) => p.id === selectedPlanId);
    if (!stillExists) {
      setSelectedPlanId(mealPlans[0].id);
    }
  }, [mealPlans, selectedPlanId]);

  const activePlan = useMemo(
    () => mealPlans.find((plan) => plan.id === selectedPlanId) ?? null,
    [mealPlans, selectedPlanId],
  );

  const activeSlots = useMemo(() => activePlan?.slots ?? [], [activePlan]);

  useEffect(() => {
    if (activeSlots.length === 0) {
      setSelectedSlotId(null);
      setMobileEditorOpen(false);
      return;
    }
    const stillExists = activeSlots.some((slot) => slot.id === selectedSlotId);
    if (!stillExists) {
      setSelectedSlotId(activeSlots[0].id);
    }
  }, [activeSlots, selectedSlotId]);

  const selectedSlot = useMemo(
    () => activeSlots.find((slot) => slot.id === selectedSlotId) ?? null,
    [activeSlots, selectedSlotId],
  );

  const activePlanSummary = useMemo(
    () => (activePlan ? computeMealPlanSummary(activePlan) : null),
    [activePlan],
  );

  const attachedSplitDays = useMemo(
    () => (activePlan ? splitDays.filter((day) => day.mealPlanId === activePlan.id) : []),
    [activePlan, splitDays],
  );

  const handleOpenCreatePlan = () => {
    setNewPlanName('');
    setCreatePlanError(null);
    setCreatePlanOpen(true);
  };

  const handleCreatePlanSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = newPlanName.trim();
    if (!trimmed) {
      setCreatePlanError('Meal plan name is required.');
      return;
    }
    setCreatingPlan(true);
    setCreatePlanError(null);
    try {
      const created = await createPlan(trimmed);
      setSelectedPlanId(created.id);
      setCreatePlanOpen(false);
    } catch (err) {
      setCreatePlanError(err instanceof Error ? err.message : 'Unable to create meal plan.');
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleOpenRenamePlan = () => {
    if (!activePlan) return;
    setRenameValue(activePlan.name);
    setRenameError(null);
    setRenamePlanOpen(true);
  };

  const handleRenamePlanSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!activePlan) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenameError('Meal plan name is required.');
      return;
    }
    setRenaming(true);
    setRenameError(null);
    try {
      await renamePlan(activePlan.id, trimmed);
      setRenamePlanOpen(false);
    } catch (err) {
      setRenameError(err instanceof Error ? err.message : 'Unable to rename meal plan.');
    } finally {
      setRenaming(false);
    }
  };

  const handleOpenAddMeal = () => {
    setNewMealTitle('');
    setNewMealTime('');
    setAddMealError(null);
    setAddMealOpen(true);
  };

  const handleAddMealSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!activePlan) return;
    const trimmed = newMealTitle.trim();
    if (!trimmed) {
      setAddMealError('Meal name is required.');
      return;
    }
    setCreatingMeal(true);
    setAddMealError(null);
    try {
      const created = await addMealSlot(activePlan.id, {
        title: trimmed,
        time: newMealTime,
      });
      setSelectedSlotId(created.id);
      setAddMealOpen(false);
      if (!isDesktop) {
        setMobileEditorOpen(true);
      }
    } catch (err) {
      setAddMealError(err instanceof Error ? err.message : 'Unable to add meal.');
    } finally {
      setCreatingMeal(false);
    }
  };

  const handleSelectSlot = (slotId: string) => {
    setSelectedSlotId(slotId);
    if (!isDesktop) {
      setMobileEditorOpen(true);
    }
  };

  const handleReorderSlot = async (fromIndex: number, toIndex: number) => {
    if (!activePlan) return;
    setActionError(null);
    const ids = activeSlots.map((slot) => slot.id);
    const reordered = moveItem(ids, fromIndex, toIndex);
    try {
      await reorderMealSlots(activePlan.id, reordered);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to reorder meals.');
    }
  };

  const handleConfirmDeletePlan = async () => {
    if (!deletePlanTarget) return;
    setDeletingPlan(true);
    try {
      await deletePlan(deletePlanTarget.id);
      setDeletePlanTarget(null);
    } finally {
      setDeletingPlan(false);
    }
  };

  const handleConfirmDeleteSlot = async () => {
    if (!activePlan || !deleteSlotTarget) return;
    setDeletingSlot(true);
    setActionError(null);
    try {
      await deleteMealSlot(activePlan.id, deleteSlotTarget.id);
      setDeleteSlotTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete meal.');
    } finally {
      setDeletingSlot(false);
    }
  };

  const handleReturnToPlans = () => {
    setSubView('plans');
    void refresh();
  };

  const displayedError = actionError ?? error;

  const editorNode =
    activePlan && selectedSlot ? (
      <PlanMealEditor
        slot={selectedSlot}
        foods={foods}
        onSaveSlot={async (slotId, patch) => {
          await updateMealSlot(activePlan.id, slotId, patch);
        }}
        onAddFood={async (slotId, foodId, servings) => {
          await addFoodToSlot(activePlan.id, slotId, foodId, servings);
        }}
        onRemoveFood={async (slotId, itemId) => {
          await removeFoodFromSlot(activePlan.id, slotId, itemId);
        }}
        onQuickCreateFood={quickCreateFood}
        onOpenFoodLibrary={() => setSubView('library')}
        onClose={!isDesktop ? () => setMobileEditorOpen(false) : undefined}
      />
    ) : null;

  return (
    <div className="wtrack-meals-hub">
      {subView === 'library' ? (
        <>
          <div className="page-container page-container--wide">
            <Button
              size="small"
              startIcon={<ArrowBackIcon fontSize="small" />}
              onClick={handleReturnToPlans}
              className="wtrack-meals-hub__back-btn"
            >
              Back to Meals
            </Button>
          </div>
          <FoodLibraryPage database={database} />
        </>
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

            <Typography variant="body2" className="wtrack-meals-hub__subtitle">
              {activePlan && activePlanSummary
                ? `${activeSlots.length} ${activeSlots.length === 1 ? 'meal' : 'meals'} · ${activePlanSummary.calories} kcal · P ${activePlanSummary.proteinGrams}g · C ${activePlanSummary.carbsGrams}g · F ${activePlanSummary.fatGrams}g`
                : 'Create a meal plan and build custom meals with times and foods.'}
            </Typography>
          </header>

          {loading ? (
            <div className="wtrack-meals-hub__loading" role="status" aria-label="Loading meal plans">
              <CircularProgress />
            </div>
          ) : mealPlans.length === 0 || !activePlan || !activePlanSummary ? (
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="No meal plans yet"
              description="Create a meal plan (like Training Day or Rest Day), add your own meals with custom names and times, and attach it to split days."
              primaryAction={{
                label: 'Create Meal Plan',
                onClick: handleOpenCreatePlan,
                startIcon: <AddIcon />,
              }}
            />
          ) : (
            <>
              <div
                className="wtrack-meals-hub__plan-bar"
                role="tablist"
                aria-label="Saved meal plans"
              >
                {mealPlans.map((plan) => {
                  const isActive = plan.id === activePlan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={[
                        'wtrack-meals-hub__plan-pill',
                        isActive ? 'wtrack-meals-hub__plan-pill--active' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setSelectedPlanId(plan.id)}
                    >
                      {plan.name}
                    </button>
                  );
                })}

                <button
                  type="button"
                  className="wtrack-meals-hub__plan-pill wtrack-meals-hub__plan-pill--new"
                  onClick={handleOpenCreatePlan}
                >
                  <AddIcon fontSize="small" />
                  <span>New Plan</span>
                </button>
              </div>

              <AppCard>
                <div className="wtrack-meals-hub__plan-summary">
                  <div className="wtrack-meals-hub__plan-summary-top">
                    <div className="wtrack-meals-hub__plan-meta">
                      <Typography variant="h3" component="h2">
                        {activePlan.name}
                      </Typography>
                      <Typography variant="caption" className="wtrack-meals-hub__plan-attachment">
                        {activePlanSummary.foodCount}{' '}
                        {activePlanSummary.foodCount === 1 ? 'food' : 'foods'} ·{' '}
                        {formatAttachedSplitDaysLabel(attachedSplitDays)}
                      </Typography>
                    </div>

                    <div className="wtrack-meals-hub__plan-actions">
                      <Tooltip title="Rename meal plan">
                        <IconButton
                          aria-label={`Rename ${activePlan.name}`}
                          size="small"
                          onClick={handleOpenRenamePlan}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete meal plan">
                        <IconButton
                          aria-label={`Delete ${activePlan.name}`}
                          size="small"
                          color="error"
                          onClick={() => setDeletePlanTarget(activePlan)}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </div>

                  <MacroSummary
                    calories={activePlanSummary.calories}
                    proteinGrams={activePlanSummary.proteinGrams}
                    carbsGrams={activePlanSummary.carbsGrams}
                    fatGrams={activePlanSummary.fatGrams}
                  />
                </div>
              </AppCard>

              {activeSlots.length === 0 ? (
                <AppEmptyState
                  icon={<RestaurantIcon />}
                  title="No meals added to this plan yet"
                  description="Add your own meals with custom names and meal times, then pick foods from your Food Library."
                  primaryAction={{
                    label: 'Add First Meal',
                    onClick: handleOpenAddMeal,
                    startIcon: <AddIcon />,
                  }}
                />
              ) : (
                <div className="wtrack-meals-hub__layout">
                  <div className="wtrack-meals-hub__meals-list" aria-label="Meal plan meals">
                    {activeSlots.map((slot, index) => (
                      <PlanMealCard
                        key={slot.id}
                        slot={slot}
                        index={index}
                        totalMeals={activeSlots.length}
                        selected={slot.id === selectedSlotId}
                        onSelect={handleSelectSlot}
                        onMoveUp={(idx) => void handleReorderSlot(idx, idx - 1)}
                        onMoveDown={(idx) => void handleReorderSlot(idx, idx + 1)}
                        onDelete={(target) => setDeleteSlotTarget(target)}
                      />
                    ))}
                  </div>

                  {isDesktop && editorNode ? (
                    <div className="wtrack-meals-hub__editor-panel">
                      <AppCard>{editorNode}</AppCard>
                    </div>
                  ) : null}
                </div>
              )}

              <Tooltip title="Add Meal">
                <button
                  type="button"
                  aria-label="Add Meal"
                  className="wtrack-meals-hub__fab"
                  onClick={handleOpenAddMeal}
                >
                  <AddIcon />
                </button>
              </Tooltip>
            </>
          )}

          {!isDesktop && selectedSlot && editorNode ? (
            <AppDialog
              open={mobileEditorOpen}
              title={selectedSlot.title}
              subtitle={formatMealTime(selectedSlot.time) || undefined}
              maxWidth="sm"
              onClose={() => setMobileEditorOpen(false)}
            >
              {editorNode}
            </AppDialog>
          ) : null}

          <AppDialog
            open={addMealOpen}
            title="Add Meal"
            maxWidth="xs"
            fullScreenOnMobile={false}
            disableClose={creatingMeal}
            onClose={() => setAddMealOpen(false)}
            actions={
              <>
                <AppButton
                  label="Cancel"
                  variant="outlined"
                  color="inherit"
                  disabled={creatingMeal}
                  onClick={() => setAddMealOpen(false)}
                />
                <AppButton
                  label="Create Meal"
                  loading={creatingMeal}
                  onClick={() => void handleAddMealSubmit()}
                />
              </>
            }
          >
            <form
              className="wtrack-meals-hub__dialog-form"
              onSubmit={(event) => void handleAddMealSubmit(event)}
              noValidate
            >
              <AppTextField
                id="new-meal-title"
                label="Meal Name"
                value={newMealTitle}
                onChange={(next) => {
                  setNewMealTitle(next);
                  if (addMealError) setAddMealError(null);
                }}
                placeholder="e.g., Breakfast, Pre-Workout, Dinner"
                required
                autoFocus
                maxLength={MAX_MEAL_SLOT_TITLE_LENGTH}
                error={addMealError}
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

          <AppDialog
            open={createPlanOpen}
            title="New Meal Plan"
            maxWidth="xs"
            fullScreenOnMobile={false}
            disableClose={creatingPlan}
            onClose={() => setCreatePlanOpen(false)}
            actions={
              <>
                <AppButton
                  label="Cancel"
                  variant="outlined"
                  color="inherit"
                  disabled={creatingPlan}
                  onClick={() => setCreatePlanOpen(false)}
                />
                <AppButton
                  label="Create Plan"
                  loading={creatingPlan}
                  onClick={() => void handleCreatePlanSubmit()}
                />
              </>
            }
          >
            <form onSubmit={(event) => void handleCreatePlanSubmit(event)} noValidate>
              <AppTextField
                id="new-meal-plan-name"
                label="Meal Plan Name"
                value={newPlanName}
                onChange={(next) => {
                  setNewPlanName(next);
                  if (createPlanError) setCreatePlanError(null);
                }}
                placeholder="e.g., Working day Meal"
                required
                autoFocus
                maxLength={MAX_MEAL_PLAN_NAME_LENGTH}
                error={createPlanError}
                disabled={creatingPlan}
              />
            </form>
          </AppDialog>

          <AppDialog
            open={renamePlanOpen}
            title="Rename Meal Plan"
            maxWidth="xs"
            fullScreenOnMobile={false}
            disableClose={renaming}
            onClose={() => setRenamePlanOpen(false)}
            actions={
              <>
                <AppButton
                  label="Cancel"
                  variant="outlined"
                  color="inherit"
                  disabled={renaming}
                  onClick={() => setRenamePlanOpen(false)}
                />
                <AppButton
                  label="Save Name"
                  loading={renaming}
                  onClick={() => void handleRenamePlanSubmit()}
                />
              </>
            }
          >
            <form onSubmit={(event) => void handleRenamePlanSubmit(event)} noValidate>
              <AppTextField
                id="rename-meal-plan-name"
                label="Meal Plan Name"
                value={renameValue}
                onChange={(next) => {
                  setRenameValue(next);
                  if (renameError) setRenameError(null);
                }}
                required
                autoFocus
                maxLength={MAX_MEAL_PLAN_NAME_LENGTH}
                error={renameError}
                disabled={renaming}
              />
            </form>
          </AppDialog>

          <ConfirmDialog
            open={Boolean(deletePlanTarget)}
            title="Delete Meal Plan"
            message={
              deletePlanTarget
                ? `Delete "${deletePlanTarget.name}"? Any split days linked to it will be unlinked.`
                : ''
            }
            confirmLabel="Delete"
            tone="danger"
            loading={deletingPlan}
            onConfirm={() => void handleConfirmDeletePlan()}
            onCancel={() => setDeletePlanTarget(null)}
          />

          <ConfirmDialog
            open={Boolean(deleteSlotTarget)}
            title="Delete Meal"
            message={
              deleteSlotTarget
                ? `Delete "${deleteSlotTarget.title}" from this meal plan?`
                : ''
            }
            confirmLabel="Delete Meal"
            tone="danger"
            loading={deletingSlot}
            onConfirm={() => void handleConfirmDeleteSlot()}
            onCancel={() => setDeleteSlotTarget(null)}
          />

          <AppToast
            open={Boolean(displayedError)}
            severity="error"
            message={displayedError}
            onClose={() => setActionError(null)}
          />
        </section>
      )}
    </div>
  );
}
