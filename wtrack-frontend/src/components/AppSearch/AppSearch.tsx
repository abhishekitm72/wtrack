import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import { hasSearchQuery, type AppSearchProps } from './AppSearch.ts';
import './AppSearch.css';

export function AppSearch({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  disabled = false,
  className,
}: AppSearchProps) {
  return (
    <TextField
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      disabled={disabled}
      fullWidth
      size="small"
      className={['wtrack-app-search', className ?? ''].filter(Boolean).join(' ')}
      slotProps={{
        htmlInput: {
          'aria-label': ariaLabel,
        },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" color="action" />
            </InputAdornment>
          ),
          endAdornment: hasSearchQuery(value) ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                aria-label="Clear search"
                onClick={() => onChange('')}
                edge="end"
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      }}
    />
  );
}
