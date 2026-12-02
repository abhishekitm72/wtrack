import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import { CircularProgress, IconButton, Tooltip, Typography } from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppEmptyState,
  AppPageHeader,
  AppSearch,
  AppToast,
  ConfirmDialog,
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

export function ExerciseLibraryPage({ database }: ExerciseLibraryPageProps) {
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
      } else {
        await addExercise(values);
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
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="wtrack-exercise-library page-container" aria-label="Exercise Library">
      <AppPageHeader
        title="Exercise Library"
        subtitle={
          exercises.length > 0
            ? `${exercises.length} saved ${exercises.length === 1 ? 'exercise' : 'exercises'}`
            : 'Create and organize exercises for your workout split.'
        }
        actions={
          <AppButton
            label="New Exercise"
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
          />
        }
      />

      {exercises.length > 0 ? (
        <div className="wtrack-exercise-library__controls">
          <AppSearch
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search exercises by name or notes..."
            ariaLabel="Search exercises"
          />
        </div>
      ) : null}

      {loading ? (
        <div className="wtrack-exercise-library__loading" role="status" aria-label="Loading exercises">
          <CircularProgress />
        </div>
      ) : exercises.length === 0 ? (
        <AppEmptyState
          icon={<FitnessCenterIcon />}
          title="Your exercise library is empty"
          description="Add exercises with default set targets and notes so you can assign them to workout days in your split."
          primaryAction={{
            label: 'Create First Exercise',
            onClick: handleOpenCreate,
            startIcon: <AddIcon />,
          }}
        />
      ) : filteredExercises.length === 0 ? (
        <AppEmptyState
          title="No matching exercises"
          description="No saved exercises match your current search."
          primaryAction={{
            label: 'Clear Search',
            onClick: () => setSearchQuery(''),
          }}
        />
      ) : (
        <div className="wtrack-exercise-library__grid">
          {filteredExercises.map((exercise) => (
            <AppCard
              key={exercise.id}
              title={exercise.name}
              headerAction={
                <div className="wtrack-exercise-library__card-actions">
                  <Tooltip title="Edit exercise">
                    <IconButton
                      aria-label={`Edit ${exercise.name}`}
                      onClick={() => handleOpenEdit(exercise)}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete exercise">
                    <IconButton
                      aria-label={`Delete ${exercise.name}`}
                      color="error"
                      onClick={() => void handleRequestDelete(exercise)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              }
            >
              <div className="wtrack-exercise-library__card-body">
                <div>
                  <AppBadge label={formatSetsLabel(exercise.defaultSets)} tone="primary" />
                </div>
                {exercise.notes ? (
                  <Typography variant="body2" className="wtrack-exercise-library__notes">
                    {exercise.notes}
                  </Typography>
                ) : null}
              </div>
            </AppCard>
          ))}
        </div>
      )}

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
            ? `Are you sure you want to delete "${deleteTarget.name}"?`
            : ''
        }
        warningDetail={formatExerciseUsageWarning(deleteUsageCount)}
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
