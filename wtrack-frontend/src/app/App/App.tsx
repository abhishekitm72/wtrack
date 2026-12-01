import { Box } from '@mui/material';
import { DEFAULT_APP_ARIA_LABEL, type AppProps } from './App.ts';
import './App.css';

export default function App({ ariaLabel = DEFAULT_APP_ARIA_LABEL }: AppProps) {
  return (
    <Box
      component="main"
      aria-label={ariaLabel}
      className="wtrack-app-shell"
    />
  );
}
