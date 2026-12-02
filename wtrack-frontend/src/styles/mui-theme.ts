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
    bg: '#f4f5f7',
    bgSubtle: '#eceff3',
    surface: '#ffffff',
    surfaceElevated: '#ffffff',
    surfaceHover: '#f7f8fa',
    textPrimary: '#11161d',
    textSecondary: '#5a6573',
    textMuted: '#84909e',
    textInverse: '#ffffff',
    border: '#e4e8ee',
    borderStrong: '#ced5df',
    divider: '#ebeef3',
    primary: '#b0553b',
    primaryHover: '#96452e',
    primaryActive: '#7e3824',
    primarySubtle: '#f8ece8',
    onPrimary: '#ffffff',
    secondary: '#4c6478',
    secondaryHover: '#3d5162',
    secondarySubtle: '#eaf0f5',
    onSecondary: '#ffffff',
    success: '#257a4e',
    warning: '#bf7404',
    error: '#c73a3a',
    info: '#296fa6',
  },
  dark: {
    bg: '#0b0e14',
    bgSubtle: '#1a212b',
    surface: '#131820',
    surfaceElevated: '#1b222c',
    surfaceHover: '#1e2632',
    textPrimary: '#f1f4f8',
    textSecondary: '#96a1ae',
    textMuted: '#707b89',
    textInverse: '#11161d',
    border: '#252d38',
    borderStrong: '#374150',
    divider: '#1f2630',
    primary: '#d6795c',
    primaryHover: '#e28b70',
    primaryActive: '#c0664a',
    primarySubtle: 'rgba(214, 121, 92, 0.16)',
    onPrimary: '#ffffff',
    secondary: '#809db5',
    secondaryHover: '#95b1c8',
    secondarySubtle: 'rgba(128, 157, 181, 0.16)',
    onSecondary: '#0b0e14',
    success: '#48ad78',
    warning: '#e6a432',
    error: '#e66060',
    info: '#5ea6e0',
  },
};

/**
 * Shared design tokens synchronized 1:1 with `src/styles/variables.css`.
 */
export const DESIGN_TOKENS = {
  fontFamily: '"Roboto", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif',
  radius: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    card: 22,
    xl: 26,
  },
  touchTargetMin: 44,
  smallButtonMinHeight: 38,
  breakpoints: {
    xs: 0,
    sm: 600,
    md: 960,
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
      h1: { fontSize: '1.875rem', fontWeight: 700, lineHeight: 1.18, letterSpacing: '-0.025em' },
      h2: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.02em' },
      h3: { fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.32, letterSpacing: '-0.01em' },
      h4: { fontSize: '1.0625rem', fontWeight: 600, lineHeight: 1.35 },
      body1: { fontSize: '1rem', lineHeight: 1.5 },
      body2: { fontSize: '0.875rem', lineHeight: 1.5 },
      caption: { fontSize: '0.75rem', lineHeight: 1.35 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: palette.bg,
            color: palette.textPrimary,
            overflowX: 'hidden',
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
            fontWeight: 600,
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
          sizeSmall: {
            minWidth: DESIGN_TOKENS.smallButtonMinHeight,
            minHeight: DESIGN_TOKENS.smallButtonMinHeight,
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
            borderRadius: DESIGN_TOKENS.radius.card,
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
            fontWeight: 600,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: DESIGN_TOKENS.radius.sm,
            fontWeight: 600,
          },
        },
      },
    },
  });
}
