import { useCallback, useEffect, useState } from 'react';
import {
  createBodyStat,
  createDefaultNutritionGoals,
  db,
  deleteBodyStat,
  getAllBodyStats,
  getAllRestOverrideDates,
  getBodyStatsGoals,
  getNutritionGoals,
  getNutritionRangeLogs,
  getSplitState,
  getWorkoutRangeSessions,
  setCycleStartDate,
  updateBodyStat,
  type BodyStatCheckIn,
  type BodyStatsGoals,
  type CreateBodyStatInput,
  type DailyMealLogWithSlots,
  type NutritionGoals,
  type SplitState,
  type WorkoutSessionMetrics,
  type WTrackDatabase,
} from '../../../database/index.ts';
import {
  addCalendarDays,
  getDaysInMonth,
  makeLocalDateKey,
  parseLocalDateKey,
  toLocalDateKey,
} from '../../../utils/date.ts';

export interface YouTrendsData {
  splitState: SplitState;
  goals: NutritionGoals;
  bodyStatsGoals: BodyStatsGoals;
  checkIns: BodyStatCheckIn[];
  allRestOverrideDates: string[];
  weeklyMealLogs: DailyMealLogWithSlots[];
  monthMealLogs: DailyMealLogWithSlots[];
  monthSessions: WorkoutSessionMetrics[];
}

export interface UseYouTrendsResult {
  todayDateKey: string;
  selectedYear: number;
  selectedMonth: number;
  data: YouTrendsData | null;
  isLoading: boolean;
  error: string | null;
  goToPrevMonth: () => void;
  goToNextMonth: () => void;
  refresh: () => Promise<void>;
  saveBodyStat: (payload: CreateBodyStatInput, editingId: string | null) => Promise<void>;
  removeBodyStat: (id: string) => Promise<void>;
  updateCycleStartDate: (nextDateKey: string) => Promise<void>;
}

export function useYouTrends(
  dateKey?: string,
  database: WTrackDatabase = db,
): UseYouTrendsResult {
  const effectiveToday = dateKey ?? toLocalDateKey(new Date());
  const initialParts = parseLocalDateKey(effectiveToday);

  const [selectedYear, setSelectedYear] = useState<number>(initialParts.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(initialParts.month);
  const [data, setData] = useState<YouTrendsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const weekStart = addCalendarDays(effectiveToday, -6);
      const monthStart = makeLocalDateKey(selectedYear, selectedMonth, 1);
      const monthEnd = makeLocalDateKey(
        selectedYear,
        selectedMonth,
        getDaysInMonth(selectedYear, selectedMonth),
      );

      const [
        splitState,
        goals,
        bodyStatsGoals,
        checkIns,
        allRestOverrideDates,
        weeklyMealLogs,
        monthMealLogs,
        monthSessions,
      ] = await Promise.all([
        getSplitState(database),
        getNutritionGoals(database),
        getBodyStatsGoals(database),
        getAllBodyStats(database),
        getAllRestOverrideDates(database),
        getNutritionRangeLogs(weekStart, effectiveToday, database),
        getNutritionRangeLogs(monthStart, monthEnd, database),
        getWorkoutRangeSessions(monthStart, monthEnd, database),
      ]);

      setData({
        splitState,
        goals: goals ?? createDefaultNutritionGoals(),
        bodyStatsGoals,
        checkIns,
        allRestOverrideDates,
        weeklyMealLogs,
        monthMealLogs,
        monthSessions,
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trends.');
    } finally {
      setIsLoading(false);
    }
  }, [effectiveToday, selectedYear, selectedMonth, database]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const goToPrevMonth = useCallback(() => {
    setSelectedMonth((prevMonth) => {
      if (prevMonth === 1) {
        setSelectedYear((y) => y - 1);
        return 12;
      }
      return prevMonth - 1;
    });
  }, []);

  const goToNextMonth = useCallback(() => {
    setSelectedMonth((prevMonth) => {
      if (prevMonth === 12) {
        setSelectedYear((y) => y + 1);
        return 1;
      }
      return prevMonth + 1;
    });
  }, []);

  const saveBodyStat = useCallback(
    async (payload: CreateBodyStatInput, editingId: string | null) => {
      if (editingId) {
        await updateBodyStat(editingId, payload, database);
      } else {
        await createBodyStat(payload, database);
      }
      await loadData();
    },
    [database, loadData],
  );

  const removeBodyStat = useCallback(
    async (id: string) => {
      await deleteBodyStat(id, database);
      await loadData();
    },
    [database, loadData],
  );

  const updateCycleStartDate = useCallback(
    async (nextDateKey: string) => {
      await setCycleStartDate(nextDateKey, database);
      await loadData();
    },
    [database, loadData],
  );

  return {
    todayDateKey: effectiveToday,
    selectedYear,
    selectedMonth,
    data,
    isLoading,
    error,
    goToPrevMonth,
    goToNextMonth,
    refresh: loadData,
    saveBodyStat,
    removeBodyStat,
    updateCycleStartDate,
  };
}
