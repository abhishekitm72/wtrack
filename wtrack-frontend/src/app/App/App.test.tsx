import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../context/ThemeContext/ThemeContext.tsx';
import App from './App.tsx';
import { DEFAULT_APP_ARIA_LABEL } from './App.ts';

describe('App', () => {
  it('renders the root shell inside AppThemeProvider with accessible landmark', () => {
    render(
      <AppThemeProvider>
        <App />
      </AppThemeProvider>,
    );

    const main = screen.getByRole('main', { name: DEFAULT_APP_ARIA_LABEL });
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass('wtrack-app-shell');
  });
});
