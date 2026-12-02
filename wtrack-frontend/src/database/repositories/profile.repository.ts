import {
  MAX_BODY_FAT_PERCENT,
  MAX_BODY_WEIGHT_KG,
  MAX_MEASUREMENT_CM,
  MIN_BODY_FAT_PERCENT,
  MIN_BODY_WEIGHT_KG,
  MIN_MEASUREMENT_CM,
} from '../../constants/bodyStats.constants.ts';
import {
  ACTIVE_APPLE_INTEGRATION_ID,
  ACTIVE_BODY_STATS_GOALS_ID,
  ACTIVE_USER_PROFILE_ID,
  MAX_APPLE_DEVICE_NAME_LENGTH,
  MAX_PROFILE_AGE,
  MAX_PROFILE_EMAIL_LENGTH,
  MAX_PROFILE_HEIGHT_CM,
  MAX_PROFILE_MOBILE_LENGTH,
  MAX_PROFILE_NAME_LENGTH,
  MIN_PROFILE_AGE,
  MIN_PROFILE_HEIGHT_CM,
} from '../../constants/profile.constants.ts';
import { db, type WTrackDatabase } from '../db.ts';
import type {
  AppleIntegrationSettings,
  BodyStatsGoals,
  UpdateAppleIntegrationInput,
  UpdateBodyStatsGoalsInput,
  UpdateUserProfileInput,
  UserProfile,
} from '../types.ts';

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10;
}

function validateOptionalGoal(
  value: number | null,
  min: number,
  max: number,
  label: string,
  unit: string,
): number | null {
  if (value === null) return null;
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max} ${unit}.`);
  }
  return roundTo1(value);
}

export function createDefaultUserProfile(): UserProfile {
  return {
    id: ACTIVE_USER_PROFILE_ID,
    name: '',
    age: null,
    heightCm: null,
    mobileNumber: '',
    email: '',
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultBodyStatsGoals(): BodyStatsGoals {
  return {
    id: ACTIVE_BODY_STATS_GOALS_ID,
    targetWeightKg: null,
    targetBodyFatPercent: null,
    targetWaistCm: null,
    targetChestCm: null,
    targetArmCm: null,
    targetThighCm: null,
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultAppleIntegration(): AppleIntegrationSettings {
  return {
    id: ACTIVE_APPLE_INTEGRATION_ID,
    appleWatchConnected: false,
    appleFitnessConnected: false,
    syncWorkouts: true,
    syncActiveCalories: true,
    syncHeartRate: true,
    syncActivityRings: true,
    syncBodyMeasurements: false,
    restTimerHaptics: true,
    deviceName: 'Apple Watch',
    lastSyncedAt: null,
    updatedAt: new Date().toISOString(),
  };
}

export async function getUserProfile(database: WTrackDatabase = db): Promise<UserProfile> {
  const existing = await database.userProfile.get(ACTIVE_USER_PROFILE_ID);
  if (!existing) {
    return createDefaultUserProfile();
  }
  return {
    ...existing,
    heightCm: existing.heightCm ?? null,
  };
}

export async function saveUserProfile(
  input: UpdateUserProfileInput,
  database: WTrackDatabase = db,
): Promise<UserProfile> {
  const existing = await database.userProfile.get(ACTIVE_USER_PROFILE_ID);
  const name = input.name.trim();
  const mobileNumber = input.mobileNumber.trim();
  const email = input.email.trim();

  if (name.length > MAX_PROFILE_NAME_LENGTH) {
    throw new Error(`Name must be at most ${MAX_PROFILE_NAME_LENGTH} characters.`);
  }
  if (mobileNumber.length > MAX_PROFILE_MOBILE_LENGTH) {
    throw new Error(`Mobile number must be at most ${MAX_PROFILE_MOBILE_LENGTH} characters.`);
  }
  if (email.length > MAX_PROFILE_EMAIL_LENGTH) {
    throw new Error(`Email must be at most ${MAX_PROFILE_EMAIL_LENGTH} characters.`);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }

  let age: number | null = null;
  if (input.age !== null) {
    if (!Number.isInteger(input.age) || input.age < MIN_PROFILE_AGE || input.age > MAX_PROFILE_AGE) {
      throw new Error(`Age must be a whole number between ${MIN_PROFILE_AGE} and ${MAX_PROFILE_AGE}.`);
    }
    age = input.age;
  }

  const heightCm =
    input.heightCm !== undefined
      ? validateOptionalGoal(
          input.heightCm,
          MIN_PROFILE_HEIGHT_CM,
          MAX_PROFILE_HEIGHT_CM,
          'Height',
          'cm',
        )
      : (existing?.heightCm ?? null);

  const profile: UserProfile = {
    id: ACTIVE_USER_PROFILE_ID,
    name,
    age,
    heightCm,
    mobileNumber,
    email,
    updatedAt: new Date().toISOString(),
  };

  await database.userProfile.put(profile);
  return profile;
}

export async function getBodyStatsGoals(database: WTrackDatabase = db): Promise<BodyStatsGoals> {
  const existing = await database.bodyStatsGoals.get(ACTIVE_BODY_STATS_GOALS_ID);
  return existing ?? createDefaultBodyStatsGoals();
}

export async function saveBodyStatsGoals(
  input: UpdateBodyStatsGoalsInput,
  database: WTrackDatabase = db,
): Promise<BodyStatsGoals> {
  const goals: BodyStatsGoals = {
    id: ACTIVE_BODY_STATS_GOALS_ID,
    targetWeightKg: validateOptionalGoal(
      input.targetWeightKg,
      MIN_BODY_WEIGHT_KG,
      MAX_BODY_WEIGHT_KG,
      'Target weight',
      'kg',
    ),
    targetBodyFatPercent: validateOptionalGoal(
      input.targetBodyFatPercent,
      MIN_BODY_FAT_PERCENT,
      MAX_BODY_FAT_PERCENT,
      'Target body fat',
      '%',
    ),
    targetWaistCm: validateOptionalGoal(
      input.targetWaistCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Target waist',
      'cm',
    ),
    targetChestCm: validateOptionalGoal(
      input.targetChestCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Target chest',
      'cm',
    ),
    targetArmCm: validateOptionalGoal(
      input.targetArmCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Target arms',
      'cm',
    ),
    targetThighCm: validateOptionalGoal(
      input.targetThighCm,
      MIN_MEASUREMENT_CM,
      MAX_MEASUREMENT_CM,
      'Target thighs',
      'cm',
    ),
    updatedAt: new Date().toISOString(),
  };

  await database.bodyStatsGoals.put(goals);
  return goals;
}

export async function getAppleIntegrationSettings(
  database: WTrackDatabase = db,
): Promise<AppleIntegrationSettings> {
  const existing = await database.appleIntegration.get(ACTIVE_APPLE_INTEGRATION_ID);
  return existing ?? createDefaultAppleIntegration();
}

export async function saveAppleIntegrationSettings(
  patch: UpdateAppleIntegrationInput,
  database: WTrackDatabase = db,
): Promise<AppleIntegrationSettings> {
  const current = await getAppleIntegrationSettings(database);
  const nextDeviceName =
    patch.deviceName !== undefined ? patch.deviceName.trim() : current.deviceName;

  if (nextDeviceName.length > MAX_APPLE_DEVICE_NAME_LENGTH) {
    throw new Error(`Device name must be at most ${MAX_APPLE_DEVICE_NAME_LENGTH} characters.`);
  }

  const next: AppleIntegrationSettings = {
    ...current,
    ...patch,
    id: ACTIVE_APPLE_INTEGRATION_ID,
    deviceName: nextDeviceName || 'Apple Watch',
    updatedAt: new Date().toISOString(),
  };

  await database.appleIntegration.put(next);
  return next;
}
