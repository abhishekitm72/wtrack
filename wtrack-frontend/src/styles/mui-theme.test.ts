import { describe, expect, it } from 'vitest';
import { DESIGN_TOKENS, THEME_PALETTES, createAppTheme } from './mui-theme.ts';

describe('createAppTheme', () => {
  it('builds a light MUI theme synchronized with wtrack light palette tokens', () => {
    const theme = createAppTheme('light');

    expect(theme.palette.mode).toBe('light');
    expect(theme.palette.primary.main).toBe(THEME_PALETTES.light.primary);
    expect(theme.palette.secondary.main).toBe(THEME_PALETTES.light.secondary);
    expect(theme.palette.background.default).toBe(THEME_PALETTES.light.bg);
    expect(theme.palette.background.paper).toBe(THEME_PALETTES.light.surface);
    expect(theme.palette.text.primary).toBe(THEME_PALETTES.light.textPrimary);
    expect(theme.shape.borderRadius).toBe(DESIGN_TOKENS.radius.md);
  });

  it('builds a dark MUI theme synchronized with wtrack dark palette tokens', () => {
    const theme = createAppTheme('dark');

    expect(theme.palette.mode).toBe('dark');
    expect(theme.palette.primary.main).toBe(THEME_PALETTES.dark.primary);
    expect(theme.palette.background.default).toBe(THEME_PALETTES.dark.bg);
    expect(theme.palette.background.paper).toBe(THEME_PALETTES.dark.surface);
    expect(theme.palette.text.primary).toBe(THEME_PALETTES.dark.textPrimary);
  });
});
