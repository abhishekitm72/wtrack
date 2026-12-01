import { useState } from 'react';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import TodayIcon from '@mui/icons-material/Today';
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
        return <SplitHubPage database={database} />;
      case 'meals':
        return (
          <section className="page-container" aria-label="Meals">
            <AppEmptyState
              icon={<RestaurantMenuIcon />}
              title="Meals"
              description="Meal plans and nutrition tracking will be built in a future phase."
            />
          </section>
        );
      case 'you':
        return (
          <section className="page-container" aria-label="You">
            <AppEmptyState
              icon={<PersonOutlineIcon />}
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

          <div className="wtrack-app-shell__desktop-nav">
            <Tabs
              value={activeTab}
              onChange={(_event, next: ActiveTab) => setActiveTab(next)}
              aria-label="Primary navigation"
            >
              <Tab
                value="today"
                label="Today"
                icon={<TodayIcon fontSize="small" />}
                iconPosition="start"
              />
              <Tab
                value="split"
                label="Split"
                icon={<CalendarMonthIcon fontSize="small" />}
                iconPosition="start"
              />
              <Tab
                value="meals"
                label="Meals"
                icon={<RestaurantMenuIcon fontSize="small" />}
                iconPosition="start"
              />
              <Tab
                value="you"
                label="You"
                icon={<PersonOutlineIcon fontSize="small" />}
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
        {renderContent()}
      </Box>

      <Paper elevation={0} className="wtrack-app-shell__bottom-nav">
        <BottomNavigation
          value={activeTab}
          onChange={(_event, next: ActiveTab) => setActiveTab(next)}
          showLabels
        >
          <BottomNavigationAction value="today" label="Today" icon={<TodayIcon />} />
          <BottomNavigationAction value="split" label="Split" icon={<CalendarMonthIcon />} />
          <BottomNavigationAction value="meals" label="Meals" icon={<RestaurantMenuIcon />} />
          <BottomNavigationAction value="you" label="You" icon={<PersonOutlineIcon />} />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
