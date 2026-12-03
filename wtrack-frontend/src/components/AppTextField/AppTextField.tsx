import { InputAdornment, MenuItem, TextField } from '@mui/material';
import { getTextFieldHelper, type AppTextFieldProps } from './AppTextField.ts';
import './AppTextField.css';

export function AppTextField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  helperText,
  error,
  multiline = false,
  rows,
  select = false,
  options,
  autoComplete,
  shrinkLabel,
  required = false,
  disabled = false,
  fullWidth = true,
  autoFocus = false,
  maxLength,
  startAdornment,
  endAdornment,
  className,
}: AppTextFieldProps) {
  return (
    <TextField
      id={id}
      label={label}
      type={select ? undefined : type}
      select={select}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      error={Boolean(error)}
      helperText={getTextFieldHelper(error, helperText)}
      multiline={multiline}
      rows={rows}
      autoComplete={autoComplete}
      required={required}
      disabled={disabled}
      fullWidth={fullWidth}
      autoFocus={autoFocus}
      className={['wtrack-app-textfield', className ?? ''].filter(Boolean).join(' ')}
      slotProps={{
        htmlInput: maxLength ? { maxLength } : undefined,
        inputLabel: shrinkLabel ? { shrink: true } : undefined,
        input:
          startAdornment || endAdornment
            ? {
                startAdornment: startAdornment ? (
                  <InputAdornment position="start">{startAdornment}</InputAdornment>
                ) : undefined,
                endAdornment: endAdornment ? (
                  <InputAdornment position="end">{endAdornment}</InputAdornment>
                ) : undefined,
              }
            : undefined,
      }}
    >
      {select && options
        ? options.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))
        : null}
    </TextField>
  );
}
