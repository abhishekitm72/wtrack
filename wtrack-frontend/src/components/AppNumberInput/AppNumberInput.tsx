import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { FormHelperText, IconButton, InputAdornment, TextField } from '@mui/material';
import {
  clampNumberValue,
  parseNumericInput,
  stepNumberValue,
  type AppNumberInputProps,
} from './AppNumberInput.ts';
import './AppNumberInput.css';

export function AppNumberInput({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  allowDecimal = false,
  unit,
  helperText,
  error,
  disabled = false,
  showSteppers = true,
  size = 'medium',
  ariaLabel,
  className,
}: AppNumberInputProps) {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const handleTextChange = (raw: string) => {
    setDraft(raw);
    const parsed = parseNumericInput(raw, allowDecimal);
    if (parsed !== null) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    const parsed = parseNumericInput(draft, allowDecimal);
    if (parsed === null) {
      setDraft(String(value));
      return;
    }
    const clamped = clampNumberValue(parsed, min, max);
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  const handleDecrement = () => {
    const next = stepNumberValue(value, -step, min, max, allowDecimal);
    setDraft(String(next));
    onChange(next);
  };

  const handleIncrement = () => {
    const next = stepNumberValue(value, step, min, max, allowDecimal);
    setDraft(String(next));
    onChange(next);
  };

  const atMin = min !== undefined && value <= min;
  const atMax = max !== undefined && value >= max;
  const resolvedHelperText = error ?? helperText;

  return (
    <div className={['wtrack-number-input', className ?? ''].filter(Boolean).join(' ')}>
      <div className="wtrack-number-input__controls">
        {showSteppers ? (
          <IconButton
            aria-label={`Decrease ${ariaLabel ?? label}`}
            onClick={handleDecrement}
            disabled={disabled || atMin}
            size={size}
            className="wtrack-number-input__stepper"
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
        ) : null}

        <TextField
          id={id}
          label={label}
          value={draft}
          onChange={(event) => handleTextChange(event.target.value)}
          onBlur={handleBlur}
          size={size}
          disabled={disabled}
          error={Boolean(error)}
          className="wtrack-number-input__field"
          slotProps={{
            htmlInput: {
              inputMode: allowDecimal ? 'decimal' : 'numeric',
              'aria-label': ariaLabel ?? label,
              min,
              max,
              step,
            },
            input: unit
              ? {
                  endAdornment: <InputAdornment position="end">{unit}</InputAdornment>,
                }
              : undefined,
          }}
        />

        {showSteppers ? (
          <IconButton
            aria-label={`Increase ${ariaLabel ?? label}`}
            onClick={handleIncrement}
            disabled={disabled || atMax}
            size={size}
            className="wtrack-number-input__stepper"
          >
            <AddIcon fontSize="small" />
          </IconButton>
        ) : null}
      </div>

      {resolvedHelperText ? (
        <FormHelperText error={Boolean(error)} className="wtrack-number-input__helper">
          {resolvedHelperText}
        </FormHelperText>
      ) : null}
    </div>
  );
}
