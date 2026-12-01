import { useEffect, useRef, useState } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { IconButton, InputAdornment, TextField, Tooltip, Typography } from '@mui/material';
import { AppBadge } from '../../../../components/index.ts';
import { SET_SAVE_DEBOUNCE_MS } from '../../../../constants/workout.constants.ts';
import { formatWeightKg } from '../../services/exerciseHistory.service.ts';
import {
  parseRepsDraft,
  parseWeightDraft,
  type WorkoutSetRowProps,
} from './WorkoutSetRow.ts';
import './WorkoutSetRow.css';

export function WorkoutSetRow({
  set,
  isPR,
  positiveDelta,
  onSave,
  onDelete,
}: WorkoutSetRowProps) {
  const [weightDraft, setWeightDraft] = useState<string>(formatWeightKg(set.weightKg));
  const [repsDraft, setRepsDraft] = useState<string>(String(set.reps));
  const [weightInvalid, setWeightInvalid] = useState(false);
  const [repsInvalid, setRepsInvalid] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatchRef = useRef<{ weightKg?: number; reps?: number } | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    setWeightDraft(formatWeightKg(set.weightKg));
    setWeightInvalid(false);
  }, [set.id, set.weightKg]);

  useEffect(() => {
    setRepsDraft(String(set.reps));
    setRepsInvalid(false);
  }, [set.id, set.reps]);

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

  const scheduleSave = (patch: { weightKg?: number; reps?: number }) => {
    pendingPatchRef.current = {
      ...(pendingPatchRef.current ?? {}),
      ...patch,
    };
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      flushPending();
    }, SET_SAVE_DEBOUNCE_MS);
  };

  const handleWeightChange = (raw: string) => {
    setWeightDraft(raw);
    const parsed = parseWeightDraft(raw);
    if (parsed === null) {
      setWeightInvalid(raw.trim() !== '');
      return;
    }
    setWeightInvalid(false);
    scheduleSave({ weightKg: parsed });
  };

  const handleRepsChange = (raw: string) => {
    setRepsDraft(raw);
    const parsed = parseRepsDraft(raw);
    if (parsed === null) {
      setRepsInvalid(raw.trim() !== '');
      return;
    }
    setRepsInvalid(false);
    scheduleSave({ reps: parsed });
  };

  const handleWeightBlur = () => {
    const parsed = parseWeightDraft(weightDraft);
    if (parsed === null) {
      setWeightDraft(formatWeightKg(set.weightKg));
      setWeightInvalid(false);
      return;
    }
    setWeightDraft(formatWeightKg(parsed));
    pendingPatchRef.current = {
      ...(pendingPatchRef.current ?? {}),
      weightKg: parsed,
    };
    flushPending();
  };

  const handleRepsBlur = () => {
    const parsed = parseRepsDraft(repsDraft);
    if (parsed === null) {
      setRepsDraft(String(set.reps));
      setRepsInvalid(false);
      return;
    }
    setRepsDraft(String(parsed));
    pendingPatchRef.current = {
      ...(pendingPatchRef.current ?? {}),
      reps: parsed,
    };
    flushPending();
  };

  return (
    <div className="wtrack-set-row" data-testid={`workout-set-row-${set.setNumber}`}>
      <div className="wtrack-set-row__main">
        <Typography variant="body2" className="wtrack-set-row__number" aria-label={`Set ${set.setNumber}`}>
          {set.setNumber}
        </Typography>

        <TextField
          label="Weight"
          size="small"
          value={weightDraft}
          onChange={(event) => handleWeightChange(event.target.value)}
          onBlur={handleWeightBlur}
          error={weightInvalid}
          className="wtrack-set-row__input"
          slotProps={{
            htmlInput: {
              inputMode: 'decimal',
              'aria-label': `Set ${set.setNumber} weight in kg`,
            },
            input: {
              endAdornment: <InputAdornment position="end">kg</InputAdornment>,
            },
          }}
        />

        <TextField
          label="Reps"
          size="small"
          value={repsDraft}
          onChange={(event) => handleRepsChange(event.target.value)}
          onBlur={handleRepsBlur}
          error={repsInvalid}
          className="wtrack-set-row__input"
          slotProps={{
            htmlInput: {
              inputMode: 'numeric',
              'aria-label': `Set ${set.setNumber} repetitions`,
            },
          }}
        />

        <Tooltip title={`Delete set ${set.setNumber}`}>
          <IconButton
            aria-label={`Delete set ${set.setNumber}`}
            color="error"
            size="small"
            onClick={() => void onDelete(set.id)}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </div>

      {isPR || positiveDelta ? (
        <div className="wtrack-set-row__indicators">
          {isPR ? (
            <AppBadge
              label="PR"
              tone="secondary"
              icon={<EmojiEventsIcon fontSize="small" />}
            />
          ) : null}
          {positiveDelta ? (
            <AppBadge
              label={positiveDelta}
              tone="success"
              icon={<TrendingUpIcon fontSize="small" />}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
