import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import FavoriteBorderOutlinedIcon from '@mui/icons-material/FavoriteBorderOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import SyncIcon from '@mui/icons-material/Sync';
import WatchOutlinedIcon from '@mui/icons-material/WatchOutlined';
import { Alert, Button, CircularProgress, Switch, Typography } from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppNumberInput,
  AppPageHeader,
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
import type { ThemePreference } from '../../../../styles/mui-theme.ts';
import { useAppTheme } from '../../../../context/ThemeContext/ThemeContext.ts';
import { calculateCaloriesFromMacros } from '../../../meals/services/nutrition.service.ts';
import { useProfile } from '../../hooks/useProfile.ts';
import {
  formatSyncTimestamp,
  getProfileInitials,
  parseOptionalInteger,
  parseOptionalNumber,
  type ProfilePageProps,
  type ProfileTab,
} from './ProfilePage.ts';
import './ProfilePage.css';

export function ProfilePage({ database, onProfileUpdated }: ProfilePageProps) {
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

  const [activeTab, setActiveTab] = useState<ProfileTab>('details');

  // Details form state
  const [nameInput, setNameInput] = useState('');
  const [ageInput, setAgeInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsFeedback, setDetailsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Meal goals form state
  const [caloriesGoal, setCaloriesGoal] = useState(snapshot.nutritionGoals.calories);
  const [proteinGoal, setProteinGoal] = useState(snapshot.nutritionGoals.proteinGrams);
  const [carbsGoal, setCarbsGoal] = useState(snapshot.nutritionGoals.carbsGrams);
  const [fatGoal, setFatGoal] = useState(snapshot.nutritionGoals.fatGrams);
  const [savingMealGoals, setSavingMealGoals] = useState(false);
  const [mealGoalsFeedback, setMealGoalsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Body stats goals form state
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [targetBodyFatInput, setTargetBodyFatInput] = useState('');
  const [targetWaistInput, setTargetWaistInput] = useState('');
  const [targetChestInput, setTargetChestInput] = useState('');
  const [targetArmInput, setTargetArmInput] = useState('');
  const [targetThighInput, setTargetThighInput] = useState('');
  const [savingBodyGoals, setSavingBodyGoals] = useState(false);
  const [bodyGoalsFeedback, setBodyGoalsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Apple integration state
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
      setDetailsFeedback({ severity: 'success', message: 'Profile details saved.' });
    } catch (err) {
      setDetailsFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save profile details.',
      });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleSaveMealGoals = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingMealGoals(true);
    setMealGoalsFeedback(null);
    try {
      await saveMealGoals({
        calories: caloriesGoal,
        proteinGrams: proteinGoal,
        carbsGrams: carbsGoal,
        fatGrams: fatGoal,
      });
      setMealGoalsFeedback({ severity: 'success', message: 'Daily meal goals saved.' });
    } catch (err) {
      setMealGoalsFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save meal goals.',
      });
    } finally {
      setSavingMealGoals(false);
    }
  };

  const handleSaveBodyGoals = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingBodyGoals(true);
    setBodyGoalsFeedback(null);
    try {
      await saveBodyGoals({
        targetWeightKg: parseOptionalNumber(targetWeightInput),
        targetBodyFatPercent: parseOptionalNumber(targetBodyFatInput),
        targetWaistCm: parseOptionalNumber(targetWaistInput),
        targetChestCm: parseOptionalNumber(targetChestInput),
        targetArmCm: parseOptionalNumber(targetArmInput),
        targetThighCm: parseOptionalNumber(targetThighInput),
      });
      setBodyGoalsFeedback({ severity: 'success', message: 'Body stats goals saved.' });
    } catch (err) {
      setBodyGoalsFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save body stats goals.',
      });
    } finally {
      setSavingBodyGoals(false);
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

  const macroEstimatedCalories = calculateCaloriesFromMacros(proteinGoal, carbsGoal, fatGoal);
  const initials = getProfileInitials(snapshot.profile.name);
  const hasAnyDetails = Boolean(
    snapshot.profile.age !== null ||
      snapshot.profile.mobileNumber.trim() ||
      snapshot.profile.email.trim(),
  );

  const apple = snapshot.appleIntegration;
  const anyAppleConnected = apple.appleWatchConnected || apple.appleFitnessConnected;

  const themeOptions: Array<{
    value: ThemePreference;
    title: string;
    description: string;
    icon: ReactNode;
  }> = [
    {
      value: 'light',
      title: 'Light',
      description: 'Crisp warm light surface for bright daytime sessions.',
      icon: <LightModeOutlinedIcon />,
    },
    {
      value: 'dark',
      title: 'Dark',
      description: 'Low-glare dark canvas for gym floors and evening logging.',
      icon: <DarkModeOutlinedIcon />,
    },
    {
      value: 'system',
      title: 'System',
      description: `Follows your device theme (currently ${resolvedMode}).`,
      icon: <SettingsBrightnessOutlinedIcon />,
    },
  ];

  return (
    <section
      className="wtrack-profile-page page-container page-container--wide"
      aria-label="Profile"
    >
      <AppPageHeader
        title="Profile"
        subtitle="Manage your personal details, nutrition & body goals, Apple integrations, and appearance."
      />

      {error ? <Alert severity="error">{error}</Alert> : null}

      {loading ? (
        <div className="wtrack-profile-page__loading" role="status" aria-label="Loading profile">
          <CircularProgress />
        </div>
      ) : (
        <>
          <AppCard className="wtrack-profile-page__hero-card">
            <div className="wtrack-profile-page__hero">
              <div className="wtrack-profile-page__identity">
                <div className="wtrack-profile-page__avatar" aria-hidden="true">
                  {initials || <PersonOutlinedIcon fontSize="large" />}
                </div>
                <div className="wtrack-profile-page__identity-text">
                  <Typography variant="h2" component="h2">
                    {snapshot.profile.name || 'Your Profile'}
                  </Typography>
                  {hasAnyDetails ? (
                    <div className="wtrack-profile-page__meta-list">
                      {snapshot.profile.age !== null ? (
                        <span className="wtrack-profile-page__meta-chip">
                          <CakeOutlinedIcon fontSize="inherit" />
                          <span>{snapshot.profile.age} yrs</span>
                        </span>
                      ) : null}
                      {snapshot.profile.mobileNumber ? (
                        <span className="wtrack-profile-page__meta-chip">
                          <PhoneOutlinedIcon fontSize="inherit" />
                          <span>{snapshot.profile.mobileNumber}</span>
                        </span>
                      ) : null}
                      {snapshot.profile.email ? (
                        <span className="wtrack-profile-page__meta-chip">
                          <EmailOutlinedIcon fontSize="inherit" />
                          <span>{snapshot.profile.email}</span>
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <Typography variant="body2" className="wtrack-profile-page__meta-empty">
                      Add your name, age, mobile number, and email in Details.
                    </Typography>
                  )}
                </div>
              </div>
            </div>
          </AppCard>

          <div
            role="tablist"
            aria-label="Profile sections"
            className="wtrack-profile-page__tabs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'details'}
              className={[
                'wtrack-profile-page__tab-btn',
                activeTab === 'details' ? 'wtrack-profile-page__tab-btn--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveTab('details')}
            >
              <PersonOutlinedIcon fontSize="small" aria-hidden="true" />
              <span>Details</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'goals'}
              className={[
                'wtrack-profile-page__tab-btn',
                activeTab === 'goals' ? 'wtrack-profile-page__tab-btn--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveTab('goals')}
            >
              <FlagOutlinedIcon fontSize="small" aria-hidden="true" />
              <span>Goals</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'apple'}
              className={[
                'wtrack-profile-page__tab-btn',
                activeTab === 'apple' ? 'wtrack-profile-page__tab-btn--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveTab('apple')}
            >
              <WatchOutlinedIcon fontSize="small" aria-hidden="true" />
              <span>Apple</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'appearance'}
              className={[
                'wtrack-profile-page__tab-btn',
                activeTab === 'appearance' ? 'wtrack-profile-page__tab-btn--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setActiveTab('appearance')}
            >
              <PaletteOutlinedIcon fontSize="small" aria-hidden="true" />
              <span>Appearance</span>
            </button>
          </div>

          {activeTab === 'details' ? (
            <AppCard
              title="Personal Details"
              description="Stored offline on this device and displayed in your profile header."
            >
              <form
                className="wtrack-profile-page__form"
                onSubmit={(event) => void handleSaveDetails(event)}
                noValidate
              >
                {detailsFeedback ? (
                  <Alert severity={detailsFeedback.severity}>{detailsFeedback.message}</Alert>
                ) : null}

                <div className="wtrack-profile-page__form-grid">
                  <AppTextField
                    id="profile-name"
                    label="Full Name"
                    value={nameInput}
                    onChange={(next) => {
                      setNameInput(next);
                      setDetailsFeedback(null);
                    }}
                    placeholder="e.g., Abhishek Mishra"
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
                    placeholder="e.g., name@example.com"
                    maxLength={MAX_PROFILE_EMAIL_LENGTH}
                    disabled={savingDetails}
                  />
                </div>

                <div className="wtrack-profile-page__form-actions">
                  <AppButton
                    type="submit"
                    label="Save Details"
                    loading={savingDetails}
                  />
                </div>
              </form>
            </AppCard>
          ) : null}

          {activeTab === 'goals' ? (
            <div className="wtrack-profile-page__goals-grid">
              <AppCard
                title="Meal & Nutrition Goals"
                description="Daily calorie and macro targets used across Today and weekly Trends."
              >
                <form
                  className="wtrack-profile-page__form"
                  onSubmit={(event) => void handleSaveMealGoals(event)}
                  noValidate
                >
                  {mealGoalsFeedback ? (
                    <Alert severity={mealGoalsFeedback.severity}>{mealGoalsFeedback.message}</Alert>
                  ) : null}

                  <div className="wtrack-profile-page__form-grid">
                    <AppNumberInput
                      id="profile-goal-calories"
                      label="Total Calories"
                      value={caloriesGoal}
                      onChange={(next) => {
                        setCaloriesGoal(next);
                        setMealGoalsFeedback(null);
                      }}
                      min={MIN_NUTRITION_GOAL}
                      max={MAX_CALORIE_GOAL}
                      step={50}
                      unit="kcal"
                      disabled={savingMealGoals}
                    />
                    <AppNumberInput
                      id="profile-goal-protein"
                      label="Protein"
                      value={proteinGoal}
                      onChange={(next) => {
                        setProteinGoal(next);
                        setMealGoalsFeedback(null);
                      }}
                      min={MIN_NUTRITION_GOAL}
                      max={MAX_MACRO_GOAL_G}
                      step={5}
                      unit="g"
                      disabled={savingMealGoals}
                    />
                    <AppNumberInput
                      id="profile-goal-carbs"
                      label="Carbs"
                      value={carbsGoal}
                      onChange={(next) => {
                        setCarbsGoal(next);
                        setMealGoalsFeedback(null);
                      }}
                      min={MIN_NUTRITION_GOAL}
                      max={MAX_MACRO_GOAL_G}
                      step={5}
                      unit="g"
                      disabled={savingMealGoals}
                    />
                    <AppNumberInput
                      id="profile-goal-fat"
                      label="Fats"
                      value={fatGoal}
                      onChange={(next) => {
                        setFatGoal(next);
                        setMealGoalsFeedback(null);
                      }}
                      min={MIN_NUTRITION_GOAL}
                      max={MAX_MACRO_GOAL_G}
                      step={5}
                      unit="g"
                      disabled={savingMealGoals}
                    />
                  </div>

                  <div className="wtrack-profile-page__calc-row">
                    <Typography variant="caption">
                      Macros estimate: <strong>{macroEstimatedCalories} kcal</strong> (4P + 4C + 9F)
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<CalculateOutlinedIcon fontSize="small" />}
                      onClick={() => setCaloriesGoal(macroEstimatedCalories)}
                      disabled={savingMealGoals}
                    >
                      Calc from Macros
                    </Button>
                  </div>

                  <div className="wtrack-profile-page__form-actions">
                    <AppButton
                      type="submit"
                      label="Save Meal Goals"
                      loading={savingMealGoals}
                    />
                  </div>
                </form>
              </AppCard>

              <AppCard
                title="Body Stats Goals"
                description="Target weight and body measurements tracked alongside your check-ins in Trends."
              >
                <form
                  className="wtrack-profile-page__form"
                  onSubmit={(event) => void handleSaveBodyGoals(event)}
                  noValidate
                >
                  {bodyGoalsFeedback ? (
                    <Alert severity={bodyGoalsFeedback.severity}>{bodyGoalsFeedback.message}</Alert>
                  ) : null}

                  <div className="wtrack-profile-page__form-grid">
                    <AppTextField
                      id="profile-goal-weight"
                      label="Target Weight (kg)"
                      type="number"
                      value={targetWeightInput}
                      onChange={(next) => {
                        setTargetWeightInput(next);
                        setBodyGoalsFeedback(null);
                      }}
                      placeholder="e.g., 72.0"
                      disabled={savingBodyGoals}
                    />
                    <AppTextField
                      id="profile-goal-bodyfat"
                      label="Target Body Fat (%)"
                      type="number"
                      value={targetBodyFatInput}
                      onChange={(next) => {
                        setTargetBodyFatInput(next);
                        setBodyGoalsFeedback(null);
                      }}
                      placeholder="e.g., 14.0"
                      disabled={savingBodyGoals}
                    />
                    <AppTextField
                      id="profile-goal-waist"
                      label="Target Waist (cm)"
                      type="number"
                      value={targetWaistInput}
                      onChange={(next) => {
                        setTargetWaistInput(next);
                        setBodyGoalsFeedback(null);
                      }}
                      placeholder="e.g., 78.0"
                      disabled={savingBodyGoals}
                    />
                    <AppTextField
                      id="profile-goal-chest"
                      label="Target Chest (cm)"
                      type="number"
                      value={targetChestInput}
                      onChange={(next) => {
                        setTargetChestInput(next);
                        setBodyGoalsFeedback(null);
                      }}
                      placeholder="e.g., 104.0"
                      disabled={savingBodyGoals}
                    />
                    <AppTextField
                      id="profile-goal-arms"
                      label="Target Arms (cm)"
                      type="number"
                      value={targetArmInput}
                      onChange={(next) => {
                        setTargetArmInput(next);
                        setBodyGoalsFeedback(null);
                      }}
                      placeholder="e.g., 38.0"
                      disabled={savingBodyGoals}
                    />
                    <AppTextField
                      id="profile-goal-thighs"
                      label="Target Thighs (cm)"
                      type="number"
                      value={targetThighInput}
                      onChange={(next) => {
                        setTargetThighInput(next);
                        setBodyGoalsFeedback(null);
                      }}
                      placeholder="e.g., 58.0"
                      disabled={savingBodyGoals}
                    />
                  </div>

                  <div className="wtrack-profile-page__form-actions">
                    <AppButton
                      type="submit"
                      label="Save Body Goals"
                      loading={savingBodyGoals}
                    />
                  </div>
                </form>
              </AppCard>
            </div>
          ) : null}

          {activeTab === 'apple' ? (
            <div className="wtrack-profile-page__form">
              {appleFeedback ? (
                <Alert severity={appleFeedback.severity}>{appleFeedback.message}</Alert>
              ) : null}

              <div className="wtrack-profile-page__apple-grid">
                <AppCard>
                  <div className="wtrack-profile-page__form">
                    <div className="wtrack-profile-page__apple-header">
                      <div className="wtrack-profile-page__apple-title">
                        <span className="wtrack-profile-page__apple-icon" aria-hidden="true">
                          <WatchOutlinedIcon fontSize="small" />
                        </span>
                        <div>
                          <Typography variant="h4" component="h3">
                            Apple Watch
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
                            Live workout tracking &amp; wrist haptics
                          </Typography>
                        </div>
                      </div>

                      <AppBadge
                        label={apple.appleWatchConnected ? 'Connected' : 'Not Connected'}
                        tone={apple.appleWatchConnected ? 'success' : 'default'}
                      />
                    </div>

                    <AppTextField
                      id="apple-watch-device-name"
                      label="Paired Watch Name"
                      value={deviceNameInput}
                      onChange={setDeviceNameInput}
                      placeholder="e.g., Apple Watch Series 10"
                      maxLength={MAX_APPLE_DEVICE_NAME_LENGTH}
                      disabled={appleBusy}
                    />

                    <div className="wtrack-profile-page__toggle-list">
                      <div className="wtrack-profile-page__toggle-row">
                        <div className="wtrack-profile-page__toggle-copy">
                          <Typography variant="body2" fontWeight={600}>
                            Workout Sessions
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
                            Sync strength sessions &amp; duration from watchOS
                          </Typography>
                        </div>
                        <Switch
                          inputProps={{ 'aria-label': 'Sync Workout Sessions' }}
                          checked={apple.syncWorkouts}
                          disabled={appleBusy}
                          onChange={(_e, checked) =>
                            void handleUpdateApple({ syncWorkouts: checked })
                          }
                        />
                      </div>

                      <div className="wtrack-profile-page__toggle-row">
                        <div className="wtrack-profile-page__toggle-copy">
                          <Typography variant="body2" fontWeight={600}>
                            Heart Rate Zones
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
                            Capture average &amp; peak BPM per workout
                          </Typography>
                        </div>
                        <Switch
                          inputProps={{ 'aria-label': 'Sync Heart Rate Zones' }}
                          checked={apple.syncHeartRate}
                          disabled={appleBusy}
                          onChange={(_e, checked) =>
                            void handleUpdateApple({ syncHeartRate: checked })
                          }
                        />
                      </div>

                      <div className="wtrack-profile-page__toggle-row">
                        <div className="wtrack-profile-page__toggle-copy">
                          <Typography variant="body2" fontWeight={600}>
                            Rest Timer Haptics
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
                            Tap wrist when between-set rest completes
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

                    <div className="wtrack-profile-page__form-actions">
                      <AppButton
                        label={
                          apple.appleWatchConnected
                            ? 'Disconnect Apple Watch'
                            : 'Connect Apple Watch'
                        }
                        variant={apple.appleWatchConnected ? 'outlined' : 'contained'}
                        color={apple.appleWatchConnected ? 'inherit' : 'primary'}
                        loading={appleBusy}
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
                </AppCard>

                <AppCard>
                  <div className="wtrack-profile-page__form">
                    <div className="wtrack-profile-page__apple-header">
                      <div className="wtrack-profile-page__apple-title">
                        <span className="wtrack-profile-page__apple-icon" aria-hidden="true">
                          <FavoriteBorderOutlinedIcon fontSize="small" />
                        </span>
                        <div>
                          <Typography variant="h4" component="h3">
                            Apple Fitness &amp; Health
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
                            Activity Rings, active calories &amp; body stats
                          </Typography>
                        </div>
                      </div>

                      <AppBadge
                        label={apple.appleFitnessConnected ? 'Connected' : 'Not Connected'}
                        tone={apple.appleFitnessConnected ? 'success' : 'default'}
                      />
                    </div>

                    <div className="wtrack-profile-page__toggle-list">
                      <div className="wtrack-profile-page__toggle-row">
                        <div className="wtrack-profile-page__toggle-copy">
                          <Typography variant="body2" fontWeight={600}>
                            Activity Rings (Move · Exercise · Stand)
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
                            Contribute completed wtrack workouts to daily rings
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

                      <div className="wtrack-profile-page__toggle-row">
                        <div className="wtrack-profile-page__toggle-copy">
                          <Typography variant="body2" fontWeight={600}>
                            Active Calories Burned
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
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

                      <div className="wtrack-profile-page__toggle-row">
                        <div className="wtrack-profile-page__toggle-copy">
                          <Typography variant="body2" fontWeight={600}>
                            Body Measurements
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__toggle-sub">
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

                    <div className="wtrack-profile-page__apple-meta">
                      <Typography variant="caption">
                        Last sync: <strong>{formatSyncTimestamp(apple.lastSyncedAt)}</strong>
                      </Typography>
                      {anyAppleConnected ? (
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
                              'Apple Watch & Fitness preferences synced.',
                            )
                          }
                        >
                          Sync Now
                        </Button>
                      ) : null}
                    </div>

                    <div className="wtrack-profile-page__form-actions">
                      <AppButton
                        label={
                          apple.appleFitnessConnected
                            ? 'Disconnect Apple Fitness'
                            : 'Connect Apple Fitness'
                        }
                        variant={apple.appleFitnessConnected ? 'outlined' : 'contained'}
                        color={apple.appleFitnessConnected ? 'inherit' : 'primary'}
                        loading={appleBusy}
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
                </AppCard>
              </div>

              <Alert severity="info">
                Your Apple Watch &amp; Apple Fitness sync preferences are saved locally on this
                device. Direct HealthKit background sync activates automatically when paired via the
                iOS companion bridge.
              </Alert>
            </div>
          ) : null}

          {activeTab === 'appearance' ? (
            <AppCard
              title="Appearance"
              description="Choose how wtrack looks across your phone, tablet, and desktop."
            >
              <div
                className="wtrack-profile-page__theme-grid"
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
                        'wtrack-profile-page__theme-option',
                        selected ? 'wtrack-profile-page__theme-option--active' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setThemePreference(option.value)}
                    >
                      <div className="wtrack-profile-page__theme-option-left">
                        <span className="wtrack-profile-page__theme-icon" aria-hidden="true">
                          {option.icon}
                        </span>
                        <div className="wtrack-profile-page__theme-copy">
                          <Typography variant="h4" component="span">
                            {option.title}
                          </Typography>
                          <Typography variant="caption" className="wtrack-profile-page__theme-desc">
                            {option.description}
                          </Typography>
                        </div>
                      </div>

                      {selected ? (
                        <CheckCircleIcon color="primary" fontSize="small" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </AppCard>
          ) : null}
        </>
      )}
    </section>
  );
}
