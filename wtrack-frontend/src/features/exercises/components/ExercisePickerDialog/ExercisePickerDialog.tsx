import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import { Checkbox, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppDialog,
  AppEmptyState,
  AppSearch,
} from '../../../../components/index.ts';
import {
  filterExercises,
  formatSetsAndRepsLabel,
  getSelectionOrder,
  toggleOrderedSelection,
} from '../../services/exercise.service.ts';
import {
  formatPickerConfirmLabel,
  type ExercisePickerDialogProps,
} from './ExercisePickerDialog.ts';
import './ExercisePickerDialog.css';

export function ExercisePickerDialog({
  open,
  exercises,
  alreadyAssignedIds = [],
  onConfirm,
  onCreateExercise,
  onOpenLibrary,
  onClose,
  submitting = false,
}: ExercisePickerDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setSearchQuery('');
      setSelectedIds([]);
    }
  }, [open]);

  const filtered = useMemo(
    () => filterExercises(exercises, searchQuery),
    [exercises, searchQuery],
  );

  const assignedSet = useMemo(() => new Set(alreadyAssignedIds), [alreadyAssignedIds]);

  const handleToggle = (id: string) => {
    setSelectedIds((prev) => toggleOrderedSelection(prev, id));
  };

  const handleConfirm = async () => {
    if (selectedIds.length === 0) {
      return;
    }
    await onConfirm(selectedIds);
  };

  return (
    <AppDialog
      open={open}
      title="Select Exercises"
      subtitle="Tap exercises in the order you want them added to this workout day."
      maxWidth="sm"
      disableClose={submitting}
      onClose={onClose}
      actions={
        <>
          <AppButton
            label="Cancel"
            variant="outlined"
            color="inherit"
            disabled={submitting}
            onClick={onClose}
          />
          <AppButton
            label={formatPickerConfirmLabel(selectedIds.length)}
            disabled={selectedIds.length === 0}
            loading={submitting}
            onClick={() => void handleConfirm()}
          />
        </>
      }
    >
      <div className="wtrack-exercise-picker">
        <div className="wtrack-exercise-picker__toolbar">
          <AppSearch
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search exercises..."
            ariaLabel="Search exercises to assign"
          />
          {onOpenLibrary ? (
            <AppButton
              label="Exercise Library"
              variant="outlined"
              color="secondary"
              size="small"
              startIcon={<FitnessCenterIcon fontSize="small" />}
              onClick={onOpenLibrary}
            />
          ) : null}
          {onCreateExercise ? (
            <AppButton
              label="New"
              variant="outlined"
              size="small"
              startIcon={<AddIcon />}
              onClick={onCreateExercise}
            />
          ) : null}
        </div>

        {exercises.length === 0 ? (
          <AppEmptyState
            icon={<FitnessCenterIcon />}
            title="No saved exercises yet"
            description="Create exercises in your library first, then assign them to workout days."
            primaryAction={
              onCreateExercise
                ? {
                    label: 'Create Exercise',
                    onClick: onCreateExercise,
                    startIcon: <AddIcon />,
                  }
                : undefined
            }
          />
        ) : filtered.length === 0 ? (
          <AppEmptyState
            title="No matching exercises"
            description="Try a different search term or clear the filter."
            primaryAction={{
              label: 'Clear Search',
              onClick: () => setSearchQuery(''),
            }}
          />
        ) : (
          <>
            <div className="wtrack-exercise-picker__summary">
              <Typography variant="caption">
                {selectedIds.length > 0
                  ? `${selectedIds.length} selected (order preserved)`
                  : `${filtered.length} available`}
              </Typography>
              {selectedIds.length > 0 ? (
                <AppButton
                  label="Clear selection"
                  variant="text"
                  size="small"
                  onClick={() => setSelectedIds([])}
                />
              ) : null}
            </div>

            <List className="wtrack-exercise-picker__list" aria-label="Available exercises">
              {filtered.map((exercise) => {
                const order = getSelectionOrder(selectedIds, exercise.id);
                const isSelected = order !== null;
                const isAlreadyAssigned = assignedSet.has(exercise.id);

                return (
                  <ListItemButton
                    key={exercise.id}
                    selected={isSelected}
                    onClick={() => handleToggle(exercise.id)}
                    className={[
                      'wtrack-exercise-picker__item',
                      isSelected ? 'wtrack-exercise-picker__item--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <ListItemIcon>
                      <Checkbox
                        edge="start"
                        checked={isSelected}
                        tabIndex={-1}
                        disableRipple
                        inputProps={{ 'aria-label': `Select ${exercise.name}` }}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={exercise.name}
                      secondary={exercise.notes || undefined}
                    />
                    <div className="wtrack-exercise-picker__item-meta">
                      {isAlreadyAssigned ? (
                        <AppBadge label="In day" tone="secondary" />
                      ) : null}
                      <AppBadge
                        label={formatSetsAndRepsLabel(exercise.defaultSets, exercise.repRange)}
                      />
                      {order !== null ? (
                        <AppBadge label={`#${order}`} tone="primary" />
                      ) : null}
                    </div>
                  </ListItemButton>
                );
              })}
            </List>
          </>
        )}
      </div>
    </AppDialog>
  );
}
