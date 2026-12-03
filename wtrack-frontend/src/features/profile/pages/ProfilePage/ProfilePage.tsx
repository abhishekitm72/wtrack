import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CakeOutlinedIcon from '@mui/icons-material/CakeOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloudSyncOutlinedIcon from '@mui/icons-material/CloudSyncOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import {
  Button,
  CircularProgress,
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
  AppToast,
  type AppToastState,
} from '../../../../components/index.ts';
import {
  MAX_MACRO_GOAL_G,
  MIN_NUTRITION_GOAL,
} from '../../../../constants/nutrition.constants.ts';
import {
  MAX_PROFILE_EMAIL_LENGTH,
  MAX_PROFILE_MOBILE_LENGTH,
  MAX_PROFILE_NAME_LENGTH,
  PROFILE_GENDER_OPTIONS,
} from '../../../../constants/profile.constants.ts';
import {
  MAX_SPLIT_CYCLE_DAYS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../../../constants/split.constants.ts';
import { useAuth } from '../../../../context/AuthContext/AuthContext.ts';
import { useAppTheme } from '../../../../context/ThemeContext/ThemeContext.ts';
import type { ThemePreference } from '../../../../styles/mui-theme.ts';
import { calculateAgeFromDob } from '../../../../utils/date.ts';
import { calculateCaloriesFromMacros } from '../../../meals/services/nutrition.service.ts';
import { AccountSection } from '../../components/AccountSection/AccountSection.tsx';
import { BmiCalculator } from '../../components/BmiCalculator/BmiCalculator.tsx';
import { useProfile } from '../../hooks/useProfile.ts';
import { calculateBmi } from '../../services/bmi.service.ts';
import {
  getProfileInitials,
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
    saveHeight,
    saveMealGoals,
    saveBodyGoals,
    saveSplitComposition,
  } = useProfile(database, onProfileUpdated);
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const { preference, resolvedMode, setThemePreference } = useAppTheme();

  const [activeSection, setActiveSection] = useState<ProfileSection | null>(initialSection);

  useEffect(() => {
    if (initialSection !== null) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  // Unified bottom-of-page toast notification
  const [toast, setToast] = useState<AppToastState | null>(null);
  const showToast = (severity: AppToastState['severity'], message: string) => {
    setToast({ id: Date.now() + Math.random(), severity, message });
  };

  useEffect(() => {
    if (error) {
      showToast('error', error);
    }
  }, [error]);

  // User Details state
  const [nameInput, setNameInput] = useState('');
  const [dateOfBirthInput, setDateOfBirthInput] = useState('');
  const [genderInput, setGenderInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);

  // Meal Goals card state
  const [proteinGoal, setProteinGoal] = useState(snapshot.nutritionGoals.proteinGrams);
  const [carbsGoal, setCarbsGoal] = useState(snapshot.nutritionGoals.carbsGrams);
  const [fatGoal, setFatGoal] = useState(snapshot.nutritionGoals.fatGrams);
  const [editingMealGoals, setEditingMealGoals] = useState(false);
  const [savingMealGoals, setSavingMealGoals] = useState(false);

  // Body Stats Goals card state
  const [targetWeightInput, setTargetWeightInput] = useState('');
  const [targetBodyFatInput, setTargetBodyFatInput] = useState('');
  const [targetWaistInput, setTargetWaistInput] = useState('');
  const [targetChestInput, setTargetChestInput] = useState('');
  const [targetArmInput, setTargetArmInput] = useState('');
  const [targetThighInput, setTargetThighInput] = useState('');
  const [editingBodyGoals, setEditingBodyGoals] = useState(false);
  const [savingBodyGoals, setSavingBodyGoals] = useState(false);

  // Workout Split Setup card state
  const [workingDaysInput, setWorkingDaysInput] = useState<number>(DEFAULT_WORKING_DAYS);
  const [restDaysInput, setRestDaysInput] = useState<number>(DEFAULT_REST_DAYS);
  const [editingSplitSetup, setEditingSplitSetup] = useState(false);
  const [savingSplitSetup, setSavingSplitSetup] = useState(false);

  useEffect(() => {
    setNameInput(snapshot.profile.name);
    setDateOfBirthInput(snapshot.profile.dateOfBirth ?? '');
    setGenderInput(snapshot.profile.gender ?? '');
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
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSaveDetails = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingDetails(true);
    try {
      await saveDetails({
        name: nameInput,
        dateOfBirth: dateOfBirthInput || null,
        gender: genderInput || null,
        mobileNumber: mobileInput,
        email: emailInput,
      });
      showToast('success', 'User details saved.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to save user details.',
      );
    } finally {
      setSavingDetails(false);
    }
  };

  const splitCompositionError = validateSplitComposition(workingDaysInput, restDaysInput);
  const splitCyclePreview = workingDaysInput + restDaysInput;

  const handleSaveMealGoals = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingMealGoals(true);
    try {
      const computedCalories = calculateCaloriesFromMacros(proteinGoal, carbsGoal, fatGoal);
      await saveMealGoals({
        calories: computedCalories,
        proteinGrams: proteinGoal,
        carbsGrams: carbsGoal,
        fatGrams: fatGoal,
      });
      setEditingMealGoals(false);
      showToast('success', 'Meal goals saved.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to save meal goals.',
      );
    } finally {
      setSavingMealGoals(false);
    }
  };

  const handleCancelMealGoals = () => {
    setProteinGoal(snapshot.nutritionGoals.proteinGrams);
    setCarbsGoal(snapshot.nutritionGoals.carbsGrams);
    setFatGoal(snapshot.nutritionGoals.fatGrams);
    setEditingMealGoals(false);
  };

  const handleSaveBodyGoals = async (event?: FormEvent) => {
    event?.preventDefault();
    setSavingBodyGoals(true);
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
      showToast('success', 'Body stats goals saved.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to save body stats goals.',
      );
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
    setEditingBodyGoals(false);
  };

  const handleSaveSplitSetup = async (event?: FormEvent) => {
    event?.preventDefault();
    if (splitCompositionError) {
      showToast('error', splitCompositionError);
      return;
    }
    setSavingSplitSetup(true);
    try {
      await saveSplitComposition(workingDaysInput, restDaysInput);
      setEditingSplitSetup(false);
      showToast('success', 'Workout split setup saved.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to save split setup.',
      );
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
  };

  const handleSaveHeight = async (heightCm: number | null) => {
    try {
      await saveHeight(heightCm);
      showToast('success', 'Height saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save height.');
    }
  };

  const initials = getProfileInitials(snapshot.profile.name);
  const calculatedCalories = calculateCaloriesFromMacros(proteinGoal, carbsGoal, fatGoal);
  const savedBmi =
    snapshot.profile.heightCm && snapshot.latestWeightKg
      ? calculateBmi(snapshot.latestWeightKg, snapshot.profile.heightCm)
      : null;

  const primaryMenuItems: MenuEntry[] = [
    {
      id: 'account',
      label: 'Account & Cloud Sync',
      hint: user?.email ?? 'Signed in',
      icon: <CloudSyncOutlinedIcon fontSize="small" />,
    },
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
      id: 'bmi',
      label: 'BMI Calculator',
      hint: savedBmi ? `${savedBmi.bmi.toFixed(1)} · ${savedBmi.label}` : undefined,
      icon: <MonitorWeightOutlinedIcon fontSize="small" />,
    },
    {
      id: 'appearance',
      label: 'Appearance',
      hint: preference === 'system' ? `System (${resolvedMode})` : preference === 'dark' ? 'Dark' : 'Light',
      icon: <PaletteOutlinedIcon fontSize="small" />,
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
          <span className="wtrack-profile__arrow-circle">
            <ArrowForwardIcon fontSize="small" />
          </span>
        </span>
      </button>
    );
  };

  const renderDetailContent = (section: ProfileSection) => {
    switch (section) {
      case 'account':
        return <AccountSection />;

      case 'user-details': {
        const computedAge = calculateAgeFromDob(dateOfBirthInput) ?? snapshot.profile.age;
        return (
          <form
            className="wtrack-profile__form"
            onSubmit={(event) => void handleSaveDetails(event)}
            noValidate
          >
            <div className="wtrack-profile__field-grid">
              <AppTextField
                id="profile-name"
                label="Full Name"
                value={nameInput}
                onChange={setNameInput}
                placeholder="e.g., Alex Morgan"
                maxLength={MAX_PROFILE_NAME_LENGTH}
                disabled={savingDetails}
              />

              <AppTextField
                id="profile-dob"
                label="Date of Birth"
                type="date"
                value={dateOfBirthInput}
                onChange={setDateOfBirthInput}
                shrinkLabel
                helperText={
                  computedAge !== null ? `Calculated age: ${computedAge} years` : undefined
                }
                disabled={savingDetails}
              />

              <AppTextField
                id="profile-gender"
                label="Gender"
                select
                options={PROFILE_GENDER_OPTIONS}
                value={genderInput}
                onChange={setGenderInput}
                disabled={savingDetails}
              />

              <AppTextField
                id="profile-mobile"
                label="Mobile Number"
                type="tel"
                value={mobileInput}
                onChange={setMobileInput}
                placeholder="e.g., +91 98765 43210"
                maxLength={MAX_PROFILE_MOBILE_LENGTH}
                disabled={savingDetails}
              />

              <AppTextField
                id="profile-email"
                label="Email"
                type="email"
                value={emailInput}
                onChange={setEmailInput}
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
      }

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
                      onClick={() => setEditingMealGoals(true)}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>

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
                        onChange={setProteinGoal}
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
                        onChange={setCarbsGoal}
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
                        onChange={setFatGoal}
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
                      onClick={() => setEditingBodyGoals(true)}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>

                {editingBodyGoals ? (
                  <>
                    <div className="wtrack-profile__field-grid">
                      <AppTextField
                        id="profile-goal-weight"
                        label="Target Weight (kg)"
                        type="number"
                        value={targetWeightInput}
                        onChange={setTargetWeightInput}
                        placeholder="e.g., 72.0"
                        disabled={savingBodyGoals}
                      />
                      <AppTextField
                        id="profile-goal-bodyfat"
                        label="Target Body Fat (%)"
                        type="number"
                        value={targetBodyFatInput}
                        onChange={setTargetBodyFatInput}
                        placeholder="e.g., 14.0"
                        disabled={savingBodyGoals}
                      />
                      <AppTextField
                        id="profile-goal-waist"
                        label="Target Waist (cm)"
                        type="number"
                        value={targetWaistInput}
                        onChange={setTargetWaistInput}
                        placeholder="e.g., 78.0"
                        disabled={savingBodyGoals}
                      />
                      <AppTextField
                        id="profile-goal-chest"
                        label="Target Chest (cm)"
                        type="number"
                        value={targetChestInput}
                        onChange={setTargetChestInput}
                        placeholder="e.g., 104.0"
                        disabled={savingBodyGoals}
                      />
                      <AppTextField
                        id="profile-goal-arms"
                        label="Target Arms (cm)"
                        type="number"
                        value={targetArmInput}
                        onChange={setTargetArmInput}
                        placeholder="e.g., 38.0"
                        disabled={savingBodyGoals}
                      />
                      <AppTextField
                        id="profile-goal-thighs"
                        label="Target Thighs (cm)"
                        type="number"
                        value={targetThighInput}
                        onChange={setTargetThighInput}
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
                      onClick={() => setEditingSplitSetup(true)}
                    >
                      Edit
                    </Button>
                  ) : null}
                </div>

                {editingSplitSetup ? (
                  <>
                    <div className="wtrack-profile__field-grid">
                      <AppNumberInput
                        id="profile-split-working-days"
                        label="Working Days"
                        ariaLabel="Working Days"
                        value={workingDaysInput}
                        onChange={setWorkingDaysInput}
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
                        onChange={setRestDaysInput}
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

      case 'bmi':
        return (
          <BmiCalculator
            savedHeightCm={snapshot.profile.heightCm ?? null}
            latestWeightKg={snapshot.latestWeightKg}
            fallbackWeightKg={snapshot.bodyStatsGoals.targetWeightKg}
            onSaveHeight={handleSaveHeight}
          />
        );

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
    }
  };

  return (
    <section
      className="wtrack-profile page-container page-container--wide"
      aria-label="Profile"
    >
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
                {(calculateAgeFromDob(snapshot.profile.dateOfBirth) ?? snapshot.profile.age) !==
                  null || snapshot.profile.mobileNumber ? (
                  <div className="wtrack-profile__hero-meta">
                    {(calculateAgeFromDob(snapshot.profile.dateOfBirth) ?? snapshot.profile.age) !==
                    null ? (
                      <span className="wtrack-profile__hero-chip">
                        <CakeOutlinedIcon fontSize="inherit" />
                        <span>
                          {calculateAgeFromDob(snapshot.profile.dateOfBirth) ??
                            snapshot.profile.age}{' '}
                          yrs
                        </span>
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
              </nav>

              <div className="wtrack-profile__logout-row">
                <AppButton
                  label="Log Out"
                  variant="outlined"
                  color="error"
                  startIcon={<LogoutIcon />}
                  loading={loggingOut}
                  onClick={() => void handleLogout()}
                />
              </div>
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
              </div>

              <div className="wtrack-profile__detail-body">
                {renderDetailContent(displayedDetailSection)}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <AppToast
        open={Boolean(toast)}
        toastKey={toast?.id}
        severity={toast?.severity}
        message={toast?.message ?? null}
        onClose={() => setToast(null)}
      />
    </section>
  );
}
