import { useState } from 'react';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import RepeatIcon from '@mui/icons-material/Repeat';
import RestaurantIcon from '@mui/icons-material/Restaurant';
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
import { AppEmptyState } from '../../components/index.ts';
import { useAppTheme } from '../../context/ThemeContext/ThemeContext.ts';
import { SplitHubPage } from '../../features/split/pages/SplitHubPage/SplitHubPage.tsx';
import { TodayPage } from '../../features/today/pages/TodayPage/TodayPage.tsx';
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
  initialTab = 'today',
  todayDateKey,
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

  const handleCycleTheme = () => {
    setThemePreference(getNextThemePreference(preference));
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'today':
        return (
          <TodayPage
            dateKey={todayDateKey}
            database={database}
            onNavigateToSplit={() => setActiveTab('split')}
          />
        );
      case 'split':
        return <SplitHubPage database={database} todayDateKey={todayDateKey} />;
      case 'meals':
        return (
          <section className="page-container" aria-label="Meals">
            <AppEmptyState
              icon={<RestaurantIcon />}
              title="Meals"
              description="Meal plans and nutrition tracking will be built in a future phase."
            />
          </section>
        );
      case 'you':
        return (
          <section className="page-container" aria-label="You">
            <AppEmptyState
              icon={<AccountCircleIcon />}
              title="You"
              description="Personal profile, trends, and preferences will be built in a future phase. All workout data is stored locally on your device."
            />
          </section>
        );
    }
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

          <Tabs
            value={activeTab}
            onChange={(_event, next: ActiveTab) => setActiveTab(next)}
            aria-label="Primary navigation"
          >
            <Tab
              value="today"
              label="Today"
              icon={<FitnessCenterIcon fontSize="small" />}
              iconPosition="start"
            />
            <Tab
              value="split"
              label="Split"
              icon={<RepeatIcon fontSize="small" />}
              iconPosition="start"
            />
            <Tab
              value="meals"
              label="Meals"
              icon={<RestaurantIcon fontSize="small" />}
              iconPosition="start"
            />
            <Tab
              value="you"
              label="You"
              icon={<AccountCircleIcon fontSize="small" />}
              iconPosition="start"
            />
          </Tabs>

          <Tooltip title={themeTooltip}>
            <IconButton aria-label={themeTooltip} onClick={handleCycleTheme}>
              {renderThemeIcon()}
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <div className="wtrack-app-shell__mobile-top-utility">
        <Tooltip title={themeTooltip}>
          <IconButton
            aria-label={themeTooltip}
            onClick={handleCycleTheme}
            size="small"
            className="wtrack-app-shell__theme-pill"
          >
            {renderThemeIcon()}
          </IconButton>
        </Tooltip>
      </div>

      <Box component="main" aria-label={ariaLabel} className="wtrack-app-shell__main">
        {renderContent()}
      </Box>

      <div className="wtrack-app-shell__bottom-nav-wrap">
        <Paper elevation={0} className="wtrack-app-shell__bottom-nav">
          <BottomNavigation
            value={activeTab}
            onChange={(_event, next: ActiveTab) => setActiveTab(next)}
            showLabels
          >
            <BottomNavigationAction value="today" label="Today" icon={<FitnessCenterIcon />} />
            <BottomNavigationAction value="split" label="Split" icon={<RepeatIcon />} />
            <BottomNavigationAction value="meals" label="Meals" icon={<RestaurantIcon />} />
            <BottomNavigationAction value="you" label="You" icon={<AccountCircleIcon />} />
          </BottomNavigation>
        </Paper>
      </div>
    </Box>
  );
}
