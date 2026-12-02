import { createTheme, type Theme } from '@mui/material/styles';

export type ResolvedThemeMode = 'light' | 'dark';
export type ThemePreference = ResolvedThemeMode | 'system';

export interface PaletteTokens {
  bg: string;
  bgSubtle: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  border: string;
  borderStrong: string;
  divider: string;
  primary: string;
  primaryHover: string;
  primaryActive: string;
  primarySubtle: string;
  onPrimary: string;
  secondary: string;
  secondaryHover: string;
  secondarySubtle: string;
  onSecondary: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

/**
 * Palette tokens synchronized 1:1 with `src/styles/themes.css`.
 */
export const THEME_PALETTES: Record<ResolvedThemeMode, PaletteTokens> = {
  light: {
    bg: '#f5f6f8',
    bgSubtle: '#eef1f4',
    surface: '#ffffff',
    surfaceElevated: '#ffffff',
    surfaceHover: '#f2f4f7',
    textPrimary: '#161b22',
    textSecondary: '#646c77',
    textMuted: '#8b949e',
    textInverse: '#ffffff',
    border: '#e6e9ee',
    borderStrong: '#d3d8e0',
    divider: '#eceff3',
    primary: '#a9583f',
    primaryHover: '#914933',
    primaryActive: '#7a3c29',
    primarySubtle: '#f5eae6',
    onPrimary: '#ffffff',
    secondary: '#5a7184',
    secondaryHover: '#495d6e',
    secondarySubtle: '#eaf0f4',
    onSecondary: '#ffffff',
    success: '#2e7d52',
    warning: '#c27803',
    error: '#c43d3d',
    info: '#2d6fa3',
  },
  dark: {
    bg: '#0d1117',
    bgSubtle: '#1c222b',
    surface: '#161b22',
    surfaceElevated: '#1e252e',
    surfaceHover: '#242c37',
    textPrimary: '#f0f2f5',
    textSecondary: '#9ba3ae',
    textMuted: '#76808c',
    textInverse: '#161b22',
    border: '#2b323c',
    borderStrong: '#3d4654',
    divider: '#232a33',
    primary: '#c97358',
    primaryHover: '#d8866d',
    primaryActive: '#b66147',
    primarySubtle: 'rgba(201, 115, 88, 0.18)',
    onPrimary: '#ffffff',
    secondary: '#7c96ab',
    secondaryHover: '#90a9bd',
    secondarySubtle: 'rgba(124, 150, 171, 0.18)',
    onSecondary: '#0d1117',
    success: '#46a772',
    warning: '#e09f2d',
    error: '#e05c5c',
    info: '#5aa2dc',
  },
};

/**
 * Shared design tokens synchronized 1:1 with `src/styles/variables.css`.
 */
export const DESIGN_TOKENS = {
  fontFamily: '"Roboto", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    card: 20,
    xl: 24,
  },
  touchTargetMin: 44,
  smallButtonMinHeight: 36,
  breakpoints: {
    xs: 0,
    sm: 600,
    md: 900,
    lg: 1200,
    xl: 1536,
  },
} as const;

export function createAppTheme(mode: ResolvedThemeMode): Theme {
  const palette = THEME_PALETTES[mode];

  return createTheme({
    palette: {
      mode,
      primary: {
        main: palette.primary,
        dark: palette.primaryHover,
        contrastText: palette.onPrimary,
      },
      secondary: {
        main: palette.secondary,
        dark: palette.secondaryHover,
        contrastText: palette.onSecondary,
      },
      success: { main: palette.success },
      warning: { main: palette.warning },
      error: { main: palette.error },
      info: { main: palette.info },
      background: {
        default: palette.bg,
        paper: palette.surface,
      },
      text: {
        primary: palette.textPrimary,
        secondary: palette.textSecondary,
        disabled: palette.textMuted,
      },
      divider: palette.divider,
    },
    breakpoints: {
      values: DESIGN_TOKENS.breakpoints,
    },
    shape: {
      borderRadius: DESIGN_TOKENS.radius.md,
    },
    typography: {
      fontFamily: DESIGN_TOKENS.fontFamily,
      h1: { fontSize: '1.875rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.02em' },
      h2: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.015em' },
      h3: { fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.35 },
      h4: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.35 },
      body1: { fontSize: '1rem', lineHeight: 1.5 },
      body2: { fontSize: '0.875rem', lineHeight: 1.5 },
      caption: { fontSize: '0.75rem', lineHeight: 1.35 },
      button: { textTransform: 'none', fontWeight: 500 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: palette.bg,
            color: palette.textPrimary,
          },
        },
      },
      MuiAppBar: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            backgroundColor: palette.surface,
            color: palette.textPrimary,
            borderBottom: `1px solid ${palette.divider}`,
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            minHeight: DESIGN_TOKENS.touchTargetMin,
            borderRadius: DESIGN_TOKENS.radius.md,
            textTransform: 'none',
            fontWeight: 500,
          },
          sizeSmall: {
            minHeight: DESIGN_TOKENS.smallButtonMinHeight,
          },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            minWidth: DESIGN_TOKENS.touchTargetMin,
            minHeight: DESIGN_TOKENS.touchTargetMin,
          },
        },
      },
      MuiCard: {
        defaultProps: {
          variant: 'outlined',
        },
        styleOverrides: {
          root: {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            borderRadius: DESIGN_TOKENS.radius.card,
            backgroundImage: 'none',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: DESIGN_TOKENS.radius.lg,
            border: `1px solid ${palette.border}`,
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: palette.surface,
            borderColor: palette.border,
          },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          root: {
            fontSize: '1rem',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: DESIGN_TOKENS.radius.md,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: palette.border,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: palette.borderStrong,
            },
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 3,
            borderRadius: DESIGN_TOKENS.radius.xs,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: DESIGN_TOKENS.touchTargetMin,
            textTransform: 'none',
            fontWeight: 500,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: DESIGN_TOKENS.radius.sm,
            fontWeight: 500,
          },
        },
      },
    },
  });
}
