import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import HotelIcon from '@mui/icons-material/Hotel';
import {
  Alert,
  Divider,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AppButton,
  AppEmptyState,
  AppNumberInput,
  AppSectionHeader,
  AppSelect,
  AppTextField,
} from '../../../../components/index.ts';
import {
  MAX_EXERCISE_SETS,
  MAX_SPLIT_DAY_NAME_LENGTH,
  MIN_EXERCISE_SETS,
} from '../../../../constants/split.constants.ts';
import type { SplitDayType } from '../../../../database/index.ts';
import { ExerciseFormDialog } from '../../../exercises/components/ExerciseFormDialog/ExerciseFormDialog.tsx';
import { ExercisePickerDialog } from '../../../exercises/components/ExercisePickerDialog/ExercisePickerDialog.tsx';
import type { ExerciseFormValues } from '../../../exercises/services/exercise.service.ts';
import {
  NO_MEAL_PLAN_VALUE,
  buildMealPlanOptions,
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
  mealPlans,
  saving = false,
  error,
  onSaveDay,
  onAssignExercises,
  onReorderExercises,
  onChangeExerciseSets,
  onRemoveExercise,
  onQuickCreateExercise,
  onOpenExerciseLibrary,
  onClose,
}: SplitDayEditorProps) {
  const [name, setName] = useState(day.name);
  const [type, setType] = useState<SplitDayType>(day.type);
  const [mealPlanValue, setMealPlanValue] = useState<string>(
    day.mealPlanId ?? NO_MEAL_PLAN_VALUE,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [createExerciseOpen, setCreateExerciseOpen] = useState(false);
  const [creatingExercise, setCreatingExercise] = useState(false);
  const [createExerciseError, setCreateExerciseError] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setName(day.name);
    setType(day.type);
    setMealPlanValue(day.mealPlanId ?? NO_MEAL_PLAN_VALUE);
    setLocalError(null);
  }, [day.id, day.name, day.type, day.mealPlanId]);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );

  const mealPlanOptions = useMemo(() => buildMealPlanOptions(mealPlans), [mealPlans]);

  const assignedExercises = useMemo(
    () => resolveDayExercises(day, exerciseMap),
    [day, exerciseMap],
  );

  const hasMetadataChanges =
    name.trim() !== day.name ||
    type !== day.type ||
    (mealPlanValue === NO_MEAL_PLAN_VALUE ? null : mealPlanValue) !== day.mealPlanId;

  const handleSaveDetails = async () => {
    setLocalError(null);
    try {
      await onSaveDay(day.id, {
        name: name.trim(),
        type,
        mealPlanId: mealPlanValue === NO_MEAL_PLAN_VALUE ? null : mealPlanValue,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to save day settings.');
    }
  };

  const handleTypeChange = async (_event: React.MouseEvent<HTMLElement>, nextType: SplitDayType | null) => {
    if (!nextType || nextType === type) {
      return;
    }
    setType(nextType);
    setLocalError(null);
    try {
      await onSaveDay(day.id, {
        name: name.trim(),
        type: nextType,
        mealPlanId: mealPlanValue === NO_MEAL_PLAN_VALUE ? null : mealPlanValue,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to change day type.');
    }
  };

  const handleMealPlanChange = async (nextValue: string) => {
    setMealPlanValue(nextValue);
    setLocalError(null);
    try {
      await onSaveDay(day.id, {
        mealPlanId: nextValue === NO_MEAL_PLAN_VALUE ? null : nextValue,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to update meal plan.');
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
        <AppSectionHeader
          title={`${getSplitDayNumberLabel(day.dayIndex)} Configuration`}
          subtitle="Configure day type, label, and attached meal plan."
        />

        <ToggleButtonGroup
          value={type}
          exclusive
          onChange={(event, next) => void handleTypeChange(event, next)}
          aria-label="Split day type"
          className="wtrack-split-day-editor__type-toggle"
          color="primary"
        >
          <ToggleButton value="workout" className="wtrack-split-day-editor__type-button">
            <FitnessCenterIcon fontSize="small" />
            <span>Workout Day</span>
          </ToggleButton>
          <ToggleButton value="rest" className="wtrack-split-day-editor__type-button">
            <HotelIcon fontSize="small" />
            <span>Rest Day</span>
          </ToggleButton>
        </ToggleButtonGroup>

        <AppTextField
          id={`split-day-name-${day.id}`}
          label="Day Label (Optional)"
          value={name}
          onChange={setName}
          placeholder={type === 'workout' ? 'e.g., Upper Body, Push, Legs' : 'e.g., Active Recovery'}
          maxLength={MAX_SPLIT_DAY_NAME_LENGTH}
        />

        <AppSelect
          id={`split-day-meal-plan-${day.id}`}
          label="Attached Meal Plan"
          value={mealPlanValue}
          options={mealPlanOptions}
          onChange={(next) => void handleMealPlanChange(next)}
          helperText={
            mealPlans.length === 0
              ? 'No meal plans saved yet. Saved meal plans will appear here.'
              : 'Optional meal plan associated with this split day.'
          }
        />

        <div className="wtrack-split-day-editor__footer">
          {onClose ? (
            <AppButton label="Close" variant="outlined" color="inherit" onClick={onClose} />
          ) : null}
          <AppButton
            label="Save Day Details"
            loading={saving}
            disabled={!hasMetadataChanges}
            onClick={() => void handleSaveDetails()}
          />
        </div>
      </div>

      <Divider />

      <div className="wtrack-split-day-editor__section">
        <AppSectionHeader
          title="Assigned Exercises"
          count={type === 'workout' ? assignedExercises.length : 0}
          action={
            type === 'workout' ? (
              <AppButton
                label="Add Exercises"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => setPickerOpen(true)}
              />
            ) : undefined
          }
        />

        {type === 'rest' ? (
          <AppEmptyState
            icon={<HotelIcon />}
            title="Rest Day"
            description="Rest days do not include assigned exercises. Switch to Workout Day if you want to assign exercises."
          />
        ) : assignedExercises.length === 0 ? (
          <AppEmptyState
            icon={<FitnessCenterIcon />}
            title="No exercises assigned"
            description="Select one or more exercises from your Exercise Library to build this workout day."
            primaryAction={{
              label: 'Select Exercises',
              onClick: () => setPickerOpen(true),
              startIcon: <AddIcon />,
            }}
          />
        ) : (
          <ol
            className="wtrack-split-day-editor__exercise-list"
            aria-label="Assigned workout exercises"
          >
            {assignedExercises.map(({ assignment, exercise }, index) => {
              const exerciseLabel = exercise ? exercise.name : 'Removed exercise';
              return (
                <li key={assignment.id} className="wtrack-split-day-editor__exercise-item">
                  <div className="wtrack-split-day-editor__exercise-header">
                    <div className="wtrack-split-day-editor__exercise-title">
                      <Typography variant="subtitle1" fontWeight={600}>
                        {index + 1}. {exerciseLabel}
                      </Typography>
                      {exercise?.notes ? (
                        <Typography
                          variant="caption"
                          className="wtrack-split-day-editor__exercise-notes"
                        >
                          {exercise.notes}
                        </Typography>
                      ) : null}
                    </div>

                    <Tooltip title="Remove exercise from day">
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

                  <div className="wtrack-split-day-editor__exercise-controls">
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

                    <div className="wtrack-split-day-editor__reorder-group">
                      <Tooltip title="Move exercise up">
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
                      <Tooltip title="Move exercise down">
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
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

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
