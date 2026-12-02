import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppPageHeader,
  AppSearch,
  AppToast,
  ConfirmDialog,
  MacroSummary,
} from '../../../../components/index.ts';
import type { FoodItem } from '../../../../database/index.ts';
import { FoodFormDialog } from '../../components/FoodFormDialog/FoodFormDialog.tsx';
import { useFoods } from '../../hooks/useFoods.ts';
import { filterFoods, type FoodFormValues } from '../../services/nutrition.service.ts';
import { formatFoodUsageWarning, type FoodLibraryPageProps } from './FoodLibraryPage.ts';
import './FoodLibraryPage.css';

export function FoodLibraryPage({ database }: FoodLibraryPageProps) {
  const { foods, loading, error, addFood, editFood, removeFood, checkUsageCount } =
    useFoods(database);

  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<FoodItem | null>(null);
  const [deleteUsageCount, setDeleteUsageCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const filteredFoods = useMemo(() => filterFoods(foods, query), [foods, query]);

  const handleOpenCreate = () => {
    setEditingFood(null);
    setFormError(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (food: FoodItem) => {
    setEditingFood(food);
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: FoodFormValues) => {
    setSubmitting(true);
    setFormError(null);
    try {
      if (editingFood) {
        await editFood(editingFood.id, values);
      } else {
        await addFood(values);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save food.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestDelete = async (food: FoodItem) => {
    const usage = await checkUsageCount(food.id);
    setDeleteUsageCount(usage);
    setDeleteTarget(food);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeFood(deleteTarget.id);
      setDeleteTarget(null);
      setDeleteUsageCount(0);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="wtrack-food-library page-container" aria-label="Food Library">
      <AppPageHeader
        title="Food Library"
        subtitle={
          foods.length > 0
            ? `${foods.length} saved ${foods.length === 1 ? 'food' : 'foods'}`
            : 'Save foods with calories and macros to reuse in meal plans and daily logging.'
        }
        actions={
          <AppButton label="New Food" startIcon={<AddIcon />} onClick={handleOpenCreate} />
        }
      />

      {foods.length > 0 ? (
        <AppSearch
          value={query}
          onChange={setQuery}
          placeholder="Search foods by name or serving..."
          ariaLabel="Search food library"
        />
      ) : null}

      {loading ? (
        <div className="wtrack-food-library__loading" role="status" aria-label="Loading food library">
          <CircularProgress />
        </div>
      ) : foods.length === 0 ? (
        <AppEmptyState
          icon={<RestaurantIcon />}
          title="Your food library is empty"
          description="Create reusable foods with serving sizes, calories, protein, carbs, and fat."
          primaryAction={{
            label: 'Create First Food',
            onClick: handleOpenCreate,
            startIcon: <AddIcon />,
          }}
        />
      ) : filteredFoods.length === 0 ? (
        <AppEmptyState
          title="No matching foods"
          description="No saved foods match your search."
          primaryAction={{
            label: 'Clear Search',
            onClick: () => setQuery(''),
          }}
        />
      ) : (
        <div className="wtrack-food-library__grid">
          {filteredFoods.map((food) => (
            <AppCard
              key={food.id}
              title={food.name}
              headerAction={
                <div className="wtrack-food-library__card-actions">
                  <Tooltip title="Edit food">
                    <IconButton
                      aria-label={`Edit ${food.name}`}
                      onClick={() => handleOpenEdit(food)}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete food">
                    <IconButton
                      aria-label={`Delete ${food.name}`}
                      color="error"
                      onClick={() => void handleRequestDelete(food)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              }
            >
              <div className="wtrack-food-library__card-body">
                <Typography variant="body2" className="wtrack-food-library__serving">
                  Serving: {food.servingSize}
                </Typography>
                <MacroSummary
                  calories={food.calories}
                  proteinGrams={food.proteinGrams}
                  carbsGrams={food.carbsGrams}
                  fatGrams={food.fatGrams}
                />
              </div>
            </AppCard>
          ))}
        </div>
      )}

      <FoodFormDialog
        open={formOpen}
        food={editingFood}
        submitting={submitting}
        submitError={formError}
        onSubmit={handleFormSubmit}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Food"
        message={deleteTarget ? `Delete "${deleteTarget.name}" from your food library?` : ''}
        warningDetail={formatFoodUsageWarning(deleteUsageCount)}
        confirmLabel="Delete"
        tone="danger"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <AppToast open={Boolean(error)} severity="error" message={error} />
    </section>
  );
}
