import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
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
  AppCard,
  AppNumberInput,
  AppTextField,
} from '../../../../components/index.ts';
import {
  MAX_MACRO_GOAL_G,
  MIN_NUTRITION_GOAL,
} from '../../../../constants/nutrition.constants.ts';
import {
  MAX_APPLE_DEVICE_NAME_LENGTH,
  MAX_PROFILE_EMAIL_LENGTH,
  MAX_PROFILE_MOBILE_LENGTH,
  MAX_PROFILE_NAME_LENGTH,
} from '../../../../constants/profile.constants.ts';
import {
  MAX_SPLIT_CYCLE_DAYS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../../../constants/split.constants.ts';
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
  validateSplitComposition,
  type ProfilePageProps,
  type ProfileSection,
} from './ProfilePage.ts';
import './ProfilePage.css';

const DEFAULT_WORKING_DAYS = Math.max(1, MIN_SPLIT_CYCLE_DAYS - 1);
const DEFAULT_REST_DAYS = Math.max(0, MIN_SPLIT_CYCLE_DAYS - DEFAULT_WORKING_DAYS);

interface MenuEntry {
  id: ProfileSection;
  label: string;
  hint?: string;
  icon: ReactNode;
  connected?: boolean;
}

export function ProfilePage({
  database,
  initialSection = null,
  onProfileUpdated,
  onBack,
}: ProfilePageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const {
    snapshot,
    loading,
    error,
    saveDetails,
    saveMealGoals,
    saveBodyGoals,
    saveSplitComposition,
    saveAppleSettings,
  } = useProfile(database, onProfileUpdated);

  const { preference, resolvedMode, setThemePreference } = useAppTheme();

  const [activeSection, setActiveSection] = useState<ProfileSection | null>(initialSection);

  useEffect(() => {
    if (initialSection !== null) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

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

  // Meal Goals card state
  const [proteinGoal, setProteinGoal] = useState(snapshot.nutritionGoals.proteinGrams);
  const [carbsGoal, setCarbsGoal] = useState(snapshot.nutritionGoals.carbsGrams);
  const [fatGoal, setFatGoal] = useState(snapshot.nutritionGoals.fatGrams);
  const [editingMealGoals, setEditingMealGoals] = useState(false);
  const [savingMealGoals, setSavingMealGoals] = useState(false);
  const [mealGoalsFeedback, setMealGoalsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Body Stats Goals card state
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [targetBodyFatInput, setTargetBodyFatInput] = useState('');
  const [targetWaistInput, setTargetWaistInput] = useState('');
  const [targetChestInput, setTargetChestInput] = useState('');
  const [targetArmInput, setTargetArmInput] = useState('');
  const [targetThighInput, setTargetThighInput] = useState('');
  const [editingBodyGoals, setEditingBodyGoals] = useState(false);
  const [savingBodyGoals, setSavingBodyGoals] = useState(false);
  const [bodyGoalsFeedback, setBodyGoalsFeedback] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  // Workout Split Setup card state
  const [workingDaysInput, setWorkingDaysInput] = useState<number>(DEFAULT_WORKING_DAYS);
  const [restDaysInput, setRestDaysInput] = useState<number>(DEFAULT_REST_DAYS);
  const [editingSplitSetup, setEditingSplitSetup] = useState(false);
  const [savingSplitSetup, setSavingSplitSetup] = useState(false);
  const [splitSetupFeedback, setSplitSetupFeedback] = useState<{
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

  useEffect(() => {
    const days = snapshot.splitState.days;
    if (days.length > 0) {
      const workoutCount = days.filter((d) => d.type === 'workout').length;
      const restCount = days.filter((d) => d.type === 'rest').length;
      setWorkingDaysInput(workoutCount > 0 ? workoutCount : DEFAULT_WORKING_DAYS);
      setRestDaysInput(restCount);
      setEditingSplitSetup(false);
    } else {
      setWorkingDaysInput(DEFAULT_WORKING_DAYS);
      setRestDaysInput(DEFAULT_REST_DAYS);
      setEditingSplitSetup(true);
    }
  }, [snapshot.splitState.days]);

  const handleOpenSection = (section: ProfileSection) => {
    setActiveSection(section);
    setDetailsFeedback(null);
    setMealGoalsFeedback(null);
    setBodyGoalsFeedback(null);
    setSplitSetupFeedback(null);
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

  const splitCompositionError = validateSplitComposition(workingDaysInput, restDaysInput);
  const splitCyclePreview = workingDaysInput + restDaysInput;

  const handleSaveMealGoals = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingMealGoals(true);
    setMealGoalsFeedback(null);
    try {
      const computedCalories = calculateCaloriesFromMacros(proteinGoal, carbsGoal, fatGoal);
      await saveMealGoals({
        calories: computedCalories,
        proteinGrams: proteinGoal,
        carbsGrams: carbsGoal,
        fatGrams: fatGoal,
      });
      setEditingMealGoals(false);
      setMealGoalsFeedback({ severity: 'success', message: 'Meal goals saved.' });
    } catch (err) {
      setMealGoalsFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save meal goals.',
      });
    } finally {
      setSavingMealGoals(false);
    }
  };

  const handleCancelMealGoals = () => {
    setProteinGoal(snapshot.nutritionGoals.proteinGrams);
    setCarbsGoal(snapshot.nutritionGoals.carbsGrams);
    setFatGoal(snapshot.nutritionGoals.fatGrams);
    setMealGoalsFeedback(null);
    setEditingMealGoals(false);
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
      setEditingBodyGoals(false);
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

  const handleCancelBodyGoals = () => {
    const g = snapshot.bodyStatsGoals;
    setTargetWeightInput(g.targetWeightKg !== null ? String(g.targetWeightKg) : '');
    setTargetBodyFatInput(g.targetBodyFatPercent !== null ? String(g.targetBodyFatPercent) : '');
    setTargetWaistInput(g.targetWaistCm !== null ? String(g.targetWaistCm) : '');
    setTargetChestInput(g.targetChestCm !== null ? String(g.targetChestCm) : '');
    setTargetArmInput(g.targetArmCm !== null ? String(g.targetArmCm) : '');
    setTargetThighInput(g.targetThighCm !== null ? String(g.targetThighCm) : '');
    setBodyGoalsFeedback(null);
    setEditingBodyGoals(false);
  };

  const handleSaveSplitSetup = async (event?: FormEvent) => {
    event?.preventDefault();
    if (splitCompositionError) {
      setSplitSetupFeedback({ severity: 'error', message: splitCompositionError });
      return;
    }
    setSavingSplitSetup(true);
    setSplitSetupFeedback(null);
    try {
      await saveSplitComposition(workingDaysInput, restDaysInput);
      setEditingSplitSetup(false);
      setSplitSetupFeedback({ severity: 'success', message: 'Workout split setup saved.' });
    } catch (err) {
      setSplitSetupFeedback({
        severity: 'error',
        message: err instanceof Error ? err.message : 'Unable to save split setup.',
      });
    } finally {
      setSavingSplitSetup(false);
    }
  };

  const handleCancelSplitSetup = () => {
    const days = snapshot.splitState.days;
    if (days.length > 0) {
      const workoutCount = days.filter((d) => d.type === 'workout').length;
      const restCount = days.filter((d) => d.type === 'rest').length;
      setWorkingDaysInput(workoutCount > 0 ? workoutCount : DEFAULT_WORKING_DAYS);
      setRestDaysInput(restCount);
      setEditingSplitSetup(false);
    }
    setSplitSetupFeedback(null);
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
  const calculatedCalories = calculateCaloriesFromMacros(proteinGoal, carbsGoal, fatGoal);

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
    icon: ReactNode;
  }> = [
    {
      value: 'light',
      title: 'Light',
      icon: <LightModeOutlinedIcon fontSize="small" />,
    },
    {
      value: 'dark',
      title: 'Dark',
      icon: <DarkModeOutlinedIcon fontSize="small" />,
    },
    {
      value: 'system',
      title: 'System',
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

  const renderDetailHeaderBadge = (section: ProfileSection) => {
    if (section === 'apple-watch') {
      return (
        <AppBadge
          label={apple.appleWatchConnected ? 'Connected' : 'Not Connected'}
          tone={apple.appleWatchConnected ? 'success' : 'default'}
        />
      );
    }
    if (section === 'apple-fitness') {
      return (
        <AppBadge
          label={apple.appleFitnessConnected ? 'Connected' : 'Not Connected'}
          tone={apple.appleFitnessConnected ? 'success' : 'default'}
        />
      );
    }
    return null;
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
            {detailsFeedback ? (
              <Alert severity={detailsFeedback.severity}>{detailsFeedback.message}</Alert>
            ) : null}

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

            <div className="wtrack-profile__actions">
              <AppButton type="submit" label="Save Details" loading={savingDetails} />
            </div>
          </form>
        );

      case 'goals': {
        const savedSplitDays = snapshot.splitState.days;
        const savedWorkoutDays = savedSplitDays.filter((d) => d.type === 'workout').length;
        const savedRestDays = savedSplitDays.filter((d) => d.type === 'rest').length;
        const bodyGoals = snapshot.bodyStatsGoals;

        return (
          <div className="wtrack-profile__cards-stack">
            {/* Card 1: Meal & Nutrition Goals */}
            <AppCard>
              <form
                className="wtrack-profile__card-form"
                onSubmit={(event) => void handleSaveMealGoals(event)}
                noValidate
              >
                <div className="wtrack-profile__card-header">
                  <span className="wtrack-profile__section-label">Meal &amp; Nutrition Goals</span>
                  {!editingMealGoals ? (
                    <Button
                      size="small"
                      startIcon={<EditOutlinedIcon fontSize="small" />}
                      aria-label="Edit Meal & Nutrition Goals"
                      onClick={() => {
                        setMealGoalsFeedback(null);
                        setEditingMealGoals(true);
                      }}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>

                {mealGoalsFeedback ? (
                  <Alert severity={mealGoalsFeedback.severity}>{mealGoalsFeedback.message}</Alert>
                ) : null}

                {editingMealGoals ? (
                  <>
                    <div className="wtrack-profile__field-grid">
                      <div className="wtrack-profile__readonly-metric" aria-live="polite">
                        <span className="wtrack-profile__readonly-label">Total Calories</span>
                        <div className="wtrack-profile__readonly-value-row">
                          <span className="wtrack-profile__readonly-value">
                            {new Intl.NumberFormat().format(calculatedCalories)}
                          </span>
                          <span className="wtrack-profile__readonly-unit">kcal</span>
                        </div>
                      </div>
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

                    <div className="wtrack-profile__actions">
                      <AppButton
                        label="Cancel"
                        variant="outlined"
                        color="inherit"
                        size="small"
                        disabled={savingMealGoals}
                        onClick={handleCancelMealGoals}
                      />
                      <AppButton
                        type="submit"
                        label="Save"
                        ariaLabel="Save Meal & Nutrition Goals"
                        size="small"
                        loading={savingMealGoals}
                      />
                    </div>
                  </>
                ) : (
                  <div className="wtrack-profile__stats-grid">
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Total Calories</span>
                      <div className="wtrack-profile__readonly-value-row">
                        <span className="wtrack-profile__readonly-value">
                          {new Intl.NumberFormat().format(calculatedCalories)}
                        </span>
                        <span className="wtrack-profile__readonly-unit">kcal</span>
                      </div>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Protein</span>
                      <div className="wtrack-profile__readonly-value-row">
                        <span className="wtrack-profile__stat-value">
                          {snapshot.nutritionGoals.proteinGrams}
                        </span>
                        <span className="wtrack-profile__readonly-unit">g</span>
                      </div>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Carbs</span>
                      <div className="wtrack-profile__readonly-value-row">
                        <span className="wtrack-profile__stat-value">
                          {snapshot.nutritionGoals.carbsGrams}
                        </span>
                        <span className="wtrack-profile__readonly-unit">g</span>
                      </div>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Fats</span>
                      <div className="wtrack-profile__readonly-value-row">
                        <span className="wtrack-profile__stat-value">
                          {snapshot.nutritionGoals.fatGrams}
                        </span>
                        <span className="wtrack-profile__readonly-unit">g</span>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </AppCard>

            {/* Card 2: Body Stats Goals */}
            <AppCard>
              <form
                className="wtrack-profile__card-form"
                onSubmit={(event) => void handleSaveBodyGoals(event)}
                noValidate
              >
                <div className="wtrack-profile__card-header">
                  <span className="wtrack-profile__section-label">Body Stats Goals</span>
                  {!editingBodyGoals ? (
                    <Button
                      size="small"
                      startIcon={<EditOutlinedIcon fontSize="small" />}
                      aria-label="Edit Body Stats Goals"
                      onClick={() => {
                        setBodyGoalsFeedback(null);
                        setEditingBodyGoals(true);
                      }}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>

                {bodyGoalsFeedback ? (
                  <Alert severity={bodyGoalsFeedback.severity}>{bodyGoalsFeedback.message}</Alert>
                ) : null}

                {editingBodyGoals ? (
                  <>
                    <div className="wtrack-profile__field-grid">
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

                    <div className="wtrack-profile__actions">
                      <AppButton
                        label="Cancel"
                        variant="outlined"
                        color="inherit"
                        size="small"
                        disabled={savingBodyGoals}
                        onClick={handleCancelBodyGoals}
                      />
                      <AppButton
                        type="submit"
                        label="Save"
                        ariaLabel="Save Body Stats Goals"
                        size="small"
                        loading={savingBodyGoals}
                      />
                    </div>
                  </>
                ) : (
                  <div className="wtrack-profile__stats-grid wtrack-profile__stats-grid--three">
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Weight</span>
                      <span className="wtrack-profile__stat-value">
                        {bodyGoals.targetWeightKg !== null ? `${bodyGoals.targetWeightKg} kg` : '—'}
                      </span>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Body Fat</span>
                      <span className="wtrack-profile__stat-value">
                        {bodyGoals.targetBodyFatPercent !== null
                          ? `${bodyGoals.targetBodyFatPercent}%`
                          : '—'}
                      </span>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Waist</span>
                      <span className="wtrack-profile__stat-value">
                        {bodyGoals.targetWaistCm !== null ? `${bodyGoals.targetWaistCm} cm` : '—'}
                      </span>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Chest</span>
                      <span className="wtrack-profile__stat-value">
                        {bodyGoals.targetChestCm !== null ? `${bodyGoals.targetChestCm} cm` : '—'}
                      </span>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Arms</span>
                      <span className="wtrack-profile__stat-value">
                        {bodyGoals.targetArmCm !== null ? `${bodyGoals.targetArmCm} cm` : '—'}
                      </span>
                    </div>
                    <div className="wtrack-profile__stat-tile">
                      <span className="wtrack-profile__readonly-label">Thighs</span>
                      <span className="wtrack-profile__stat-value">
                        {bodyGoals.targetThighCm !== null ? `${bodyGoals.targetThighCm} cm` : '—'}
                      </span>
                    </div>
                  </div>
                )}
              </form>
            </AppCard>

            {/* Card 3: Workout Split Setup */}
            <AppCard>
              <form
                className="wtrack-profile__card-form"
                onSubmit={(event) => void handleSaveSplitSetup(event)}
                noValidate
              >
                <div className="wtrack-profile__card-header">
                  <span className="wtrack-profile__section-label">Workout Split Setup</span>
                  {!editingSplitSetup ? (
                    <Button
                      size="small"
                      startIcon={<EditOutlinedIcon fontSize="small" />}
                      aria-label="Edit Workout Split Setup"
                      onClick={() => {
                        setSplitSetupFeedback(null);
                        setEditingSplitSetup(true);
                      }}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>

                {splitSetupFeedback ? (
                  <Alert severity={splitSetupFeedback.severity}>{splitSetupFeedback.message}</Alert>
                ) : null}

                {editingSplitSetup ? (
                  <>
                    <div className="wtrack-profile__field-grid">
                      <AppNumberInput
                        id="profile-split-working-days"
                        label="Working Days"
                        ariaLabel="Working Days"
                        value={workingDaysInput}
                        onChange={(next) => {
                          setWorkingDaysInput(next);
                          setSplitSetupFeedback(null);
                        }}
                        min={1}
                        max={MAX_SPLIT_CYCLE_DAYS}
                        step={1}
                        unit="days"
                        disabled={savingSplitSetup}
                      />
                      <AppNumberInput
                        id="profile-split-rest-days"
                        label="Rest Days"
                        ariaLabel="Rest Days"
                        value={restDaysInput}
                        onChange={(next) => {
                          setRestDaysInput(next);
                          setSplitSetupFeedback(null);
                        }}
                        min={0}
                        max={MAX_SPLIT_CYCLE_DAYS - 1}
                        step={1}
                        unit="days"
                        disabled={savingSplitSetup}
                      />
                    </div>

                    <div className="wtrack-profile__split-summary">
                      <Typography variant="body2" fontWeight={600}>
                        {workingDaysInput} working + {restDaysInput} rest = {splitCyclePreview}-day
                        repeating cycle
                      </Typography>
                      <AppBadge
                        label={`Allowed: ${MIN_SPLIT_CYCLE_DAYS}–${MAX_SPLIT_CYCLE_DAYS} days`}
                        tone={splitCompositionError ? 'warning' : 'secondary'}
                      />
                    </div>

                    {splitCompositionError ? (
                      <span role="alert" className="wtrack-profile__split-error">
                        {splitCompositionError}
                      </span>
                    ) : null}

                    <div className="wtrack-profile__actions">
                      {savedSplitDays.length > 0 ? (
                        <AppButton
                          label="Cancel"
                          variant="outlined"
                          color="inherit"
                          size="small"
                          disabled={savingSplitSetup}
                          onClick={handleCancelSplitSetup}
                        />
                      ) : null}
                      <AppButton
                        type="submit"
                        label="Save"
                        ariaLabel="Save Workout Split Setup"
                        size="small"
                        disabled={Boolean(splitCompositionError)}
                        loading={savingSplitSetup}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="wtrack-profile__stats-grid">
                      <div className="wtrack-profile__stat-tile">
                        <span className="wtrack-profile__readonly-label">Working Days</span>
                        <div className="wtrack-profile__readonly-value-row">
                          <span className="wtrack-profile__stat-value">{savedWorkoutDays}</span>
                          <span className="wtrack-profile__readonly-unit">days</span>
                        </div>
                      </div>
                      <div className="wtrack-profile__stat-tile">
                        <span className="wtrack-profile__readonly-label">Rest Days</span>
                        <div className="wtrack-profile__readonly-value-row">
                          <span className="wtrack-profile__stat-value">{savedRestDays}</span>
                          <span className="wtrack-profile__readonly-unit">days</span>
                        </div>
                      </div>
                    </div>

                    <div className="wtrack-profile__split-summary">
                      <Typography variant="body2" fontWeight={600}>
                        {savedWorkoutDays} working + {savedRestDays} rest = {savedSplitDays.length}
                        -day repeating cycle
                      </Typography>
                    </div>
                  </>
                )}
              </form>
            </AppCard>
          </div>
        );
      }

      case 'appearance':
        return (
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
                    <Typography variant="body1" fontWeight={600} component="span">
                      {option.title}
                    </Typography>
                  </span>

                  {selected ? (
                    <CheckCircleIcon color="primary" fontSize="small" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        );

      case 'apple-watch':
        return (
          <div className="wtrack-profile__form">
            {appleFeedback ? (
              <Alert severity={appleFeedback.severity}>{appleFeedback.message}</Alert>
            ) : null}

            <AppTextField
              id="apple-watch-device-name"
              label="Paired Watch Name"
              value={deviceNameInput}
              onChange={setDeviceNameInput}
              placeholder="e.g., Apple Watch Series 10"
              maxLength={MAX_APPLE_DEVICE_NAME_LENGTH}
              disabled={appleBusy}
            />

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
                    Wrist tap when rest between sets ends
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

            <div className="wtrack-profile__actions">
              <AppButton
                label={
                  apple.appleWatchConnected ? 'Disconnect Apple Watch' : 'Connect Apple Watch'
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
        );

      case 'apple-fitness':
        return (
          <div className="wtrack-profile__form">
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

            <Typography variant="caption" className="wtrack-profile__toggle-sub">
              Sync preferences are stored locally on this device and activate when paired with the
              iOS HealthKit bridge.
            </Typography>

            <div className="wtrack-profile__actions">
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
              {onBack ? (
                <div className="wtrack-profile__menu-topbar">
                  <button
                    type="button"
                    aria-label="Go back"
                    className="wtrack-profile__back-circle"
                    onClick={onBack}
                  >
                    <ArrowBackIcon fontSize="small" />
                  </button>
                </div>
              ) : null}

              <div className="wtrack-profile__hero">
                <div className="wtrack-profile__avatar-ring" aria-hidden="true">
                  {initials || <PersonOutlineIcon fontSize="large" />}
                </div>
                <h1 className="wtrack-profile__hero-name">
                  {snapshot.profile.name || 'Your Profile'}
                </h1>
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
              <div className="wtrack-profile__detail-header">
                <div className="wtrack-profile__detail-header-left">
                  {!isDesktop ? (
                    <button
                      type="button"
                      aria-label="Back to Profile"
                      className="wtrack-profile__back-circle"
                      onClick={() => setActiveSection(null)}
                    >
                      <ArrowBackIcon fontSize="small" />
                    </button>
                  ) : null}
                  {isDesktop ? (
                    <h2 className="wtrack-profile__detail-title">
                      {PROFILE_SECTION_TITLES[displayedDetailSection]}
                    </h2>
                  ) : (
                    <h1 className="wtrack-profile__detail-title">
                      {PROFILE_SECTION_TITLES[displayedDetailSection]}
                    </h1>
                  )}
                </div>

                {renderDetailHeaderBadge(displayedDetailSection)}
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
