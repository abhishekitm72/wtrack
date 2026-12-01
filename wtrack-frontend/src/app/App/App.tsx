import { useState } from 'react';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import {
  AppBar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  IconButton,
  Paper,
  Tab,
  Tabs,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { useAppTheme } from '../../context/ThemeContext/ThemeContext.ts';
import { ExerciseLibraryPage } from '../../features/exercises/pages/ExerciseLibraryPage/ExerciseLibraryPage.tsx';
import { SplitPage } from '../../features/split/pages/SplitPage/SplitPage.tsx';
import {
  DEFAULT_APP_ARIA_LABEL,
  getNextThemePreference,
  getThemePreferenceLabel,
  type ActiveTab,
  type AppProps,
} from './App.ts';
import './App.css';

export default function App({
  ariaLabel = DEFAULT_APP_ARIA_LABEL,
  initialTab = 'split',
  database,
}: AppProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);
  const { preference, setThemePreference } = useAppTheme();

  const themeTooltip = getThemePreferenceLabel(preference);

  const renderThemeIcon = () => {
    if (preference === 'dark') return <DarkModeOutlinedIcon fontSize="small" />;
    if (preference === 'light') return <LightModeOutlinedIcon fontSize="small" />;
    return <SettingsBrightnessOutlinedIcon fontSize="small" />;
  };

  return (
    <Box className="wtrack-app-shell">
      <AppBar position="sticky" className="wtrack-app-shell__header">
        <Toolbar className="wtrack-app-shell__toolbar">
          <div className="wtrack-app-shell__brand">
            <img
              src="/icons/favicons/favicon-32x32.png"
              alt=""
              className="wtrack-app-shell__logo"
            />
            <Typography variant="h4" component="span">
              wtrack
            </Typography>
          </div>

          <div className="wtrack-app-shell__desktop-nav">
            <Tabs
              value={activeTab}
              onChange={(_event, next: ActiveTab) => setActiveTab(next)}
              aria-label="Primary navigation"
            >
              <Tab
                value="split"
                label="Split"
                icon={<CalendarMonthIcon fontSize="small" />}
                iconPosition="start"
              />
              <Tab
                value="exercises"
                label="Exercises"
                icon={<FitnessCenterIcon fontSize="small" />}
                iconPosition="start"
              />
            </Tabs>
          </div>

          <Tooltip title={themeTooltip}>
            <IconButton
              aria-label={themeTooltip}
              onClick={() => setThemePreference(getNextThemePreference(preference))}
            >
              {renderThemeIcon()}
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Box component="main" aria-label={ariaLabel} className="wtrack-app-shell__main">
        {activeTab === 'split' ? (
          <SplitPage database={database} />
        ) : (
          <ExerciseLibraryPage database={database} />
        )}
      </Box>

      <Paper elevation={0} className="wtrack-app-shell__bottom-nav">
        <BottomNavigation
          value={activeTab}
          onChange={(_event, next: ActiveTab) => setActiveTab(next)}
          showLabels
        >
          <BottomNavigationAction
            value="split"
            label="Split"
            icon={<CalendarMonthIcon />}
          />
          <BottomNavigationAction
            value="exercises"
            label="Exercises"
            icon={<FitnessCenterIcon />}
          />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
