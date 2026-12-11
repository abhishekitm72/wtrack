import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@mui/material';
import {
  AppButton,
  AppDialog,
  AppNumberInput,
  AppTextField,
} from '../../../../components/index.ts';
import {
  MAX_EXERCISE_NAME_LENGTH,
  MAX_EXERCISE_NOTES_LENGTH,
  MAX_EXERCISE_REP_RANGE_LENGTH,
  MAX_EXERCISE_SETS,
  MIN_EXERCISE_SETS,
} from '../../../../constants/split.constants.ts';
import { WEIGHT_STEP_SELECT_OPTIONS } from '../../../../constants/workout.constants.ts';
import {
  createInitialExerciseFormValues,
  hasExerciseFormErrors,
  validateExerciseForm,
  type ExerciseFormErrors,
  type ExerciseFormValues,
} from '../../services/exercise.service.ts';
import {
  getExerciseFormDialogTitle,
  getExerciseFormSubmitLabel,
  type ExerciseFormDialogProps,
} from './ExerciseFormDialog.ts';
import './ExerciseFormDialog.css';

export function ExerciseFormDialog({
  open,
  exercise,
  submitting = false,
  submitError,
  onSubmit,
  onClose,
}: ExerciseFormDialogProps) {
  const [values, setValues] = useState<ExerciseFormValues>(() =>
    createInitialExerciseFormValues(exercise),
  );
  const [errors, setErrors] = useState<ExerciseFormErrors>({});

  useEffect(() => {
    if (open) {
      setValues(createInitialExerciseFormValues(exercise));
      setErrors({});
    }
  }, [open, exercise]);

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    const validationErrors = validateExerciseForm(values);
    setErrors(validationErrors);
    if (hasExerciseFormErrors(validationErrors)) {
      return;
    }
    await onSubmit({
      name: values.name.trim(),
      notes: values.notes.trim(),
      defaultSets: values.defaultSets,
      repRange: values.repRange.trim(),
      weightStepKg: values.weightStepKg,
    });
  };

  return (
    <AppDialog
      open={open}
      title={getExerciseFormDialogTitle(exercise)}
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
            label={getExerciseFormSubmitLabel(exercise)}
            loading={submitting}
            onClick={() => void handleSubmit()}
          />
        </>
      }
    >
      <form className="wtrack-exercise-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}

        <AppTextField
          id="exercise-name"
          label="Exercise Name"
          value={values.name}
          onChange={(next) => {
            setValues((prev) => ({ ...prev, name: next }));
            if (errors.name) {
              setErrors((prev) => ({ ...prev, name: undefined }));
            }
          }}
          placeholder="e.g., Barbell Bench Press"
          required
          autoFocus
          maxLength={MAX_EXERCISE_NAME_LENGTH}
          error={errors.name}
          disabled={submitting}
        />

        <div className="wtrack-exercise-form__prescription">
          <AppNumberInput
            id="exercise-default-sets"
            label="Default Sets"
            value={values.defaultSets}
            onChange={(next) => {
              setValues((prev) => ({ ...prev, defaultSets: next }));
              if (errors.defaultSets) {
                setErrors((prev) => ({ ...prev, defaultSets: undefined }));
              }
            }}
            min={MIN_EXERCISE_SETS}
            max={MAX_EXERCISE_SETS}
            step={1}
            unit="sets"
            helperText={`Allowed: ${MIN_EXERCISE_SETS}–${MAX_EXERCISE_SETS} sets`}
            error={errors.defaultSets}
            disabled={submitting}
          />

          <AppTextField
            id="exercise-rep-range"
            label="Rep Range"
            value={values.repRange}
            onChange={(next) => {
              setValues((prev) => ({ ...prev, repRange: next }));
              if (errors.repRange) {
                setErrors((prev) => ({ ...prev, repRange: undefined }));
              }
            }}
            placeholder="e.g., 8-12"
            maxLength={MAX_EXERCISE_REP_RANGE_LENGTH}
            helperText="Optional target reps"
            error={errors.repRange}
            disabled={submitting}
          />

          <AppTextField
            id="exercise-weight-step"
            label="Weight Step"
            select
            options={WEIGHT_STEP_SELECT_OPTIONS}
            value={String(values.weightStepKg)}
            onChange={(next) => setValues((prev) => ({ ...prev, weightStepKg: Number(next) }))}
            helperText="Use 5 kg for barbell lifts"
            disabled={submitting}
          />
        </div>

        <AppTextField
          id="exercise-notes"
          label="Notes"
          value={values.notes}
          onChange={(next) => {
            setValues((prev) => ({ ...prev, notes: next }));
            if (errors.notes) {
              setErrors((prev) => ({ ...prev, notes: undefined }));
            }
          }}
          placeholder="Optional form cues or equipment notes"
          multiline
          rows={3}
          maxLength={MAX_EXERCISE_NOTES_LENGTH}
          helperText={`${values.notes.length}/${MAX_EXERCISE_NOTES_LENGTH}`}
          error={errors.notes}
          disabled={submitting}
        />
      </form>
    </AppDialog>
  );
}
