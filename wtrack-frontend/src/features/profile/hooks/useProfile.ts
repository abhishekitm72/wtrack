import { useCallback, useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../../context/AuthContext/AuthContext.ts';
import {
  configureSplitComposition,
  createDefaultBodyStatsGoals,
  createDefaultNutritionGoals,
  createDefaultUserProfile,
  db,
  getAllBodyStats,
  getBodyStatsGoals,
  getNutritionGoals,
  getSplitState,
  getUserProfile,
  saveBodyStatsGoals,
  saveNutritionGoals,
  saveUserProfile,
  type BodyStatsGoals,
  type NutritionGoals,
  type SplitState,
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
  reload: () => Promise<void>;
}

function createInitialSnapshot(): ProfileSnapshot {
  return {
    profile: createDefaultUserProfile(),
    nutritionGoals: createDefaultNutritionGoals(),
    bodyStatsGoals: createDefaultBodyStatsGoals(),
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
  const auth = useContext(AuthContext);
  const lastSyncedAt = auth?.lastSyncedAt ?? null;

  const load = useCallback(async () => {
    try {
      const [profile, nutritionGoals, bodyStatsGoals, splitState, bodyStats] =
        await Promise.all([
          getUserProfile(database),
          getNutritionGoals(database),
          getBodyStatsGoals(database),
          getSplitState(database),
          getAllBodyStats(database),
        ]);
      setSnapshot({
        profile,
        nutritionGoals,
        bodyStatsGoals,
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
  }, [load, lastSyncedAt]);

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
          dateOfBirth: current.dateOfBirth ?? null,
          gender: current.gender ?? null,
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

  return {
    snapshot,
    loading,
    error,
    saveDetails,
    saveHeight,
    saveMealGoals,
    saveBodyGoals,
    saveSplitComposition,
    reload: load,
  };
}
