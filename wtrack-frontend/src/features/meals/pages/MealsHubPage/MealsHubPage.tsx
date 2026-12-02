import { useMemo, useState, type FormEvent } from 'react';
import AddIcon from '@mui/icons-material/Add';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { Alert, Button, CircularProgress, Fab, Tab, Tabs } from '@mui/material';
import {
  AppButton,
  AppDialog,
  AppEmptyState,
  AppPageHeader,
  AppTextField,
  ConfirmDialog,
} from '../../../../components/index.ts';
import { MAX_MEAL_PLAN_NAME_LENGTH } from '../../../../constants/nutrition.constants.ts';
import type { MealPlan } from '../../../../database/index.ts';
import { MealPlanCard } from '../../components/MealPlanCard/MealPlanCard.tsx';
import { MealPlanEditorDialog } from '../../components/MealPlanEditorDialog/MealPlanEditorDialog.tsx';
import { useMealPlans } from '../../hooks/useMealPlans.ts';
import { FoodLibraryPage } from '../FoodLibraryPage/FoodLibraryPage.tsx';
import type { MealsHubPageProps, MealsSubView } from './MealsHubPage.ts';
import './MealsHubPage.css';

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
    updateItemServings,
    removeFoodFromSlot,
    quickCreateFood,
  } = useMealPlans(database);

  const [createOpen, setCreateOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MealPlan | null>(null);
  const [deleting, setDeleting] = useState(false);

  const editingPlan = useMemo(
    () => mealPlans.find((plan) => plan.id === editingPlanId) ?? null,
    [mealPlans, editingPlanId],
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
      setCreateOpen(false);
      setEditingPlanId(created.id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create meal plan.');
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePlan(deleteTarget.id);
      if (editingPlanId === deleteTarget.id) {
        setEditingPlanId(null);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="wtrack-meals-hub">
      <div className="page-container page-container--wide">
        <div className="wtrack-meals-hub__subnav">
          <Tabs
            value={subView}
            onChange={(_event, next: MealsSubView) => {
              setSubView(next);
              if (next === 'plans') {
                void refresh();
              }
            }}
            aria-label="Meals section navigation"
          >
            <Tab
              value="plans"
              label="Meal Plans"
              icon={<RestaurantIcon fontSize="small" />}
              iconPosition="start"
            />
            <Tab
              value="library"
              label="Food Library"
              icon={<MenuBookOutlinedIcon fontSize="small" />}
              iconPosition="start"
            />
          </Tabs>
        </div>
      </div>

      {subView === 'library' ? (
        <FoodLibraryPage database={database} />
      ) : (
        <section
          className="wtrack-meals-hub__content page-container page-container--wide"
          aria-label="Meals"
        >
          <AppPageHeader
            title="Meals"
            subtitle={
              mealPlans.length > 0
                ? `${mealPlans.length} saved meal ${mealPlans.length === 1 ? 'plan' : 'plans'}`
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
          ) : mealPlans.length === 0 ? (
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="No meal plans yet"
              description="Create reusable meal plans (like Training Day or Rest Day) and attach them to split days."
              primaryAction={{
                label: 'Create Meal Plan',
                onClick: handleOpenCreate,
                startIcon: <AddIcon />,
              }}
              secondaryAction={{
                label: 'Open Food Library',
                onClick: () => setSubView('library'),
                startIcon: <MenuBookOutlinedIcon />,
              }}
            />
          ) : (
            <div className="wtrack-meals-hub__grid">
              {mealPlans.map((plan) => (
                <MealPlanCard
                  key={plan.id}
                  plan={plan}
                  attachedSplitDays={splitDays.filter((day) => day.mealPlanId === plan.id)}
                  onEdit={(target) => setEditingPlanId(target.id)}
                  onDelete={(target) => setDeleteTarget(target)}
                />
              ))}
            </div>
          )}

          <Button
            startIcon={<RestaurantIcon fontSize="small" />}
            onClick={() => setSubView('library')}
            className="wtrack-meals-hub__floating-library"
            aria-label="Open Food Library"
          >
            Library
          </Button>

          <Fab
            color="primary"
            aria-label="Create meal plan"
            onClick={handleOpenCreate}
            className="wtrack-meals-hub__fab"
          >
            <AddIcon />
          </Fab>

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

          <MealPlanEditorDialog
            open={Boolean(editingPlan)}
            plan={editingPlan}
            foods={foods}
            onRename={async (planId, name) => {
              await renamePlan(planId, name);
            }}
            onAddFoodToSlot={async (planId, slotType, foodId, servings) => {
              await addFoodToSlot(planId, slotType, foodId, servings);
            }}
            onUpdateServings={async (planId, slotType, itemId, servings) => {
              await updateItemServings(planId, slotType, itemId, servings);
            }}
            onRemoveFoodFromSlot={async (planId, slotType, itemId) => {
              await removeFoodFromSlot(planId, slotType, itemId);
            }}
            onQuickCreateFood={quickCreateFood}
            onClose={() => setEditingPlanId(null)}
          />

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
