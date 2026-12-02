import { InputAdornment, TextField } from '@mui/material';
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
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      error={Boolean(error)}
      helperText={getTextFieldHelper(error, helperText)}
      multiline={multiline}
      rows={rows}
      required={required}
      disabled={disabled}
      fullWidth={fullWidth}
      autoFocus={autoFocus}
      className={['wtrack-app-textfield', className ?? ''].filter(Boolean).join(' ')}
      slotProps={{
        htmlInput: maxLength ? { maxLength } : undefined,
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
    />
  );
}
