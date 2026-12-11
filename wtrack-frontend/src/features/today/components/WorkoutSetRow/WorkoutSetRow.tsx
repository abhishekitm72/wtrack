import { useEffect, useRef, useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { IconButton, Tooltip, Typography } from '@mui/material';
import { AppBadge, AppNumberInput } from '../../../../components/index.ts';
import {
  MAX_SET_REPS,
  MAX_SET_WEIGHT_KG,
  MIN_SET_REPS,
  MIN_SET_WEIGHT_KG,
  SET_SAVE_DEBOUNCE_MS,
} from '../../../../constants/workout.constants.ts';
import {
  isSavableSetPatch,
  type LoggedSetRowProps,
  type SetPatch,
  type WorkoutSetRowProps,
} from './WorkoutSetRow.ts';
import './WorkoutSetRow.css';

export function WorkoutSetRow({
  setNumber,
  weightKg,
  reps,
  weightStepKg,
  isPR = false,
  positiveDelta = null,
  weightHelperText,
  disabled = false,
  onChange,
  onDelete,
}: WorkoutSetRowProps) {
  return (
    <div className="wtrack-set-row" data-testid={`workout-set-row-${setNumber}`}>
      <div className="wtrack-set-row__main">
        <Typography variant="body2" className="wtrack-set-row__number" aria-label={`Set ${setNumber}`}>
          {setNumber}
        </Typography>

        <div className="wtrack-set-row__fields">
          <AppNumberInput
            label="Weight"
            ariaLabel={`Set ${setNumber} weight in kg`}
            value={weightKg}
            onChange={(next) => onChange({ weightKg: next })}
            min={MIN_SET_WEIGHT_KG}
            max={MAX_SET_WEIGHT_KG}
            step={weightStepKg}
            allowDecimal
            unit="kg"
            size="small"
            helperText={weightHelperText}
            disabled={disabled}
            className="wtrack-set-row__input"
          />
          <AppNumberInput
            label="Reps"
            ariaLabel={`Set ${setNumber} repetitions`}
            value={reps}
            onChange={(next) => onChange({ reps: next })}
            min={MIN_SET_REPS}
            max={MAX_SET_REPS}
            step={1}
            size="small"
            disabled={disabled}
            className="wtrack-set-row__input"
          />
        </div>

        <Tooltip title={`Delete set ${setNumber}`}>
          <span>
            <IconButton
              aria-label={`Delete set ${setNumber}`}
              color="error"
              size="small"
              onClick={onDelete}
              disabled={disabled}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </div>

      {isPR || positiveDelta ? (
        <div className="wtrack-set-row__indicators">
          {isPR ? (
            <AppBadge label="PR" tone="secondary" icon={<EmojiEventsIcon fontSize="small" />} />
          ) : null}
          {positiveDelta ? (
            <AppBadge label={positiveDelta} tone="success" icon={<TrendingUpIcon fontSize="small" />} />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function LoggedSetRow({
  set,
  weightStepKg,
  isPR,
  positiveDelta,
  onSave,
  onDelete,
}: LoggedSetRowProps) {
  const [values, setValues] = useState({ weightKg: set.weightKg, reps: set.reps });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatchRef = useRef<SetPatch | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  // Follow the saved values (e.g. a change synced from another device) unless a save is pending
  useEffect(() => {
    if (!pendingPatchRef.current) {
      setValues({ weightKg: set.weightKg, reps: set.reps });
    }
  }, [set.id, set.weightKg, set.reps]);

  const flushPending = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const patch = pendingPatchRef.current;
    if (patch) {
      pendingPatchRef.current = null;
      void onSaveRef.current(set.id, patch);
    }
  };

  useEffect(() => {
    return () => {
      flushPending();
    };
  }, [set.id]);

  const handleChange = (patch: SetPatch) => {
    setValues((prev) => ({ ...prev, ...patch }));
    if (!isSavableSetPatch(patch)) return;
    pendingPatchRef.current = { ...(pendingPatchRef.current ?? {}), ...patch };
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(flushPending, SET_SAVE_DEBOUNCE_MS);
  };

  return (
    <WorkoutSetRow
      setNumber={set.setNumber}
      weightKg={values.weightKg}
      reps={values.reps}
      weightStepKg={weightStepKg}
      isPR={isPR}
      positiveDelta={positiveDelta}
      onChange={handleChange}
      onDelete={() => void onDelete(set.id)}
    />
  );
}
