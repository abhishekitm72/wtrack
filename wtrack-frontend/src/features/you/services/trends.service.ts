import {
  MAX_BODY_FAT_PERCENT,
  MAX_BODY_STAT_NOTE_LENGTH,
  MAX_BODY_WEIGHT_KG,
  MAX_MEASUREMENT_CM,
  MIN_BODY_FAT_PERCENT,
  MIN_BODY_WEIGHT_KG,
  MIN_MEASUREMENT_CM,
  WEEKLY_TREND_DAYS,
  type BodyTrendMetricKey,
  type BodyTrendTimeframe,
  type NutritionTrendMetricKey,
} from '../../../constants/bodyStats.constants.ts';
import type {
  BodyStatCheckIn,
  CreateBodyStatInput,
  DailyMealLogWithSlots,
  NutritionGoals,
  SplitState,
  WorkoutSessionMetrics,
} from '../../../database/index.ts';
import {
  addCalendarDays,
  formatShortWeekday,
  getDaysInMonth,
  getWeekdayIndex,
  makeLocalDateKey,
  parseLocalDateKey,
} from '../../../utils/date.ts';
import { sumLoggedItemMacros } from '../../meals/services/nutrition.service.ts';
import { getSplitDayDisplayName } from '../../split/services/split.service.ts';
import { resolveScheduledSplitDay } from '../../today/services/splitCycle.service.ts';

export interface WeeklyNutritionDayPoint {
  date: string;
  weekdayLabel: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  hasLoggedMeals: boolean;
  value: number;
}

export interface WeeklyNutritionSeries {
  days: WeeklyNutritionDayPoint[];
  loggedDaysCount: number;
  totalDays: number;
  averageValue: number;
  goalValue: number;
  maxValue: number;
}

export function getNutritionGoalForMetric(
  goals: NutritionGoals,
  metric: NutritionTrendMetricKey,
): number {
  switch (metric) {
    case 'calories':
      return goals.calories;
    case 'proteinGrams':
      return goals.proteinGrams;
    case 'carbsGrams':
      return goals.carbsGrams;
    case 'fatGrams':
      return goals.fatGrams;
  }
}

/**
 * Builds the trailing 7-day (inclusive of `endDateKey`) nutrition trend series.
 */
export function buildWeeklyNutritionSeries(
  endDateKey: string,
  rangeLogs: readonly DailyMealLogWithSlots[],
  goals: NutritionGoals,
  metric: NutritionTrendMetricKey,
): WeeklyNutritionSeries {
  const byDate = new Map(rangeLogs.map((entry) => [entry.log.date, entry]));
  const days: WeeklyNutritionDayPoint[] = [];
  let loggedDaysCount = 0;
  let sumLoggedMetric = 0;

  for (let offset = WEEKLY_TREND_DAYS - 1; offset >= 0; offset -= 1) {
    const date = addCalendarDays(endDateKey, -offset);
    const entry = byDate.get(date);
    const allItems = entry ? entry.slots.flatMap((slot) => slot.items) : [];
    const hasLoggedMeals = allItems.length > 0;
    const totals = sumLoggedItemMacros(allItems);

    const value =
      metric === 'calories'
        ? totals.calories
        : metric === 'proteinGrams'
          ? totals.proteinGrams
          : metric === 'carbsGrams'
            ? totals.carbsGrams
            : totals.fatGrams;

    if (hasLoggedMeals) {
      loggedDaysCount += 1;
      sumLoggedMetric += value;
    }

    days.push({
      date,
      weekdayLabel: formatShortWeekday(date),
      calories: totals.calories,
      proteinGrams: totals.proteinGrams,
      carbsGrams: totals.carbsGrams,
      fatGrams: totals.fatGrams,
      hasLoggedMeals,
      value,
    });
  }

  const goalValue = getNutritionGoalForMetric(goals, metric);
  const averageValue =
    loggedDaysCount > 0
      ? metric === 'calories'
        ? Math.round(sumLoggedMetric / loggedDaysCount)
        : Math.round((sumLoggedMetric / loggedDaysCount) * 10) / 10
      : 0;

  const maxDayValue = days.reduce((max, d) => Math.max(max, d.value), 0);
  const maxValue = Math.max(maxDayValue, goalValue, 1);

  return {
    days,
    loggedDaysCount,
    totalDays: WEEKLY_TREND_DAYS,
    averageValue,
    goalValue,
    maxValue,
  };
}

export type CalendarDayStatus = 'done' | 'planned' | 'rest' | 'none';

export interface MonthlyCalendarCell {
  date: string;
  dayNumber: number;
  status: CalendarDayStatus;
  label: string;
  isToday: boolean;
  totalSets: number;
  totalVolumeKg: number;
}

export interface MonthlyCalendarData {
  year: number;
  month: number;
  leadingEmptyCells: number;
  cells: MonthlyCalendarCell[];
  doneCount: number;
  plannedCount: number;
  restCount: number;
  scheduledWorkoutCount: number;
  totalSets: number;
  totalVolumeKg: number;
}

/**
 * Generates the monthly calendar grid and training summary for `(year, month)` (1-indexed month).
 * Uses `resolveScheduledSplitDay` with all rest-override dates so cycle shifting matches Today.
 */
export function buildMonthlyCalendarData(params: {
  year: number;
  month: number;
  todayDateKey: string;
  splitState: SplitState;
  monthSessions: readonly WorkoutSessionMetrics[];
  allRestOverrideDates: readonly string[];
}): MonthlyCalendarData {
  const { year, month, todayDateKey, splitState, monthSessions, allRestOverrideDates } = params;
  const daysInMonth = getDaysInMonth(year, month);
  const firstDateKey = makeLocalDateKey(year, month, 1);
  const leadingEmptyCells = getWeekdayIndex(firstDateKey);

  const sessionByDate = new Map(monthSessions.map((m) => [m.session.date, m]));
  const hasSplit = splitState.days.length > 0;
  const cycleStartDate = splitState.cycleStartDate ?? todayDateKey;

  const cells: MonthlyCalendarCell[] = [];
  let doneCount = 0;
  let plannedCount = 0;
  let restCount = 0;
  let totalSets = 0;
  let totalVolumeKg = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = makeLocalDateKey(year, month, day);
    const metrics = sessionByDate.get(date);

    let status: CalendarDayStatus = 'none';
    let label = '';

    if (metrics?.session.isRestOverride) {
      status = 'rest';
      label = 'Rest Taken';
      restCount += 1;
    } else if (metrics?.hasWorkoutActivity) {
      status = 'done';
      label = metrics.session.workoutName;
      doneCount += 1;
    } else if (hasSplit) {
      const resolved = resolveScheduledSplitDay({
        targetDate: date,
        cycleStartDate,
        days: splitState.days,
        restOverrideDates: allRestOverrideDates,
      });
      if (resolved) {
        if (resolved.isScheduledRest) {
          status = 'rest';
          label = getSplitDayDisplayName(resolved.splitDay);
          restCount += 1;
        } else {
          status = 'planned';
          label = getSplitDayDisplayName(resolved.splitDay);
          plannedCount += 1;
        }
      }
    }

    const daySets = metrics?.totalSets ?? 0;
    const dayVolume = metrics?.totalVolumeKg ?? 0;
    totalSets += daySets;
    totalVolumeKg += dayVolume;

    cells.push({
      date,
      dayNumber: day,
      status,
      label,
      isToday: date === todayDateKey,
      totalSets: daySets,
      totalVolumeKg: dayVolume,
    });
  }

  return {
    year,
    month,
    leadingEmptyCells,
    cells,
    doneCount,
    plannedCount,
    restCount,
    scheduledWorkoutCount: doneCount + plannedCount,
    totalSets,
    totalVolumeKg,
  };
}

export interface MonthlyNutritionSummary {
  loggedDaysCount: number;
  avgCalories: number;
  avgProteinGrams: number;
}

export function buildMonthlyNutritionSummary(
  monthLogs: readonly DailyMealLogWithSlots[],
): MonthlyNutritionSummary {
  let loggedDaysCount = 0;
  let sumCalories = 0;
  let sumProtein = 0;

  for (const entry of monthLogs) {
    const items = entry.slots.flatMap((slot) => slot.items);
    if (items.length === 0) continue;
    const totals = sumLoggedItemMacros(items);
    loggedDaysCount += 1;
    sumCalories += totals.calories;
    sumProtein += totals.proteinGrams;
  }

  if (loggedDaysCount === 0) {
    return { loggedDaysCount: 0, avgCalories: 0, avgProteinGrams: 0 };
  }

  return {
    loggedDaysCount,
    avgCalories: Math.round(sumCalories / loggedDaysCount),
    avgProteinGrams: Math.round((sumProtein / loggedDaysCount) * 10) / 10,
  };
}

export interface MonthlyBodyStatsSummary {
  checkInCount: number;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
}

export function buildMonthlyBodyStatsSummary(
  checkIns: readonly BodyStatCheckIn[],
  year: number,
  month: number,
): MonthlyBodyStatsSummary {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthEntries = checkIns
    .filter((entry) => entry.date.startsWith(prefix))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  if (monthEntries.length === 0) {
    return { checkInCount: 0, latestWeightKg: null, weightDeltaKg: null };
  }

  const first = monthEntries[0];
  const latest = monthEntries[monthEntries.length - 1];
  const delta =
    monthEntries.length >= 2
      ? Math.round((latest.bodyWeightKg - first.bodyWeightKg) * 10) / 10
      : null;

  return {
    checkInCount: monthEntries.length,
    latestWeightKg: latest.bodyWeightKg,
    weightDeltaKg: delta,
  };
}

export interface BodyTrendPoint {
  id: string;
  date: string;
  value: number;
}

export interface BodyTrendSeries {
  points: BodyTrendPoint[];
  latestValue: number | null;
  deltaValue: number | null;
  minValue: number;
  maxValue: number;
  targetWeightKg: number | null;
}

function getTimeframeCutoffDate(
  referenceDateKey: string,
  timeframe: BodyTrendTimeframe,
): string | null {
  if (timeframe === 'All') return null;
  const { year, month, day } = parseLocalDateKey(referenceDateKey);
  const monthsBack = timeframe === '1M' ? 1 : timeframe === '3M' ? 3 : 6;
  const target = new Date(Date.UTC(year, month - 1 - monthsBack, day));
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, '0');
  const d = String(target.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildBodyTrendSeries(
  checkIns: readonly BodyStatCheckIn[],
  metric: BodyTrendMetricKey,
  timeframe: BodyTrendTimeframe,
  referenceDateKey: string,
): BodyTrendSeries {
  const cutoff = getTimeframeCutoffDate(referenceDateKey, timeframe);

  const sortedAsc = [...checkIns].sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );

  // Latest known target weight across all check-ins (for optional dashed target line on Weight chart)
  let targetWeightKg: number | null = null;
  for (let i = sortedAsc.length - 1; i >= 0; i -= 1) {
    if (sortedAsc[i].targetWeightKg !== null) {
      targetWeightKg = sortedAsc[i].targetWeightKg;
      break;
    }
  }

  const points: BodyTrendPoint[] = [];
  for (const entry of sortedAsc) {
    if (cutoff && entry.date < cutoff) {
      continue;
    }
    const rawVal = entry[metric];
    if (rawVal === null || rawVal === undefined) {
      continue;
    }
    points.push({
      id: entry.id,
      date: entry.date,
      value: rawVal,
    });
  }

  if (points.length === 0) {
    return {
      points: [],
      latestValue: null,
      deltaValue: null,
      minValue: 0,
      maxValue: 0,
      targetWeightKg: metric === 'bodyWeightKg' ? targetWeightKg : null,
    };
  }

  const values = points.map((p) => p.value);
  if (metric === 'bodyWeightKg' && targetWeightKg !== null) {
    values.push(targetWeightKg);
  }
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const latestValue = points[points.length - 1].value;
  const deltaValue =
    points.length >= 2
      ? Math.round((latestValue - points[0].value) * 10) / 10
      : null;

  return {
    points,
    latestValue,
    deltaValue,
    minValue,
    maxValue,
    targetWeightKg: metric === 'bodyWeightKg' ? targetWeightKg : null,
  };
}

export interface BodyStatFormDraft {
  date: string;
  bodyWeightKg: string;
  bodyFatPercent: string;
  neckCm: string;
  chestCm: string;
  bellyCm: string;
  waistCm: string;
  hipCm: string;
  leftArmCm: string;
  rightArmCm: string;
  leftThighCm: string;
  rightThighCm: string;
  targetWeightKg: string;
  note: string;
}

export interface BodyStatFormValidation {
  isValid: boolean;
  errors: Partial<Record<keyof BodyStatFormDraft, string>>;
  payload: CreateBodyStatInput | null;
}

function parseOptionalNumericField(
  raw: string,
  min: number,
  max: number,
  unit: string,
): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: null };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return { value: null, error: `Must be ${min}–${max} ${unit}` };
  }
  return { value: Math.round(parsed * 10) / 10 };
}

export function validateBodyStatForm(draft: BodyStatFormDraft): BodyStatFormValidation {
  const errors: Partial<Record<keyof BodyStatFormDraft, string>> = {};

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date.trim())) {
    errors.date = 'Select a valid date';
  }

  const weightTrimmed = draft.bodyWeightKg.trim();
  const parsedWeight = Number(weightTrimmed);
  if (
    !weightTrimmed ||
    !Number.isFinite(parsedWeight) ||
    parsedWeight < MIN_BODY_WEIGHT_KG ||
    parsedWeight > MAX_BODY_WEIGHT_KG
  ) {
    errors.bodyWeightKg = `Enter weight (${MIN_BODY_WEIGHT_KG}–${MAX_BODY_WEIGHT_KG} kg)`;
  }

  const bodyFat = parseOptionalNumericField(
    draft.bodyFatPercent,
    MIN_BODY_FAT_PERCENT,
    MAX_BODY_FAT_PERCENT,
    '%',
  );
  if (bodyFat.error) errors.bodyFatPercent = bodyFat.error;

  const neck = parseOptionalNumericField(draft.neckCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'cm');
  if (neck.error) errors.neckCm = neck.error;

  const chest = parseOptionalNumericField(draft.chestCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'cm');
  if (chest.error) errors.chestCm = chest.error;

  const belly = parseOptionalNumericField(draft.bellyCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'cm');
  if (belly.error) errors.bellyCm = belly.error;

  const waist = parseOptionalNumericField(draft.waistCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'cm');
  if (waist.error) errors.waistCm = waist.error;

  const hip = parseOptionalNumericField(draft.hipCm, MIN_MEASUREMENT_CM, MAX_MEASUREMENT_CM, 'cm');
  if (hip.error) errors.hipCm = hip.error;

  const leftArm = parseOptionalNumericField(
    draft.leftArmCm,
    MIN_MEASUREMENT_CM,
    MAX_MEASUREMENT_CM,
    'cm',
  );
  if (leftArm.error) errors.leftArmCm = leftArm.error;

  const rightArm = parseOptionalNumericField(
    draft.rightArmCm,
    MIN_MEASUREMENT_CM,
    MAX_MEASUREMENT_CM,
    'cm',
  );
  if (rightArm.error) errors.rightArmCm = rightArm.error;

  const leftThigh = parseOptionalNumericField(
    draft.leftThighCm,
    MIN_MEASUREMENT_CM,
    MAX_MEASUREMENT_CM,
    'cm',
  );
  if (leftThigh.error) errors.leftThighCm = leftThigh.error;

  const rightThigh = parseOptionalNumericField(
    draft.rightThighCm,
    MIN_MEASUREMENT_CM,
    MAX_MEASUREMENT_CM,
    'cm',
  );
  if (rightThigh.error) errors.rightThighCm = rightThigh.error;

  const targetWeight = parseOptionalNumericField(
    draft.targetWeightKg,
    MIN_BODY_WEIGHT_KG,
    MAX_BODY_WEIGHT_KG,
    'kg',
  );
  if (targetWeight.error) errors.targetWeightKg = targetWeight.error;

  if (draft.note.trim().length > MAX_BODY_STAT_NOTE_LENGTH) {
    errors.note = `Max ${MAX_BODY_STAT_NOTE_LENGTH} characters`;
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors, payload: null };
  }

  return {
    isValid: true,
    errors: {},
    payload: {
      date: draft.date.trim(),
      bodyWeightKg: Math.round(parsedWeight * 10) / 10,
      bodyFatPercent: bodyFat.value,
      neckCm: neck.value,
      chestCm: chest.value,
      bellyCm: belly.value,
      waistCm: waist.value,
      hipCm: hip.value,
      leftArmCm: leftArm.value,
      rightArmCm: rightArm.value,
      leftThighCm: leftThigh.value,
      rightThighCm: rightThigh.value,
      targetWeightKg: targetWeight.value,
      note: draft.note.trim(),
    },
  };
}
