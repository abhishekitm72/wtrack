import { FormControl, FormHelperText, InputLabel, MenuItem, Select } from '@mui/material';
import { getSelectLabelId, type AppSelectProps } from './AppSelect.ts';
import './AppSelect.css';

export function AppSelect<T extends string = string>({
  id,
  label,
  value,
  options,
  onChange,
  helperText,
  error,
  disabled = false,
  fullWidth = true,
  className,
}: AppSelectProps<T>) {
  const labelId = getSelectLabelId(id);
  const message = error ?? helperText;

  return (
    <FormControl
      fullWidth={fullWidth}
      disabled={disabled}
      error={Boolean(error)}
      className={['wtrack-app-select', className ?? ''].filter(Boolean).join(' ')}
    >
      <InputLabel id={labelId}>{label}</InputLabel>
      <Select
        labelId={labelId}
        id={id}
        value={value}
        label={label}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      {message ? <FormHelperText>{message}</FormHelperText> : null}
    </FormControl>
  );
}
