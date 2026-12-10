import { lazy, Suspense, useEffect, useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import InsightsIcon from '@mui/icons-material/Insights';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import RepeatIcon from '@mui/icons-material/Repeat';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import {
  Alert,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Snackbar,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { useAuth } from '../../context/AuthContext/AuthContext.ts';
import { getUserProfile, type UserProfile } from '../../database/index.ts';
import {
  getProfileInitials,
  type ProfileSection,
} from '../../features/profile/pages/ProfilePage/ProfilePage.ts';
import { TodayPage } from '../../features/today/pages/TodayPage/TodayPage.tsx';
import { subscribeToServiceWorkerUpdate } from '../../utils/registerServiceWorker.ts';
import {
  DEFAULT_APP_ARIA_LABEL,
  type ActiveTab,
  type AppProps,
} from './App.ts';
import './App.css';

const SplitHubPage = lazy(() =>
  import('../../features/split/pages/SplitHubPage/SplitHubPage.tsx').then((m) => ({
    default: m.SplitHubPage,
  })),
);
const MealsHubPage = lazy(() =>
  import('../../features/meals/pages/MealsHubPage/MealsHubPage.tsx').then((m) => ({
    default: m.MealsHubPage,
  })),
);
const YouPage = lazy(() =>
  import('../../features/you/pages/YouPage/YouPage.tsx').then((m) => ({
    default: m.YouPage,
  })),
);
const ProfilePage = lazy(() =>
  import('../../features/profile/pages/ProfilePage/ProfilePage.tsx').then((m) => ({
    default: m.ProfilePage,
  })),
);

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
  const [applySwUpdate, setApplySwUpdate] = useState<(() => void) | null>(null);
  const [swBannerDismissed, setSwBannerDismissed] = useState(false);
  const { lastSyncedAt, logout, syncError, syncing, syncNow } = useAuth();
  // The failure message the user closed; it stays closed until a sync succeeds
  const [dismissedSyncError, setDismissedSyncError] = useState<string | null>(null);

  useEffect(() => {
    setDismissedSyncError(null);
  }, [lastSyncedAt]);

  const updateNoticeOpen = Boolean(applySwUpdate) && !swBannerDismissed;
  // Not shown in development (npm run dev), where cloud sync is usually not set up
  const syncErrorOpen =
    !import.meta.env.DEV &&
    Boolean(syncError) &&
    syncError !== dismissedSyncError &&
    !updateNoticeOpen;

  useEffect(() => {
    return subscribeToServiceWorkerUpdate((applyUpdate) => {
      setApplySwUpdate(() => applyUpdate);
      setSwBannerDismissed(false);
    });
  }, []);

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
  }, [database, lastSyncedAt]);

  const profileInitials = profile ? getProfileInitials(profile.name) : '';
  const profileDisplayName = profile?.name.trim() || 'Profile';
  const profileSubtitle =
    profile?.email.trim() || profile?.mobileNumber.trim() || 'Details · Goals · BMI';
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
            src="/icons/favicons/icon-192.png"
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
              src="/icons/favicons/icon-192.png"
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

            <Tooltip title="Sign Out">
              <IconButton
                size="small"
                aria-label="Sign Out"
                onClick={() => void logout()}
                className="wtrack-app-shell__logout-btn"
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
        </div>
      </aside>

      <Box component="main" aria-label={ariaLabel} className="wtrack-app-shell__main">
        <Suspense
          fallback={
            <div
              className="wtrack-app-shell__tab-loading"
              role="status"
              aria-label="Loading view"
            >
              <CircularProgress size={28} />
            </div>
          }
        >
          {renderContent()}
        </Suspense>
      </Box>

      <Snackbar
        open={updateNoticeOpen}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        className="wtrack-app-shell__update-snackbar"
      >
        <Alert
          severity="info"
          variant="filled"
          action={
            <div className="wtrack-app-shell__update-actions">
              <Button
                color="inherit"
                size="small"
                onClick={() => applySwUpdate?.()}
              >
                Refresh
              </Button>
              <IconButton
                size="small"
                aria-label="Dismiss update notification"
                color="inherit"
                onClick={() => setSwBannerDismissed(true)}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </div>
          }
        >
          New version available
        </Alert>
      </Snackbar>

      <Snackbar
        open={syncErrorOpen}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        className="wtrack-app-shell__sync-error-snackbar"
      >
        <Alert
          severity="error"
          variant="filled"
          action={
            <div className="wtrack-app-shell__sync-error-actions">
              <Button
                color="inherit"
                size="small"
                disabled={syncing}
                onClick={() => void syncNow()}
              >
                Retry
              </Button>
              <IconButton
                size="small"
                aria-label="Dismiss sync error"
                color="inherit"
                onClick={() => setDismissedSyncError(syncError)}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </div>
          }
        >
          Sync failed. {syncError}
        </Alert>
      </Snackbar>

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
