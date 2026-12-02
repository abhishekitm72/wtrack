import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import SyncIcon from '@mui/icons-material/Sync';
import WatchOutlinedIcon from '@mui/icons-material/WatchOutlined';
import {
  Alert,
  Button,
  CircularProgress,
  Switch,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppNumberInput,
  AppTextField,
} from '../../../../components/index.ts';
import {
  MAX_CALORIE_GOAL,
  MAX_MACRO_GOAL_G,
  MIN_NUTRITION_GOAL,
} from '../../../../constants/nutrition.constants.ts';
import {
  MAX_APPLE_DEVICE_NAME_LENGTH,
  MAX_PROFILE_EMAIL_LENGTH,
  MAX_PROFILE_MOBILE_LENGTH,
  MAX_PROFILE_NAME_LENGTH,
} from '../../../../constants/profile.constants.ts';
import { useAppTheme } from '../../../../context/ThemeContext/ThemeContext.ts';
import type { ThemePreference } from '../../../../styles/mui-theme.ts';
import { calculateCaloriesFromMacros } from '../../../meals/services/nutrition.service.ts';
import { useProfile } from '../../hooks/useProfile.ts';
import {
  formatSyncTimestamp,
  getProfileInitials,
  parseOptionalInteger,
  parseOptionalNumber,
  PROFILE_SECTION_TITLES,
  type ProfilePageProps,
  type ProfileSection,
} from './ProfilePage.ts';
import './ProfilePage.css';

interface MenuEntry {
  id: ProfileSection;
  label: string;
  hint?: string;
  icon: ReactNode;
  connected?: boolean;
}

export function ProfilePage({ database, onProfileUpdated, onBack }: ProfilePageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const {
    snapshot,
    loading,
    error,
    saveDetails,
    saveMealGoals,
    saveBodyGoals,
    saveAppleSettings,
  } = useProfile(database, onProfileUpdated);

  const { preference, resolvedMode, setThemePreference } = useAppTheme();

  const [activeSection, setActiveSection] = useState<ProfileSection | null>(null);

  // User Details state
  const [nameInput, setNameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsFeedback, setDetailsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Goals state (Meals + Body Stats)
  const [caloriesGoal, setCaloriesGoal] = useState(snapshot.nutritionGoals.calories);
  const [proteinGoal, setProteinGoal] = useState(snapshot.nutritionGoals.proteinGrams);
  const [carbsGoal, setCarbsGoal] = useState(snapshot.nutritionGoals.carbsGrams);
  const [fatGoal, setFatGoal] = useState(snapshot.nutritionGoals.fatGrams);
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [targetBodyFatInput, setTargetBodyFatInput] = useState('');
  const [targetWaistInput, setTargetWaistInput] = useState('');
  const [targetChestInput, setTargetChestInput] = useState('');
  const [targetArmInput, setTargetArmInput] = useState('');
  const [targetThighInput, setTargetThighInput] = useState('');
  const [savingGoals, setSavingGoals] = useState(false);
  const [goalsFeedback, setGoalsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Apple Watch & Fitness state
  const [deviceNameInput, setDeviceNameInput] = useState('Apple Watch');
  const [appleBusy, setAppleBusy] = useState(false);
  const [appleFeedback, setAppleFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setNameInput(snapshot.profile.name);
    setAgeInput(snapshot.profile.age !== null ? String(snapshot.profile.age) : '');
    setMobileInput(snapshot.profile.mobileNumber);
    setEmailInput(snapshot.profile.email);
  }, [snapshot.profile]);

  useEffect(() => {
    setCaloriesGoal(snapshot.nutritionGoals.calories);
    setProteinGoal(snapshot.nutritionGoals.proteinGrams);
    setCarbsGoal(snapshot.nutritionGoals.carbsGrams);
    setFatGoal(snapshot.nutritionGoals.fatGrams);
  }, [snapshot.nutritionGoals]);

  useEffect(() => {
    const g = snapshot.bodyStatsGoals;
    setTargetWeightInput(g.targetWeightKg !== null ? String(g.targetWeightKg) : '');
    setTargetBodyFatInput(g.targetBodyFatPercent !== null ? String(g.targetBodyFatPercent) : '');
    setTargetWaistInput(g.targetWaistCm !== null ? String(g.targetWaistCm) : '');
    setTargetChestInput(g.targetChestCm !== null ? String(g.targetChestCm) : '');
    setTargetArmInput(g.targetArmCm !== null ? String(g.targetArmCm) : '');
    setTargetThighInput(g.targetThighCm !== null ? String(g.targetThighCm) : '');
  }, [snapshot.bodyStatsGoals]);

  useEffect(() => {
    setDeviceNameInput(snapshot.appleIntegration.deviceName);
  }, [snapshot.appleIntegration.deviceName]);

  const handleOpenSection = (section: ProfileSection) => {
    setActiveSection(section);
    setDetailsFeedback(null);
    setGoalsFeedback(null);
    setAppleFeedback(null);
  };

  const handleSaveDetails = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingDetails(true);
    setDetailsFeedback(null);
    try {
      const parsedAge = parseOptionalInteger(ageInput);
      if (parsedAge !== null && Number.isNaN(parsedAge)) {
        throw new Error('Age must be a whole number.');
      }
      await saveDetails({
        name: nameInput,
        age: parsedAge,
        mobileNumber: mobileInput,
        email: emailInput,
      });
      setDetailsFeedback({ severity: 'success', message: 'User details saved.' });
    } catch (err) {
      setDetailsFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save user details.',
      });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleSaveGoals = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingGoals(true);
    setGoalsFeedback(null);
    try {
      await saveMealGoals({
        calories: caloriesGoal,
        proteinGrams: proteinGoal,
        carbsGrams: carbsGoal,
        fatGrams: fatGoal,
      });
      await saveBodyGoals({
        targetWeightKg: parseOptionalNumber(targetWeightInput),
        targetBodyFatPercent: parseOptionalNumber(targetBodyFatInput),
        targetWaistCm: parseOptionalNumber(targetWaistInput),
        targetChestCm: parseOptionalNumber(targetChestInput),
        targetArmCm: parseOptionalNumber(targetArmInput),
        targetThighCm: parseOptionalNumber(targetThighInput),
      });
      setGoalsFeedback({ severity: 'success', message: 'Meal & body stats goals saved.' });
    } catch (err) {
      setGoalsFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save goals.',
      });
    } finally {
      setSavingGoals(false);
    }
  };

  const handleUpdateApple = async (
    patch: Parameters<typeof saveAppleSettings>[0],
    successMessage?: string,
  ) => {
    setAppleBusy(true);
    setAppleFeedback(null);
    try {
      await saveAppleSettings(patch);
      if (successMessage) {
        setAppleFeedback({ severity: 'success', message: successMessage });
      }
    } catch (err) {
      setAppleFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to update Apple integration.',
      });
    } finally {
      setAppleBusy(false);
    }
  };

  const initials = getProfileInitials(snapshot.profile.name);
  const apple = snapshot.appleIntegration;
  const macroEstimatedCalories = calculateCaloriesFromMacros(proteinGoal, carbsGoal, fatGoal);

  const primaryMenuItems: MenuEntry[] = [
    {
      id: 'user-details',
      label: 'User Details',
      icon: <PersonOutlineIcon fontSize="small" />,
    },
    {
      id: 'goals',
      label: 'Goals',
      icon: <FlagOutlinedIcon fontSize="small" />,
    },
    {
      id: 'appearance',
      label: 'Appearance',
      hint: preference === 'system' ? `System (${resolvedMode})` : preference === 'dark' ? 'Dark' : 'Light',
      icon: <PaletteOutlinedIcon fontSize="small" />,
    },
  ];

  const integrationMenuItems: MenuEntry[] = [
    {
      id: 'apple-watch',
      label: 'Apple Watch',
      hint: apple.appleWatchConnected ? apple.deviceName : undefined,
      icon: <WatchOutlinedIcon fontSize="small" />,
      connected: apple.appleWatchConnected,
    },
    {
      id: 'apple-fitness',
      label: 'Apple Fitness & Health',
      hint: apple.appleFitnessConnected ? 'Connected' : undefined,
      icon: <FavoriteBorderOutlinedIcon fontSize="small" />,
      connected: apple.appleFitnessConnected,
    },
  ];

  const displayedDetailSection: ProfileSection | null = isDesktop
    ? activeSection ?? 'user-details'
    : activeSection;

  const showMenuPane = isDesktop || activeSection === null;
  const showDetailPane = isDesktop || activeSection !== null;

  const themeOptions: Array<{
    value: ThemePreference;
    title: string;
    description: string;
    icon: ReactNode;
  }> = [
    {
      value: 'light',
      title: 'Light',
      description: 'Clean warm light surface for bright daytime sessions.',
      icon: <LightModeOutlinedIcon fontSize="small" />,
    },
    {
      value: 'dark',
      title: 'Dark',
      description: 'Low-glare dark canvas for gym floors and evening logging.',
      icon: <DarkModeOutlinedIcon fontSize="small" />,
    },
    {
      value: 'system',
      title: 'System',
      description: `Follows your device theme (currently ${resolvedMode}).`,
      icon: <SettingsBrightnessOutlinedIcon fontSize="small" />,
    },
  ];

  const renderMenuButton = (item: MenuEntry) => {
    const isActive = isDesktop && displayedDetailSection === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleOpenSection(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={[
          'wtrack-profile__menu-item',
          isActive ? 'wtrack-profile__menu-item--active' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <span className="wtrack-profile__menu-item-left">
          <span className="wtrack-profile__menu-item-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span className="wtrack-profile__menu-item-copy">
            <span className="wtrack-profile__menu-item-label">{item.label}</span>
            {item.hint ? (
              <span className="wtrack-profile__menu-item-hint">{item.hint}</span>
            ) : null}
          </span>
        </span>

        <span className="wtrack-profile__menu-item-right" aria-hidden="true">
          {item.connected ? <span className="wtrack-profile__status-dot" /> : null}
          <span className="wtrack-profile__arrow-circle">
            <ArrowForwardIcon fontSize="small" />
          </span>
        </span>
      </button>
    );
  };

  const renderDetailContent = (section: ProfileSection) => {
    switch (section) {
      case 'user-details':
        return (
          <form
            className="wtrack-profile__form"
            onSubmit={(event) => void handleSaveDetails(event)}
            noValidate
          >
            <div className="wtrack-profile__detail-intro">
              <div className="wtrack-profile__detail-emblem" aria-hidden="true">
                <PersonOutlineIcon fontSize="large" />
              </div>
              <h2 className="wtrack-profile__detail-heading">Personal Details</h2>
              <p className="wtrack-profile__detail-sub">
                Keep your name, age, mobile number, and email updated on this device.
              </p>
            </div>

            {detailsFeedback ? (
              <Alert severity={detailsFeedback.severity}>{detailsFeedback.message}</Alert>
            ) : null}

            <div className="wtrack-profile__soft-panel">
              <div className="wtrack-profile__field-grid">
                <AppTextField
                  id="profile-name"
                  label="Full Name"
                  value={nameInput}
                  onChange={(next) => {
                    setNameInput(next);
                    setDetailsFeedback(null);
                  }}
                  placeholder="e.g., Alex Morgan"
                  maxLength={MAX_PROFILE_NAME_LENGTH}
                  disabled={savingDetails}
                />

                <AppTextField
                  id="profile-age"
                  label="Age"
                  type="number"
                  value={ageInput}
                  onChange={(next) => {
                    setAgeInput(next);
                    setDetailsFeedback(null);
                  }}
                  placeholder="e.g., 28"
                  disabled={savingDetails}
                />

                <AppTextField
                  id="profile-mobile"
                  label="Mobile Number"
                  type="tel"
                  value={mobileInput}
                  onChange={(next) => {
                    setMobileInput(next);
                    setDetailsFeedback(null);
                  }}
                  placeholder="e.g., +91 98765 43210"
                  maxLength={MAX_PROFILE_MOBILE_LENGTH}
                  disabled={savingDetails}
                />

                <AppTextField
                  id="profile-email"
                  label="Email"
                  type="email"
                  value={emailInput}
                  onChange={(next) => {
                    setEmailInput(next);
                    setDetailsFeedback(null);
                  }}
                  placeholder="e.g., alex@example.com"
                  maxLength={MAX_PROFILE_EMAIL_LENGTH}
                  disabled={savingDetails}
                />
              </div>
            </div>

            <div className="wtrack-profile__pill-cta-wrap">
              <AppButton
                type="submit"
                label="Save Details"
                loading={savingDetails}
                className="wtrack-profile__pill-cta"
              />
            </div>
          </form>
        );

      case 'goals':
        return (
          <form
            className="wtrack-profile__form"
            onSubmit={(event) => void handleSaveGoals(event)}
            noValidate
          >
            <div className="wtrack-profile__detail-intro">
              <div className="wtrack-profile__detail-emblem" aria-hidden="true">
                <FlagOutlinedIcon fontSize="large" />
              </div>
              <h2 className="wtrack-profile__detail-heading">Daily &amp; Body Goals</h2>
              <p className="wtrack-profile__detail-sub">
                Define your daily calories, macros, and body measurement targets.
              </p>
            </div>

            {goalsFeedback ? (
              <Alert severity={goalsFeedback.severity}>{goalsFeedback.message}</Alert>
            ) : null}

            <div className="wtrack-profile__soft-panel">
              <div className="wtrack-profile__panel-header">
                <span className="wtrack-profile__panel-eyebrow">Meal &amp; Nutrition Goals</span>
              </div>

              <div className="wtrack-profile__field-grid">
                <AppNumberInput
                  id="profile-goal-calories"
                  label="Total Calories"
                  value={caloriesGoal}
                  onChange={(next) => {
                    setCaloriesGoal(next);
                    setGoalsFeedback(null);
                  }}
                  min={MIN_NUTRITION_GOAL}
                  max={MAX_CALORIE_GOAL}
                  step={50}
                  unit="kcal"
                  disabled={savingGoals}
                />
                <AppNumberInput
                  id="profile-goal-protein"
                  label="Protein"
                  value={proteinGoal}
                  onChange={(next) => {
                    setProteinGoal(next);
                    setGoalsFeedback(null);
                  }}
                  min={MIN_NUTRITION_GOAL}
                  max={MAX_MACRO_GOAL_G}
                  step={5}
                  unit="g"
                  disabled={savingGoals}
                />
                <AppNumberInput
                  id="profile-goal-carbs"
                  label="Carbs"
                  value={carbsGoal}
                  onChange={(next) => {
                    setCarbsGoal(next);
                    setGoalsFeedback(null);
                  }}
                  min={MIN_NUTRITION_GOAL}
                  max={MAX_MACRO_GOAL_G}
                  step={5}
                  unit="g"
                  disabled={savingGoals}
                />
                <AppNumberInput
                  id="profile-goal-fat"
                  label="Fats"
                  value={fatGoal}
                  onChange={(next) => {
                    setFatGoal(next);
                    setGoalsFeedback(null);
                  }}
                  min={MIN_NUTRITION_GOAL}
                  max={MAX_MACRO_GOAL_G}
                  step={5}
                  unit="g"
                  disabled={savingGoals}
                />
              </div>

              <div className="wtrack-profile__calc-bar">
                <Typography variant="caption">
                  Macro total: <strong>{macroEstimatedCalories} kcal</strong> (4P + 4C + 9F)
                </Typography>
                <Button
                  size="small"
                  startIcon={<CalculateOutlinedIcon fontSize="small" />}
                  onClick={() => setCaloriesGoal(macroEstimatedCalories)}
                  disabled={savingGoals}
                >
                  Calc from Macros
                </Button>
              </div>
            </div>

            <div className="wtrack-profile__soft-panel">
              <div className="wtrack-profile__panel-header">
                <span className="wtrack-profile__panel-eyebrow">Body Stats Goals</span>
              </div>

              <div className="wtrack-profile__field-grid">
                <AppTextField
                  id="profile-goal-weight"
                  label="Target Weight (kg)"
                  type="number"
                  value={targetWeightInput}
                  onChange={(next) => {
                    setTargetWeightInput(next);
                    setGoalsFeedback(null);
                  }}
                  placeholder="e.g., 72.0"
                  disabled={savingGoals}
                />
                <AppTextField
                  id="profile-goal-bodyfat"
                  label="Target Body Fat (%)"
                  type="number"
                  value={targetBodyFatInput}
                  onChange={(next) => {
                    setTargetBodyFatInput(next);
                    setGoalsFeedback(null);
                  }}
                  placeholder="e.g., 14.0"
                  disabled={savingGoals}
                />
                <AppTextField
                  id="profile-goal-waist"
                  label="Target Waist (cm)"
                  type="number"
                  value={targetWaistInput}
                  onChange={(next) => {
                    setTargetWaistInput(next);
                    setGoalsFeedback(null);
                  }}
                  placeholder="e.g., 78.0"
                  disabled={savingGoals}
                />
                <AppTextField
                  id="profile-goal-chest"
                  label="Target Chest (cm)"
                  type="number"
                  value={targetChestInput}
                  onChange={(next) => {
                    setTargetChestInput(next);
                    setGoalsFeedback(null);
                  }}
                  placeholder="e.g., 104.0"
                  disabled={savingGoals}
                />
                <AppTextField
                  id="profile-goal-arms"
                  label="Target Arms (cm)"
                  type="number"
                  value={targetArmInput}
                  onChange={(next) => {
                    setTargetArmInput(next);
                    setGoalsFeedback(null);
                  }}
                  placeholder="e.g., 38.0"
                  disabled={savingGoals}
                />
                <AppTextField
                  id="profile-goal-thighs"
                  label="Target Thighs (cm)"
                  type="number"
                  value={targetThighInput}
                  onChange={(next) => {
                    setTargetThighInput(next);
                    setGoalsFeedback(null);
                  }}
                  placeholder="e.g., 58.0"
                  disabled={savingGoals}
                />
              </div>
            </div>

            <div className="wtrack-profile__pill-cta-wrap">
              <AppButton
                type="submit"
                label="Save Goals"
                loading={savingGoals}
                className="wtrack-profile__pill-cta"
              />
            </div>
          </form>
        );

      case 'appearance':
        return (
          <div className="wtrack-profile__form">
            <div className="wtrack-profile__detail-intro">
              <div className="wtrack-profile__detail-emblem" aria-hidden="true">
                <PaletteOutlinedIcon fontSize="large" />
              </div>
              <h2 className="wtrack-profile__detail-heading">Customize Appearance</h2>
              <p className="wtrack-profile__detail-sub">
                Choose how wtrack looks across your phone, tablet, and desktop.
              </p>
            </div>

            <div
              className="wtrack-profile__theme-list"
              role="radiogroup"
              aria-label="Theme preference"
            >
              {themeOptions.map((option) => {
                const selected = preference === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={[
                      'wtrack-profile__theme-card',
                      selected ? 'wtrack-profile__theme-card--active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setThemePreference(option.value)}
                  >
                    <span className="wtrack-profile__theme-card-left">
                      <span className="wtrack-profile__theme-icon" aria-hidden="true">
                        {option.icon}
                      </span>
                      <span className="wtrack-profile__theme-copy">
                        <Typography variant="h4" component="span">
                          {option.title}
                        </Typography>
                        <Typography variant="caption" className="wtrack-profile__theme-desc">
                          {option.description}
                        </Typography>
                      </span>
                    </span>

                    {selected ? (
                      <CheckCircleIcon color="primary" fontSize="small" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'apple-watch':
        return (
          <div className="wtrack-profile__form">
            <div className="wtrack-profile__detail-intro">
              <div className="wtrack-profile__detail-emblem" aria-hidden="true">
                <WatchOutlinedIcon fontSize="large" />
              </div>
              <h2 className="wtrack-profile__detail-heading">Apple Watch</h2>
              <p className="wtrack-profile__detail-sub">
                Sync live strength sessions, heart rate zones, and wrist rest-timer alerts.
              </p>
              <AppBadge
                label={apple.appleWatchConnected ? 'Connected' : 'Not Connected'}
                tone={apple.appleWatchConnected ? 'success' : 'default'}
              />
            </div>

            {appleFeedback ? (
              <Alert severity={appleFeedback.severity}>{appleFeedback.message}</Alert>
            ) : null}

            <div className="wtrack-profile__soft-panel">
              <AppTextField
                id="apple-watch-device-name"
                label="Paired Watch Name"
                value={deviceNameInput}
                onChange={setDeviceNameInput}
                placeholder="e.g., Apple Watch Series 10"
                maxLength={MAX_APPLE_DEVICE_NAME_LENGTH}
                disabled={appleBusy}
              />
            </div>

            <div className="wtrack-profile__toggle-group">
              <div className="wtrack-profile__toggle-row">
                <div className="wtrack-profile__toggle-copy">
                  <Typography variant="body2" fontWeight={600}>
                    Workout Sessions
                  </Typography>
                  <Typography variant="caption" className="wtrack-profile__toggle-sub">
                    Sync strength workouts &amp; duration from watchOS
                  </Typography>
                </div>
                <Switch
                  inputProps={{ 'aria-label': 'Sync Workout Sessions' }}
                  checked={apple.syncWorkouts}
                  disabled={appleBusy}
                  onChange={(_e, checked) => void handleUpdateApple({ syncWorkouts: checked })}
                />
              </div>

              <div className="wtrack-profile__toggle-row">
                <div className="wtrack-profile__toggle-copy">
                  <Typography variant="body2" fontWeight={600}>
                    Heart Rate Zones
                  </Typography>
                  <Typography variant="caption" className="wtrack-profile__toggle-sub">
                    Capture average &amp; peak BPM per session
                  </Typography>
                </div>
                <Switch
                  inputProps={{ 'aria-label': 'Sync Heart Rate Zones' }}
                  checked={apple.syncHeartRate}
                  disabled={appleBusy}
                  onChange={(_e, checked) => void handleUpdateApple({ syncHeartRate: checked })}
                />
              </div>

              <div className="wtrack-profile__toggle-row">
                <div className="wtrack-profile__toggle-copy">
                  <Typography variant="body2" fontWeight={600}>
                    Rest Timer Haptics
                  </Typography>
                  <Typography variant="caption" className="wtrack-profile__toggle-sub">
                    Gentle wrist tap when rest between sets ends
                  </Typography>
                </div>
                <Switch
                  inputProps={{ 'aria-label': 'Enable Rest Timer Haptics' }}
                  checked={apple.restTimerHaptics}
                  disabled={appleBusy}
                  onChange={(_e, checked) =>
                    void handleUpdateApple({ restTimerHaptics: checked })
                  }
                />
              </div>
            </div>

            <div className="wtrack-profile__sync-row">
              <Typography variant="caption">
                Last sync: <strong>{formatSyncTimestamp(apple.lastSyncedAt)}</strong>
              </Typography>
              {apple.appleWatchConnected ? (
                <Button
                  size="small"
                  startIcon={<SyncIcon fontSize="small" />}
                  disabled={appleBusy}
                  onClick={() =>
                    void handleUpdateApple(
                      {
                        deviceName: deviceNameInput,
                        lastSyncedAt: new Date().toISOString(),
                      },
                      'Apple Watch preferences synced.',
                    )
                  }
                >
                  Sync Now
                </Button>
              ) : null}
            </div>

            <div className="wtrack-profile__pill-cta-wrap">
              <AppButton
                label={
                  apple.appleWatchConnected ? 'Disconnect Apple Watch' : 'Connect Apple Watch'
                }
                variant={apple.appleWatchConnected ? 'outlined' : 'contained'}
                color={apple.appleWatchConnected ? 'inherit' : 'primary'}
                loading={appleBusy}
                className="wtrack-profile__pill-cta"
                onClick={() =>
                  void handleUpdateApple(
                    {
                      appleWatchConnected: !apple.appleWatchConnected,
                      deviceName: deviceNameInput,
                      lastSyncedAt: !apple.appleWatchConnected
                        ? new Date().toISOString()
                        : apple.lastSyncedAt,
                    },
                    !apple.appleWatchConnected
                      ? `${deviceNameInput.trim() || 'Apple Watch'} connected.`
                      : 'Apple Watch disconnected.',
                  )
                }
              />
            </div>
          </div>
        );

      case 'apple-fitness':
        return (
          <div className="wtrack-profile__form">
            <div className="wtrack-profile__detail-intro">
              <div className="wtrack-profile__detail-emblem" aria-hidden="true">
                <FavoriteBorderOutlinedIcon fontSize="large" />
              </div>
              <h2 className="wtrack-profile__detail-heading">Apple Fitness &amp; Health</h2>
              <p className="wtrack-profile__detail-sub">
                Connect your Move, Exercise, and Stand rings with daily nutrition and body stats.
              </p>
              <AppBadge
                label={apple.appleFitnessConnected ? 'Connected' : 'Not Connected'}
                tone={apple.appleFitnessConnected ? 'success' : 'default'}
              />
            </div>

            {appleFeedback ? (
              <Alert severity={appleFeedback.severity}>{appleFeedback.message}</Alert>
            ) : null}

            <div className="wtrack-profile__toggle-group">
              <div className="wtrack-profile__toggle-row">
                <div className="wtrack-profile__toggle-copy">
                  <Typography variant="body2" fontWeight={600}>
                    Activity Rings (Move · Exercise · Stand)
                  </Typography>
                  <Typography variant="caption" className="wtrack-profile__toggle-sub">
                    Contribute completed workouts to daily rings
                  </Typography>
                </div>
                <Switch
                  inputProps={{ 'aria-label': 'Sync Activity Rings' }}
                  checked={apple.syncActivityRings}
                  disabled={appleBusy}
                  onChange={(_e, checked) =>
                    void handleUpdateApple({ syncActivityRings: checked })
                  }
                />
              </div>

              <div className="wtrack-profile__toggle-row">
                <div className="wtrack-profile__toggle-copy">
                  <Typography variant="body2" fontWeight={600}>
                    Active Calories Burned
                  </Typography>
                  <Typography variant="caption" className="wtrack-profile__toggle-sub">
                    Read active energy expenditure from Apple Fitness
                  </Typography>
                </div>
                <Switch
                  inputProps={{ 'aria-label': 'Sync Active Calories' }}
                  checked={apple.syncActiveCalories}
                  disabled={appleBusy}
                  onChange={(_e, checked) =>
                    void handleUpdateApple({ syncActiveCalories: checked })
                  }
                />
              </div>

              <div className="wtrack-profile__toggle-row">
                <div className="wtrack-profile__toggle-copy">
                  <Typography variant="body2" fontWeight={600}>
                    Body Measurements
                  </Typography>
                  <Typography variant="caption" className="wtrack-profile__toggle-sub">
                    Sync body weight &amp; body fat % with Apple Health
                  </Typography>
                </div>
                <Switch
                  inputProps={{ 'aria-label': 'Sync Body Measurements' }}
                  checked={apple.syncBodyMeasurements}
                  disabled={appleBusy}
                  onChange={(_e, checked) =>
                    void handleUpdateApple({ syncBodyMeasurements: checked })
                  }
                />
              </div>
            </div>

            <div className="wtrack-profile__sync-row">
              <Typography variant="caption">
                Last sync: <strong>{formatSyncTimestamp(apple.lastSyncedAt)}</strong>
              </Typography>
              {apple.appleFitnessConnected ? (
                <Button
                  size="small"
                  startIcon={<SyncIcon fontSize="small" />}
                  disabled={appleBusy}
                  onClick={() =>
                    void handleUpdateApple(
                      { lastSyncedAt: new Date().toISOString() },
                      'Apple Fitness & Health preferences synced.',
                    )
                  }
                >
                  Sync Now
                </Button>
              ) : null}
            </div>

            <Alert severity="info">
              Preferences are stored offline on this device. Direct HealthKit background sync
              activates when paired through the iOS companion bridge.
            </Alert>

            <div className="wtrack-profile__pill-cta-wrap">
              <AppButton
                label={
                  apple.appleFitnessConnected
                    ? 'Disconnect Apple Fitness'
                    : 'Connect Apple Fitness'
                }
                variant={apple.appleFitnessConnected ? 'outlined' : 'contained'}
                color={apple.appleFitnessConnected ? 'inherit' : 'primary'}
                loading={appleBusy}
                className="wtrack-profile__pill-cta"
                onClick={() =>
                  void handleUpdateApple(
                    {
                      appleFitnessConnected: !apple.appleFitnessConnected,
                      lastSyncedAt: !apple.appleFitnessConnected
                        ? new Date().toISOString()
                        : apple.lastSyncedAt,
                    },
                    !apple.appleFitnessConnected
                      ? 'Apple Fitness & Health connected.'
                      : 'Apple Fitness disconnected.',
                  )
                }
              />
            </div>
          </div>
        );
    }
  };

  return (
    <section
      className="wtrack-profile page-container page-container--wide"
      aria-label="Profile"
    >
      {error ? <Alert severity="error">{error}</Alert> : null}

      {loading ? (
        <div className="wtrack-profile__loading" role="status" aria-label="Loading profile">
          <CircularProgress />
        </div>
      ) : (
        <div className="wtrack-profile__shell">
          {showMenuPane ? (
            <div className="wtrack-profile__pane wtrack-profile__pane--menu">
              <div className="wtrack-profile__topbar">
                {onBack ? (
                  <button
                    type="button"
                    aria-label="Go back"
                    className="wtrack-profile__back-circle"
                    onClick={onBack}
                  >
                    <ArrowBackIcon fontSize="small" />
                  </button>
                ) : (
                  <span />
                )}
                <h1 className="wtrack-profile__topbar-title">Profile</h1>
                <span />
              </div>

              <div className="wtrack-profile__hero">
                <div className="wtrack-profile__avatar-ring" aria-hidden="true">
                  {initials || <PersonOutlineIcon fontSize="large" />}
                </div>
                <h2 className="wtrack-profile__hero-name">
                  {snapshot.profile.name || 'Your Profile'}
                </h2>
                <p className="wtrack-profile__hero-sub">
                  {snapshot.profile.email || 'Tap User Details to complete your profile'}
                </p>
                {snapshot.profile.age !== null || snapshot.profile.mobileNumber ? (
                  <div className="wtrack-profile__hero-meta">
                    {snapshot.profile.age !== null ? (
                      <span className="wtrack-profile__hero-chip">
                        <CakeOutlinedIcon fontSize="inherit" />
                        <span>{snapshot.profile.age} yrs</span>
                      </span>
                    ) : null}
                    {snapshot.profile.mobileNumber ? (
                      <span className="wtrack-profile__hero-chip">
                        <PhoneOutlinedIcon fontSize="inherit" />
                        <span>{snapshot.profile.mobileNumber}</span>
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <nav className="wtrack-profile__menu-sheet" aria-label="Profile menu">
                <div className="wtrack-profile__menu-group">
                  {primaryMenuItems.map(renderMenuButton)}
                </div>

                <div className="wtrack-profile__menu-group">
                  {integrationMenuItems.map(renderMenuButton)}
                </div>
              </nav>
            </div>
          ) : null}

          {showDetailPane && displayedDetailSection ? (
            <div className="wtrack-profile__pane wtrack-profile__pane--detail">
              <div className="wtrack-profile__topbar">
                {!isDesktop ? (
                  <button
                    type="button"
                    aria-label="Back to Profile"
                    className="wtrack-profile__back-circle"
                    onClick={() => setActiveSection(null)}
                  >
                    <ArrowBackIcon fontSize="small" />
                  </button>
                ) : (
                  <span />
                )}
                {isDesktop ? (
                  <h2 className="wtrack-profile__topbar-title">
                    {PROFILE_SECTION_TITLES[displayedDetailSection]}
                  </h2>
                ) : (
                  <h1 className="wtrack-profile__topbar-title">
                    {PROFILE_SECTION_TITLES[displayedDetailSection]}
                  </h1>
                )}
                <span />
              </div>

              <div className="wtrack-profile__detail-body">
                {renderDetailContent(displayedDetailSection)}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
