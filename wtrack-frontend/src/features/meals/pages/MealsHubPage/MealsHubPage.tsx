import { useEffect, useMemo, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import LocalCafeOutlinedIcon from '@mui/icons-material/LocalCafeOutlined';
import NightsStayOutlinedIcon from '@mui/icons-material/NightsStayOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import WbTwilightIcon from '@mui/icons-material/WbTwilight';
import { Alert, Button, CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import {
  AppButton,
  AppCard,
  AppDialog,
  AppEmptyState,
  AppPageHeader,
  AppTextField,
  ConfirmDialog,
  MacroSummary,
} from '../../../../components/index.ts';
import {
  MAX_MEAL_PLAN_NAME_LENGTH,
  STANDARD_MEAL_SLOTS,
} from '../../../../constants/nutrition.constants.ts';
import type { MealPlan, StandardMealSlotType } from '../../../../database/index.ts';
import { FoodPickerDialog } from '../../components/FoodPickerDialog/FoodPickerDialog.tsx';
import { formatAttachedSplitDaysLabel } from '../../components/MealPlanCard/MealPlanCard.ts';
import { useMealPlans } from '../../hooks/useMealPlans.ts';
import {
  computeMealPlanSummary,
  scalePlanItemMacros,
} from '../../services/nutrition.service.ts';
import { FoodLibraryPage } from '../FoodLibraryPage/FoodLibraryPage.tsx';
import type { MealsHubPageProps, MealsSubView } from './MealsHubPage.ts';
import './MealsHubPage.css';

function renderPlanSlotIcon(slotType: StandardMealSlotType) {
  switch (slotType) {
    case 'breakfast':
      return <WbTwilightIcon fontSize="small" />;
    case 'lunch':
      return <WbSunnyOutlinedIcon fontSize="small" />;
    case 'pre-workout':
    case 'post-workout':
      return <FitnessCenterIcon fontSize="small" />;
    case 'snacks1':
    case 'snacks2':
      return <LocalCafeOutlinedIcon fontSize="small" />;
    case 'before-bed':
      return <NightsStayOutlinedIcon fontSize="small" />;
    default:
      return <RestaurantIcon fontSize="small" />;
  }
}

export function MealsHubPage({ database, initialView = 'plans' }: MealsHubPageProps) {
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
    addFoodToSlot,
    removeFoodFromSlot,
    quickCreateFood,
  } = useMealPlans(database);

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);

  const [pickerSlot, setPickerSlot] = useState<StandardMealSlotType | null>(null);
  const [addingFood, setAddingFood] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MealPlan | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const activePlanSummary = useMemo(
    () => (activePlan ? computeMealPlanSummary(activePlan) : null),
    [activePlan],
  );

  const attachedSplitDays = useMemo(
    () => (activePlan ? splitDays.filter((day) => day.mealPlanId === activePlan.id) : []),
    [activePlan, splitDays],
  );

  const handleOpenCreate = () => {
    setNewPlanName('');
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = newPlanName.trim();
    if (!trimmed) {
      setCreateError('Meal plan name is required.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createPlan(trimmed);
      setSelectedPlanId(created.id);
      setCreateOpen(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create meal plan.');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenRename = () => {
    if (!activePlan) return;
    setRenameValue(activePlan.name);
    setRenameError(null);
    setRenameOpen(true);
  };

  const handleRenameSubmit = async (event?: FormEvent) => {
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
      setRenameOpen(false);
    } catch (err) {
      setRenameError(err instanceof Error ? err.message : 'Unable to rename meal plan.');
    } finally {
      setRenaming(false);
    }
  };

  const handleSelectFoodForSlot = async (foodId: string, servings: number) => {
    if (!activePlan || !pickerSlot) return;
    setAddingFood(true);
    try {
      await addFoodToSlot(activePlan.id, pickerSlot, foodId, servings);
      setPickerSlot(null);
    } finally {
      setAddingFood(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePlan(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleReturnToPlans = () => {
    setSubView('plans');
    void refresh();
  };

  const pickerSlotTitle =
    STANDARD_MEAL_SLOTS.find((s) => s.slotType === pickerSlot)?.title ?? 'Meal';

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
          <AppPageHeader
            title="Meals"
            subtitle={
              mealPlans.length > 0
                ? 'Select a meal plan and tap any meal slot to add foods from your Food Library.'
                : 'Create reusable meal plans and attach them to split days.'
            }
            actions={
              <AppButton
                label="New Meal Plan"
                startIcon={<AddIcon />}
                onClick={handleOpenCreate}
              />
            }
          />

          {error ? <Alert severity="error">{error}</Alert> : null}

          {loading ? (
            <div className="wtrack-meals-hub__loading" role="status" aria-label="Loading meal plans">
              <CircularProgress />
            </div>
          ) : mealPlans.length === 0 || !activePlan || !activePlanSummary ? (
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="No meal plans yet"
              description="Create reusable meal plans (like Training Day or Rest Day), add foods to your daily meal slots, and attach them to split days."
              primaryAction={{
                label: 'Create Meal Plan',
                onClick: handleOpenCreate,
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
                          onClick={handleOpenRename}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete meal plan">
                        <IconButton
                          aria-label={`Delete ${activePlan.name}`}
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(activePlan)}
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

              <div className="wtrack-meals-hub__slots-grid" aria-label="Meal plan slots">
                {STANDARD_MEAL_SLOTS.map(({ slotType, title }) => {
                  const slot = (activePlan.slots ?? []).find((s) => s.slotType === slotType);
                  const items = slot?.items ?? [];

                  return (
                    <AppCard key={slotType}>
                      <div className="wtrack-meals-hub__slot-card">
                        <div className="wtrack-meals-hub__slot-header">
                          <button
                            type="button"
                            className="wtrack-meals-hub__slot-title-btn"
                            onClick={() => setPickerSlot(slotType)}
                            aria-label={`Add food to ${title}`}
                          >
                            <span className="wtrack-meals-hub__slot-icon" aria-hidden="true">
                              {renderPlanSlotIcon(slotType)}
                            </span>
                            <Typography variant="h4" component="h3">
                              {title}
                            </Typography>
                          </button>

                          <Button
                            size="small"
                            startIcon={<AddIcon fontSize="small" />}
                            onClick={() => setPickerSlot(slotType)}
                            className="wtrack-meals-hub__slot-add-btn"
                          >
                            Add Food
                          </Button>
                        </div>

                        {items.length === 0 ? (
                          <Typography
                            variant="body2"
                            className="wtrack-meals-hub__slot-empty"
                            onClick={() => setPickerSlot(slotType)}
                          >
                            No foods added yet — tap to add
                          </Typography>
                        ) : (
                          <div className="wtrack-meals-hub__slot-items">
                            {items.map((item) => {
                              const scaled = scalePlanItemMacros(item);
                              return (
                                <div key={item.id} className="wtrack-meals-hub__slot-item">
                                  <div className="wtrack-meals-hub__slot-item-info">
                                    <Typography variant="body2" fontWeight={600}>
                                      {item.foodName}
                                    </Typography>
                                    <Typography
                                      variant="caption"
                                      className="wtrack-meals-hub__slot-item-sub"
                                    >
                                      {item.servings} × {item.servingSize} · {scaled.calories} kcal
                                      · P {scaled.proteinGrams}g · C {scaled.carbsGrams}g · F{' '}
                                      {scaled.fatGrams}g
                                    </Typography>
                                  </div>

                                  <Tooltip title={`Remove ${item.foodName}`}>
                                    <IconButton
                                      aria-label={`Remove ${item.foodName} from ${title}`}
                                      size="small"
                                      color="error"
                                      onClick={() =>
                                        void removeFoodFromSlot(activePlan.id, slotType, item.id)
                                      }
                                    >
                                      <DeleteOutlineIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </AppCard>
                  );
                })}
              </div>
            </>
          )}

          <FoodPickerDialog
            open={Boolean(pickerSlot)}
            title={`Add Food to ${pickerSlotTitle}`}
            foods={foods}
            submitting={addingFood}
            onSelectFood={handleSelectFoodForSlot}
            onCreateFood={quickCreateFood}
            onOpenLibrary={() => {
              setPickerSlot(null);
              setSubView('library');
            }}
            onClose={() => setPickerSlot(null)}
          />

          <AppDialog
            open={createOpen}
            title="New Meal Plan"
            maxWidth="xs"
            fullScreenOnMobile={false}
            disableClose={creating}
            onClose={() => setCreateOpen(false)}
            actions={
              <>
                <AppButton
                  label="Cancel"
                  variant="outlined"
                  color="inherit"
                  disabled={creating}
                  onClick={() => setCreateOpen(false)}
                />
                <AppButton
                  label="Create Plan"
                  loading={creating}
                  onClick={() => void handleCreateSubmit()}
                />
              </>
            }
          >
            <form onSubmit={(event) => void handleCreateSubmit(event)} noValidate>
              <AppTextField
                id="new-meal-plan-name"
                label="Meal Plan Name"
                value={newPlanName}
                onChange={(next) => {
                  setNewPlanName(next);
                  if (createError) setCreateError(null);
                }}
                placeholder="e.g., Working day Meal"
                required
                autoFocus
                maxLength={MAX_MEAL_PLAN_NAME_LENGTH}
                error={createError}
                disabled={creating}
              />
            </form>
          </AppDialog>

          <AppDialog
            open={renameOpen}
            title="Rename Meal Plan"
            maxWidth="xs"
            fullScreenOnMobile={false}
            disableClose={renaming}
            onClose={() => setRenameOpen(false)}
            actions={
              <>
                <AppButton
                  label="Cancel"
                  variant="outlined"
                  color="inherit"
                  disabled={renaming}
                  onClick={() => setRenameOpen(false)}
                />
                <AppButton
                  label="Save Name"
                  loading={renaming}
                  onClick={() => void handleRenameSubmit()}
                />
              </>
            }
          >
            <form onSubmit={(event) => void handleRenameSubmit(event)} noValidate>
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
            open={Boolean(deleteTarget)}
            title="Delete Meal Plan"
            message={
              deleteTarget
                ? `Delete "${deleteTarget.name}"? Any split days linked to it will be unlinked.`
                : ''
            }
            confirmLabel="Delete"
            tone="danger"
            loading={deleting}
            onConfirm={() => void handleConfirmDelete()}
            onCancel={() => setDeleteTarget(null)}
          />
        </section>
      )}
    </div>
  );
}
