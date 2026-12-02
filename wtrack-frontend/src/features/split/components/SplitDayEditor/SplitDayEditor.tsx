import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  Alert,
  Button,
  Divider,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AppButton,
  AppNumberInput,
  AppTextField,
} from '../../../../components/index.ts';
import {
  MAX_EXERCISE_SETS,
  MAX_SPLIT_DAY_NAME_LENGTH,
  MIN_EXERCISE_SETS,
} from '../../../../constants/split.constants.ts';
import { ExerciseFormDialog } from '../../../exercises/components/ExerciseFormDialog/ExerciseFormDialog.tsx';
import { ExercisePickerDialog } from '../../../exercises/components/ExercisePickerDialog/ExercisePickerDialog.tsx';
import {
  formatRepRangeLabel,
  type ExerciseFormValues,
} from '../../../exercises/services/exercise.service.ts';
import {
  getSplitDayNumberLabel,
  moveItem,
  resolveDayExercises,
} from '../../services/split.service.ts';
import {
  canMoveExerciseDown,
  canMoveExerciseUp,
  type SplitDayEditorProps,
} from './SplitDayEditor.ts';
import './SplitDayEditor.css';

export function SplitDayEditor({
  day,
  exercises,
  canDelete = false,
  saving = false,
  error,
  onSaveDay,
  onDeleteDay,
  onAssignExercises,
  onReorderExercises,
  onChangeExerciseSets,
  onRemoveExercise,
  onQuickCreateExercise,
  onOpenExerciseLibrary,
  onClose,
}: SplitDayEditorProps) {
  const [name, setName] = useState(day.name);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [createExerciseOpen, setCreateExerciseOpen] = useState(false);
  const [creatingExercise, setCreatingExercise] = useState(false);
  const [createExerciseError, setCreateExerciseError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setName(day.name);
    setLocalError(null);
  }, [day.id, day.name]);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );

  const assignedExercises = useMemo(
    () => resolveDayExercises(day, exerciseMap),
    [day, exerciseMap],
  );

  const hasNameChanges = name.trim() !== day.name;
  const dayNumber = getSplitDayNumberLabel(day.dayIndex);

  const handleSaveDetails = async () => {
    setLocalError(null);
    try {
      await onSaveDay(day.id, {
        name: name.trim(),
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to save day settings.');
    }
  };

  const handleAssignConfirm = async (selectedIds: string[]) => {
    setAssigning(true);
    setLocalError(null);
    try {
      await onAssignExercises(day.id, selectedIds);
      setPickerOpen(false);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to assign exercises.');
    } finally {
      setAssigning(false);
    }
  };

  const handleMoveExercise = async (fromIndex: number, toIndex: number) => {
    const ids = assignedExercises.map((item) => item.assignment.id);
    const reordered = moveItem(ids, fromIndex, toIndex);
    await onReorderExercises(day.id, reordered);
  };

  const handleSetsChange = async (assignmentId: string, nextSets: number) => {
    if (
      !Number.isInteger(nextSets) ||
      nextSets < MIN_EXERCISE_SETS ||
      nextSets > MAX_EXERCISE_SETS
    ) {
      return;
    }
    await onChangeExerciseSets(day.id, assignmentId, nextSets);
  };

  const handleQuickCreateSubmit = async (values: ExerciseFormValues) => {
    setCreatingExercise(true);
    setCreateExerciseError(null);
    try {
      await onQuickCreateExercise(values);
      setCreateExerciseOpen(false);
    } catch (err) {
      setCreateExerciseError(err instanceof Error ? err.message : 'Unable to create exercise.');
    } finally {
      setCreatingExercise(false);
    }
  };

  const activeError = localError ?? error;

  return (
    <div className="wtrack-split-day-editor">
      {activeError ? <Alert severity="error">{activeError}</Alert> : null}

      <div className="wtrack-split-day-editor__section">
        <Typography variant="h4" component="h2">
          {dayNumber}
        </Typography>

        <div className="wtrack-split-day-editor__name-row">
          <AppTextField
            id={`split-day-name-${day.id}`}
            label="Day Name"
            value={name}
            onChange={setName}
            placeholder={
              day.type === 'workout' ? 'e.g., Push, Upper Body, Legs' : 'e.g., Rest Day'
            }
            maxLength={MAX_SPLIT_DAY_NAME_LENGTH}
          />
          {hasNameChanges ? (
            <AppButton
              label="Save"
              ariaLabel="Save Day Details"
              size="small"
              loading={saving}
              onClick={() => void handleSaveDetails()}
            />
          ) : null}
        </div>
      </div>

      {day.type === 'workout' ? (
        <>
          <Divider />

          <div className="wtrack-split-day-editor__section">
            <div className="wtrack-split-day-editor__exercises-header">
              <span className="wtrack-split-day-editor__section-label">
                Exercises ({assignedExercises.length})
              </span>
              <Button
                size="small"
                startIcon={<AddIcon fontSize="small" />}
                onClick={() => setPickerOpen(true)}
              >
                Add Exercises
              </Button>
            </div>

            {assignedExercises.length === 0 ? (
              <Typography variant="body2" className="wtrack-split-day-editor__empty">
                No exercises added yet.
              </Typography>
            ) : (
              <ol
                className="wtrack-split-day-editor__exercise-list"
                aria-label="Assigned workout exercises"
              >
                {assignedExercises.map(({ assignment, exercise }, index) => {
                  const exerciseLabel = exercise ? exercise.name : 'Removed exercise';
                  const repRangeLabel = formatRepRangeLabel(exercise?.repRange);
                  return (
                    <li key={assignment.id} className="wtrack-split-day-editor__exercise-item">
                      <div className="wtrack-split-day-editor__exercise-top">
                        <div className="wtrack-split-day-editor__exercise-title-group">
                          <span className="wtrack-split-day-editor__exercise-name">
                            {exerciseLabel}
                          </span>
                          {repRangeLabel ? (
                            <span className="wtrack-split-day-editor__exercise-reps">
                              {repRangeLabel}
                            </span>
                          ) : null}
                        </div>
                        <div className="wtrack-split-day-editor__exercise-icons">
                          <Tooltip title="Move up">
                            <span>
                              <IconButton
                                aria-label={`Move ${exerciseLabel} up`}
                                size="small"
                                disabled={!canMoveExerciseUp(index)}
                                onClick={() => void handleMoveExercise(index, index - 1)}
                              >
                                <ArrowUpwardIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Move down">
                            <span>
                              <IconButton
                                aria-label={`Move ${exerciseLabel} down`}
                                size="small"
                                disabled={!canMoveExerciseDown(index, assignedExercises.length)}
                                onClick={() => void handleMoveExercise(index, index + 1)}
                              >
                                <ArrowDownwardIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Remove exercise">
                            <IconButton
                              aria-label={`Remove ${exerciseLabel}`}
                              color="error"
                              size="small"
                              onClick={() => void onRemoveExercise(day.id, assignment.id)}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </div>
                      </div>

                      <AppNumberInput
                        label="Sets"
                        ariaLabel={`${exerciseLabel} sets`}
                        value={assignment.sets}
                        onChange={(nextSets) => void handleSetsChange(assignment.id, nextSets)}
                        min={MIN_EXERCISE_SETS}
                        max={MAX_EXERCISE_SETS}
                        step={1}
                        unit="sets"
                        size="small"
                      />
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </>
      ) : (
        <Typography variant="body2" className="wtrack-split-day-editor__empty">
          Rest day configured in Profile → Goals.
        </Typography>
      )}

      {canDelete && onDeleteDay ? (
        <>
          <Divider />
          <div className="wtrack-split-day-editor__danger-row">
            <Button
              size="small"
              color="error"
              startIcon={<DeleteOutlineIcon fontSize="small" />}
              aria-label={`Delete ${dayNumber}`}
              onClick={() => onDeleteDay(day)}
            >
              Delete Day
            </Button>
          </div>
        </>
      ) : null}

      <ExercisePickerDialog
        open={pickerOpen}
        exercises={exercises}
        alreadyAssignedIds={day.exercises.map((item) => item.exerciseId)}
        submitting={assigning}
        onConfirm={handleAssignConfirm}
        onCreateExercise={() => {
          setCreateExerciseError(null);
          setCreateExerciseOpen(true);
        }}
        onOpenLibrary={
          onOpenExerciseLibrary
            ? () => {
                setPickerOpen(false);
                onClose?.();
                onOpenExerciseLibrary();
              }
            : undefined
        }
        onClose={() => setPickerOpen(false)}
      />

      <ExerciseFormDialog
        open={createExerciseOpen}
        submitting={creatingExercise}
        submitError={createExerciseError}
        onSubmit={handleQuickCreateSubmit}
        onClose={() => setCreateExerciseOpen(false)}
      />
    </div>
  );
}
