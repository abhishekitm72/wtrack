import { useState } from 'react';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import InsightsIcon from '@mui/icons-material/Insights';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import RepeatIcon from '@mui/icons-material/Repeat';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  IconButton,
  Paper,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { useAppTheme } from '../../context/ThemeContext/ThemeContext.ts';
import { MealsHubPage } from '../../features/meals/pages/MealsHubPage/MealsHubPage.tsx';
import { SplitHubPage } from '../../features/split/pages/SplitHubPage/SplitHubPage.tsx';
import { TodayPage } from '../../features/today/pages/TodayPage/TodayPage.tsx';
import { YouPage } from '../../features/you/pages/YouPage/YouPage.tsx';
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
            onNavigateToMeals={() => setActiveTab('meals')}
          />
        );
      case 'split':
        return <SplitHubPage database={database} todayDateKey={todayDateKey} />;
      case 'meals':
        return <MealsHubPage database={database} />;
      case 'you':
        return <YouPage database={database} todayDateKey={todayDateKey} />;
    }
  };

  return (
    <Box className="wtrack-app-shell">
      {/* Mobile Compact Sticky Top Bar (< 600px only) */}
      <header className="wtrack-app-shell__mobile-topbar">
        <div className="wtrack-app-shell__mobile-brand">
          <img
            src="/icons/favicons/favicon-32x32.png"
            alt=""
            className="wtrack-app-shell__mobile-logo"
          />
          <Typography variant="h4" component="span">
            wtrack
          </Typography>
        </div>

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
      </header>

      {/* Tablet Top Bar (600-959px) & Desktop Left Sidebar Rail (>= 960px) */}
      <aside className="wtrack-app-shell__sidebar" aria-label="Application navigation">
        <div className="wtrack-app-shell__sidebar-inner">
          <div className="wtrack-app-shell__brand">
            <img
              src="/icons/favicons/favicon-32x32.png"
              alt=""
              className="wtrack-app-shell__logo"
            />
            <div className="wtrack-app-shell__brand-text">
              <Typography variant="h4" component="span">
                wtrack
              </Typography>
              <span className="wtrack-app-shell__brand-sub">Offline Training</span>
            </div>
          </div>

          <Tabs
            value={activeTab}
            onChange={(_event, next: ActiveTab) => setActiveTab(next)}
            aria-label="Primary navigation"
            className="wtrack-app-shell__nav-tabs"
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
              label="Trends"
              icon={<InsightsIcon fontSize="small" />}
              iconPosition="start"
            />
          </Tabs>

          <div className="wtrack-app-shell__sidebar-footer">
            <span className="wtrack-app-shell__theme-label">{themeTooltip}</span>
            <Tooltip title={themeTooltip}>
              <IconButton
                aria-label={themeTooltip}
                onClick={handleCycleTheme}
                size="small"
                className="wtrack-app-shell__theme-desktop"
              >
                {renderThemeIcon()}
              </IconButton>
            </Tooltip>
          </div>
        </div>
      </aside>

      <Box component="main" aria-label={ariaLabel} className="wtrack-app-shell__main">
        {renderContent()}
      </Box>

      {/* Mobile Floating Glass Bottom Navigation (< 600px only) */}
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
            <BottomNavigationAction value="you" label="Trends" icon={<InsightsIcon />} />
          </BottomNavigation>
        </Paper>
      </div>
    </Box>
  );
}
