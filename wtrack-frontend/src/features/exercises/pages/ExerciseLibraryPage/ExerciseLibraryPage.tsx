import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import { CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import {
  AppEmptyState,
  AppSearch,
  AppToast,
  ConfirmDialog,
  type AppToastState,
} from '../../../../components/index.ts';
import type { Exercise } from '../../../../database/index.ts';
import { ExerciseFormDialog } from '../../components/ExerciseFormDialog/ExerciseFormDialog.tsx';
import { useExercises } from '../../hooks/useExercises.ts';
import {
  filterExercises,
  formatSetsLabel,
  type ExerciseFormValues,
} from '../../services/exercise.service.ts';
import {
  formatExerciseUsageWarning,
  type ExerciseLibraryPageProps,
} from './ExerciseLibraryPage.ts';
import './ExerciseLibraryPage.css';

export function ExerciseLibraryPage({ database, onBack }: ExerciseLibraryPageProps) {
  const {
    exercises,
    loading,
    error,
    addExercise,
    editExercise,
    removeExercise,
    checkUsageCount,
  } = useExercises(database);

  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Exercise | null>(null);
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

  const filteredExercises = useMemo(
    () => filterExercises(exercises, searchQuery),
    [exercises, searchQuery],
  );

  const handleOpenCreate = () => {
    setEditingExercise(null);
    setFormError(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setFormError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: ExerciseFormValues) => {
    setSubmitting(true);
    setFormError(null);
    try {
      if (editingExercise) {
        await editExercise(editingExercise.id, values);
        showToast('success', 'Exercise updated.');
      } else {
        await addExercise(values);
        showToast('success', 'Exercise added.');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save exercise.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestDelete = async (exercise: Exercise) => {
    const usageCount = await checkUsageCount(exercise.id);
    setDeleteUsageCount(usageCount);
    setDeleteTarget(exercise);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }
    setDeleting(true);
    try {
      await removeExercise(deleteTarget.id);
      setDeleteTarget(null);
      setDeleteUsageCount(0);
      showToast('success', 'Exercise deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete exercise.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="wtrack-exercise-library page-container" aria-label="Exercise Library">
      <header className="wtrack-exercise-library__header">
        <div className="wtrack-exercise-library__title-row">
          {onBack ? (
            <button
              type="button"
              aria-label="Back to Split"
              className="wtrack-exercise-library__back-btn"
              onClick={onBack}
            >
              <ArrowBackIcon fontSize="small" />
            </button>
          ) : null}
          <Typography variant="h2" component="h1">
            Exercise Library
          </Typography>
          {exercises.length > 0 ? (
            <span className="wtrack-exercise-library__count">{exercises.length}</span>
          ) : null}
        </div>
      </header>

      {exercises.length > 0 ? (
        <AppSearch
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search exercises..."
          ariaLabel="Search exercises"
        />
      ) : null}

      {loading ? (
        <div className="wtrack-exercise-library__loading" role="status" aria-label="Loading exercises">
          <CircularProgress />
        </div>
      ) : exercises.length === 0 ? (
        <AppEmptyState
          icon={<FitnessCenterIcon />}
          title="No exercises yet"
          description="Add exercises to reuse in your workout split."
          primaryAction={{
            label: 'New Exercise',
            onClick: handleOpenCreate,
            startIcon: <AddIcon />,
          }}
        />
      ) : filteredExercises.length === 0 ? (
        <AppEmptyState
          title="No matching exercises"
          description="Try a different search."
          primaryAction={{
            label: 'Clear Search',
            onClick: () => setSearchQuery(''),
          }}
        />
      ) : (
        <div className="wtrack-exercise-library__list" role="list" aria-label="Exercises">
          {filteredExercises.map((exercise) => {
            const subline = exercise.notes
              ? `${formatSetsLabel(exercise.defaultSets)} · ${exercise.notes}`
              : formatSetsLabel(exercise.defaultSets);

            return (
              <div key={exercise.id} className="wtrack-exercise-library__row" role="listitem">
                <div className="wtrack-exercise-library__row-copy">
                  <span className="wtrack-exercise-library__row-name">{exercise.name}</span>
                  <span className="wtrack-exercise-library__row-sub">{subline}</span>
                </div>

                <div className="wtrack-exercise-library__row-actions">
                  <Tooltip title="Edit exercise">
                    <IconButton
                      size="small"
                      aria-label={`Edit ${exercise.name}`}
                      onClick={() => handleOpenEdit(exercise)}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete exercise">
                    <IconButton
                      size="small"
                      aria-label={`Delete ${exercise.name}`}
                      color="error"
                      onClick={() => void handleRequestDelete(exercise)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading ? (
        <Tooltip title="New Exercise">
          <button
            type="button"
            className="wtrack-exercise-library__fab"
            aria-label="New Exercise"
            onClick={handleOpenCreate}
          >
            <AddIcon />
          </button>
        </Tooltip>
      ) : null}

      <ExerciseFormDialog
        open={formOpen}
        exercise={editingExercise}
        submitting={submitting}
        submitError={formError}
        onSubmit={handleFormSubmit}
        onClose={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Exercise"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"?`
            : ''
        }
        warningDetail={formatExerciseUsageWarning(deleteUsageCount)}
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
