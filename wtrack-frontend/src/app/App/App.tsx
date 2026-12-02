import { useEffect, useState } from 'react';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import InsightsIcon from '@mui/icons-material/Insights';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import RepeatIcon from '@mui/icons-material/Repeat';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Paper,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { getUserProfile, type UserProfile } from '../../database/index.ts';
import { MealsHubPage } from '../../features/meals/pages/MealsHubPage/MealsHubPage.tsx';
import {
  getProfileInitials,
  type ProfileSection,
} from '../../features/profile/pages/ProfilePage/ProfilePage.ts';
import { ProfilePage } from '../../features/profile/pages/ProfilePage/ProfilePage.tsx';
import { SplitHubPage } from '../../features/split/pages/SplitHubPage/SplitHubPage.tsx';
import { TodayPage } from '../../features/today/pages/TodayPage/TodayPage.tsx';
import { YouPage } from '../../features/you/pages/YouPage/YouPage.tsx';
import {
  DEFAULT_APP_ARIA_LABEL,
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
  const [lastMainTab, setLastMainTab] = useState<Exclude<ActiveTab, 'profile'>>(
    initialTab === 'profile' ? 'today' : initialTab,
  );
  const [profileInitialSection, setProfileInitialSection] = useState<ProfileSection | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const handleSelectTab = (next: ActiveTab, profileSection: ProfileSection | null = null) => {
    if (next !== 'profile') {
      setLastMainTab(next);
    }
    setProfileInitialSection(profileSection);
    setActiveTab(next);
  };

  useEffect(() => {
    let active = true;
    void getUserProfile(database)
      .then((loaded) => {
        if (active) setProfile(loaded);
      })
      .catch(() => {
        // Non-blocking profile preview load
      });
    return () => {
      active = false;
    };
  }, [database]);

  const profileInitials = profile ? getProfileInitials(profile.name) : '';
  const profileDisplayName = profile?.name.trim() || 'Profile';
  const profileSubtitle =
    profile?.email.trim() || profile?.mobileNumber.trim() || 'Details · Goals · Apple';
  const isProfileActive = activeTab === 'profile';

  const renderContent = () => {
    switch (activeTab) {
      case 'today':
        return (
          <TodayPage
            dateKey={todayDateKey}
            database={database}
            onNavigateToSplit={() => handleSelectTab('split')}
            onNavigateToMeals={() => handleSelectTab('meals')}
          />
        );
      case 'split':
        return (
          <SplitHubPage
            database={database}
            todayDateKey={todayDateKey}
            onNavigateToGoals={() => handleSelectTab('profile', 'goals')}
          />
        );
      case 'meals':
        return <MealsHubPage database={database} />;
      case 'you':
        return <YouPage database={database} todayDateKey={todayDateKey} />;
      case 'profile':
        return (
          <ProfilePage
            database={database}
            initialSection={profileInitialSection}
            onProfileUpdated={setProfile}
            onBack={() => handleSelectTab(lastMainTab)}
          />
        );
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

        <Tooltip title="Profile">
          <button
            type="button"
            aria-label="Profile"
            aria-current={isProfileActive ? 'page' : undefined}
            onClick={() => handleSelectTab('profile')}
            className={[
              'wtrack-app-shell__profile-pill',
              isProfileActive ? 'wtrack-app-shell__profile-pill--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="wtrack-app-shell__profile-avatar" aria-hidden="true">
              {profileInitials || <PersonOutlinedIcon fontSize="small" />}
            </span>
          </button>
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
            value={isProfileActive ? false : activeTab}
            onChange={(_event, next: ActiveTab) => handleSelectTab(next)}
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
            <Tooltip title="Profile">
              <button
                type="button"
                aria-label="Profile"
                aria-current={isProfileActive ? 'page' : undefined}
                onClick={() => handleSelectTab('profile')}
                className={[
                  'wtrack-app-shell__profile-trigger',
                  isProfileActive ? 'wtrack-app-shell__profile-trigger--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="wtrack-app-shell__profile-avatar" aria-hidden="true">
                  {profileInitials || <PersonOutlinedIcon fontSize="small" />}
                </span>
                <span className="wtrack-app-shell__profile-copy">
                  <span className="wtrack-app-shell__profile-name">{profileDisplayName}</span>
                  <span className="wtrack-app-shell__profile-sub">{profileSubtitle}</span>
                </span>
              </button>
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
            value={isProfileActive ? '' : activeTab}
            onChange={(_event, next: ActiveTab) => handleSelectTab(next)}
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
