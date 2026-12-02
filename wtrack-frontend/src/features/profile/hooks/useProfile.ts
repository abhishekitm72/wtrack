import { useCallback, useEffect, useState } from 'react';
import {
  configureSplitComposition,
  createDefaultAppleIntegration,
  createDefaultBodyStatsGoals,
  createDefaultNutritionGoals,
  createDefaultUserProfile,
  db,
  getAllBodyStats,
  getAppleIntegrationSettings,
  getBodyStatsGoals,
  getNutritionGoals,
  getSplitState,
  getUserProfile,
  saveAppleIntegrationSettings,
  saveBodyStatsGoals,
  saveNutritionGoals,
  saveUserProfile,
  type AppleIntegrationSettings,
  type BodyStatsGoals,
  type NutritionGoals,
  type SplitState,
  type UpdateAppleIntegrationInput,
  type UpdateBodyStatsGoalsInput,
  type UpdateNutritionGoalsInput,
  type UpdateUserProfileInput,
  type UserProfile,
  type WTrackDatabase,
} from '../../../database/index.ts';

export interface ProfileSnapshot {
  profile: UserProfile;
  nutritionGoals: NutritionGoals;
  bodyStatsGoals: BodyStatsGoals;
  appleIntegration: AppleIntegrationSettings;
  splitState: SplitState;
  latestWeightKg: number | null;
}

export interface UseProfileResult {
  snapshot: ProfileSnapshot;
  loading: boolean;
  error: string | null;
  saveDetails: (input: UpdateUserProfileInput) => Promise<UserProfile>;
  saveHeight: (heightCm: number | null) => Promise<UserProfile>;
  saveMealGoals: (input: UpdateNutritionGoalsInput) => Promise<NutritionGoals>;
  saveBodyGoals: (input: UpdateBodyStatsGoalsInput) => Promise<BodyStatsGoals>;
  saveSplitComposition: (workingDays: number, restDays: number) => Promise<SplitState>;
  saveAppleSettings: (patch: UpdateAppleIntegrationInput) => Promise<AppleIntegrationSettings>;
}

function createInitialSnapshot(): ProfileSnapshot {
  return {
    profile: createDefaultUserProfile(),
    nutritionGoals: createDefaultNutritionGoals(),
    bodyStatsGoals: createDefaultBodyStatsGoals(),
    appleIntegration: createDefaultAppleIntegration(),
    splitState: { cycleLength: 0, cycleStartDate: null, days: [] },
    latestWeightKg: null,
  };
}

export function useProfile(
  database: WTrackDatabase = db,
  onProfileUpdated?: (profile: UserProfile) => void,
): UseProfileResult {
  const [snapshot, setSnapshot] = useState<ProfileSnapshot>(() => createInitialSnapshot());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [profile, nutritionGoals, bodyStatsGoals, appleIntegration, splitState, bodyStats] =
        await Promise.all([
          getUserProfile(database),
          getNutritionGoals(database),
          getBodyStatsGoals(database),
          getAppleIntegrationSettings(database),
          getSplitState(database),
          getAllBodyStats(database),
        ]);
      setSnapshot({
        profile,
        nutritionGoals,
        bodyStatsGoals,
        appleIntegration,
        splitState,
        latestWeightKg: bodyStats[0]?.bodyWeightKg ?? null,
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveDetails = useCallback(
    async (input: UpdateUserProfileInput) => {
      const saved = await saveUserProfile(input, database);
      setSnapshot((prev) => ({ ...prev, profile: saved }));
      onProfileUpdated?.(saved);
      return saved;
    },
    [database, onProfileUpdated],
  );

  const saveHeight = useCallback(
    async (heightCm: number | null) => {
      const current = await getUserProfile(database);
      const saved = await saveUserProfile(
        {
          name: current.name,
          age: current.age,
          heightCm,
          mobileNumber: current.mobileNumber,
          email: current.email,
        },
        database,
      );
      setSnapshot((prev) => ({ ...prev, profile: saved }));
      onProfileUpdated?.(saved);
      return saved;
    },
    [database, onProfileUpdated],
  );

  const saveMealGoals = useCallback(
    async (input: UpdateNutritionGoalsInput) => {
      const saved = await saveNutritionGoals(input, database);
      setSnapshot((prev) => ({ ...prev, nutritionGoals: saved }));
      return saved;
    },
    [database],
  );

  const saveBodyGoals = useCallback(
    async (input: UpdateBodyStatsGoalsInput) => {
      const saved = await saveBodyStatsGoals(input, database);
      setSnapshot((prev) => ({ ...prev, bodyStatsGoals: saved }));
      return saved;
    },
    [database],
  );

  const saveSplitComposition = useCallback(
    async (workingDays: number, restDays: number) => {
      const saved = await configureSplitComposition(workingDays, restDays, database);
      setSnapshot((prev) => ({ ...prev, splitState: saved }));
      return saved;
    },
    [database],
  );

  const saveAppleSettings = useCallback(
    async (patch: UpdateAppleIntegrationInput) => {
      const saved = await saveAppleIntegrationSettings(patch, database);
      setSnapshot((prev) => ({ ...prev, appleIntegration: saved }));
      return saved;
    },
    [database],
  );

  return {
    snapshot,
    loading,
    error,
    saveDetails,
    saveHeight,
    saveMealGoals,
    saveBodyGoals,
    saveSplitComposition,
    saveAppleSettings,
  };
}
