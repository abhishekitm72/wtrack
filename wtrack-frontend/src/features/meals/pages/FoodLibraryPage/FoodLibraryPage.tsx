import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import {
  AppEmptyState,
  AppSearch,
  AppToast,
  ConfirmDialog,
  type AppToastState,
} from '../../../../components/index.ts';
import type { FoodItem } from '../../../../database/index.ts';
import { FoodFormDialog } from '../../components/FoodFormDialog/FoodFormDialog.tsx';
import { useFoods } from '../../hooks/useFoods.ts';
import { filterFoods, type FoodFormValues } from '../../services/nutrition.service.ts';
import { formatFoodUsageWarning, type FoodLibraryPageProps } from './FoodLibraryPage.ts';
import './FoodLibraryPage.css';

export function FoodLibraryPage({ database, onBack }: FoodLibraryPageProps) {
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
  const [toast, setToast] = useState<AppToastState | null>(null);

  const showToast = (severity: AppToastState['severity'], message: string) => {
    setToast({ id: Date.now() + Math.random(), severity, message });
  };

  useEffect(() => {
    if (error) {
      showToast('error', error);
    }
  }, [error]);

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
        showToast('success', 'Food updated.');
      } else {
        await addFood(values);
        showToast('success', 'Food added.');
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
      showToast('success', 'Food deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete food.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="wtrack-food-library page-container" aria-label="Food Library">
      <header className="wtrack-food-library__header">
        <div className="wtrack-food-library__title-row">
          {onBack ? (
            <button
              type="button"
              aria-label="Back to Meals"
              className="wtrack-food-library__back-btn"
              onClick={onBack}
            >
              <ArrowBackIcon fontSize="small" />
            </button>
          ) : null}
          <Typography variant="h2" component="h1">
            Food Library
          </Typography>
          {foods.length > 0 ? (
            <span className="wtrack-food-library__count">{foods.length}</span>
          ) : null}
        </div>
      </header>

      {foods.length > 0 ? (
        <AppSearch
          value={query}
          onChange={setQuery}
          placeholder="Search foods..."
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
          title="No foods yet"
          description="Add foods with serving size and macros."
          primaryAction={{
            label: 'New Food',
            onClick: handleOpenCreate,
            startIcon: <AddIcon />,
          }}
        />
      ) : filteredFoods.length === 0 ? (
        <AppEmptyState
          title="No matching foods"
          description="Try a different search."
          primaryAction={{
            label: 'Clear Search',
            onClick: () => setQuery(''),
          }}
        />
      ) : (
        <div className="wtrack-food-library__list" role="list" aria-label="Foods">
          {filteredFoods.map((food) => (
            <div key={food.id} className="wtrack-food-library__row" role="listitem">
              <div className="wtrack-food-library__row-copy">
                <div className="wtrack-food-library__row-top">
                  <span className="wtrack-food-library__row-name">{food.name}</span>
                  <span className="wtrack-food-library__row-serving">{food.servingSize}</span>
                </div>
                <span className="wtrack-food-library__row-sub">
                  {food.calories} kcal · P {food.proteinGrams}g · C {food.carbsGrams}g · F{' '}
                  {food.fatGrams}g
                </span>
              </div>

              <div className="wtrack-food-library__row-actions">
                <Tooltip title="Edit food">
                  <IconButton
                    size="small"
                    aria-label={`Edit ${food.name}`}
                    onClick={() => handleOpenEdit(food)}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete food">
                  <IconButton
                    size="small"
                    aria-label={`Delete ${food.name}`}
                    color="error"
                    onClick={() => void handleRequestDelete(food)}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading ? (
        <Tooltip title="New Food">
          <button
            type="button"
            className="wtrack-food-library__fab"
            aria-label="New Food"
            onClick={handleOpenCreate}
          >
            <AddIcon />
          </button>
        </Tooltip>
      ) : null}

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
        message={deleteTarget ? `Delete "${deleteTarget.name}"?` : ''}
        warningDetail={formatFoodUsageWarning(deleteUsageCount)}
        confirmLabel="Delete"
        tone="danger"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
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
  );
}
