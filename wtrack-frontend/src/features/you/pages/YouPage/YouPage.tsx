import { useState } from 'react';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import { CircularProgress } from '@mui/material';
import { ConfirmDialog } from '../../../../components/index.ts';
import type {
  BodyTrendMetricKey,
  BodyTrendTimeframe,
  NutritionTrendMetricKey,
} from '../../../../constants/bodyStats.constants.ts';
import type { BodyStatCheckIn } from '../../../../database/index.ts';
import { formatDayMonthYear } from '../../../../utils/date.ts';
import { BodyStatsSection } from '../../components/BodyStatsSection/BodyStatsSection.tsx';
import { BodyTransformationCard } from '../../components/BodyTransformationCard/BodyTransformationCard.tsx';
import { CycleStartDateCard } from '../../components/CycleStartDateCard/CycleStartDateCard.tsx';
import { DataBackupCard } from '../../components/DataBackupCard/DataBackupCard.tsx';
import { LogBodyStatsDialog } from '../../components/LogBodyStatsDialog/LogBodyStatsDialog.tsx';
import { MonthlyCalendarCard } from '../../components/MonthlyCalendarCard/MonthlyCalendarCard.tsx';
import { MonthlySummaryCard } from '../../components/MonthlySummaryCard/MonthlySummaryCard.tsx';
import { NutritionTrendsCard } from '../../components/NutritionTrendsCard/NutritionTrendsCard.tsx';
import { useYouTrends } from '../../hooks/useYouTrends.ts';
import {
  buildMonthlyBodyStatsSummary,
  buildMonthlyCalendarData,
  buildMonthlyNutritionSummary,
} from '../../services/trends.service.ts';
import type { YouPageProps, YouViewMode } from './YouPage.ts';
import './YouPage.css';

export function YouPage({ todayDateKey, database }: YouPageProps) {
  const {
    todayDateKey: effectiveToday,
    selectedYear,
    selectedMonth,
    data,
    isLoading,
    error,
    goToPrevMonth,
    goToNextMonth,
    refresh,
    saveBodyStat,
    removeBodyStat,
    updateCycleStartDate,
  } = useYouTrends(todayDateKey, database);

  const [viewMode, setViewMode] = useState<YouViewMode>('week');
  const [nutritionMetric, setNutritionMetric] = useState<NutritionTrendMetricKey>('calories');
  const [bodyMetric, setBodyMetric] = useState<BodyTrendMetricKey>('bodyWeightKg');
  const [timeframe, setTimeframe] = useState<BodyTrendTimeframe>('3M');

  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<BodyStatCheckIn | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<BodyStatCheckIn | null>(null);

  const latestTargetWeightKg =
    data?.checkIns.find((entry) => entry.targetWeightKg !== null)?.targetWeightKg ?? null;

  const handleOpenNewLog = () => {
    setEditingEntry(null);
    setLogDialogOpen(true);
  };

  const handleEditEntry = (entry: BodyStatCheckIn) => {
    setEditingEntry(entry);
    setLogDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingEntry) return;
    await removeBodyStat(deletingEntry.id);
    setDeletingEntry(null);
  };

  const monthlyCalendar = data
    ? buildMonthlyCalendarData({
        year: selectedYear,
        month: selectedMonth,
        todayDateKey: effectiveToday,
        splitState: data.splitState,
        monthSessions: data.monthSessions,
        allRestOverrideDates: data.allRestOverrideDates,
      })
    : null;

  const monthlyNutrition = data ? buildMonthlyNutritionSummary(data.monthMealLogs) : null;
  const monthlyBodyStats = data
    ? buildMonthlyBodyStatsSummary(data.checkIns, selectedYear, selectedMonth)
    : null;

  return (
    <section className="page-container wtrack-you-page" aria-label="You">
      <h1 className="sr-only">You</h1>

      <div
        role="tablist"
        aria-label="Trends view"
        className="wtrack-you-page__mode-pill"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'week'}
          className={[
            'wtrack-you-page__mode-btn',
            viewMode === 'week' ? 'wtrack-you-page__mode-btn--active' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => setViewMode('week')}
        >
          <CalendarTodayOutlinedIcon fontSize="small" aria-hidden="true" />
          This Week
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'monthly'}
          className={[
            'wtrack-you-page__mode-btn',
            viewMode === 'monthly' ? 'wtrack-you-page__mode-btn--active' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => setViewMode('monthly')}
        >
          <ShowChartIcon fontSize="small" aria-hidden="true" />
          Monthly
        </button>
      </div>

      {error ? (
        <div role="alert" className="wtrack-you-page__error">
          {error}
        </div>
      ) : null}

      {isLoading || !data ? (
        <div className="wtrack-you-page__loading" aria-label="Loading trends">
          <CircularProgress size={28} />
        </div>
      ) : viewMode === 'week' ? (
        <div className="wtrack-you-page__stack">
          <NutritionTrendsCard
            todayDateKey={effectiveToday}
            weeklyMealLogs={data.weeklyMealLogs}
            goals={data.goals}
            selectedMetric={nutritionMetric}
            onSelectMetric={setNutritionMetric}
          />

          <BodyStatsSection
            checkIns={data.checkIns}
            onOpenLogDialog={handleOpenNewLog}
            onEditCheckIn={handleEditEntry}
            onDeleteCheckIn={setDeletingEntry}
          />

          <DataBackupCard
            todayDateKey={effectiveToday}
            database={database}
            onDataRestored={refresh}
          />
        </div>
      ) : (
        <div className="wtrack-you-page__stack">
          <CycleStartDateCard
            cycleStartDate={data.splitState.cycleStartDate}
            cycleLength={data.splitState.days.length}
            todayDateKey={effectiveToday}
            onChangeCycleStartDate={updateCycleStartDate}
          />

          {monthlyCalendar ? (
            <MonthlyCalendarCard
              calendar={monthlyCalendar}
              onPrevMonth={goToPrevMonth}
              onNextMonth={goToNextMonth}
            />
          ) : null}

          {monthlyCalendar && monthlyNutrition && monthlyBodyStats ? (
            <MonthlySummaryCard
              calendar={monthlyCalendar}
              nutrition={monthlyNutrition}
              bodyStats={monthlyBodyStats}
            />
          ) : null}

          <BodyTransformationCard
            checkIns={data.checkIns}
            referenceDateKey={effectiveToday}
            selectedMetric={bodyMetric}
            selectedTimeframe={timeframe}
            onSelectMetric={setBodyMetric}
            onSelectTimeframe={setTimeframe}
          />
        </div>
      )}

      <LogBodyStatsDialog
        open={logDialogOpen}
        defaultDateKey={effectiveToday}
        initialEntry={editingEntry}
        defaultTargetWeightKg={latestTargetWeightKg}
        onClose={() => {
          setLogDialogOpen(false);
          setEditingEntry(null);
        }}
        onSave={saveBodyStat}
      />

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        title="Delete check-in?"
        message={
          deletingEntry
            ? `Remove the body stats entry from ${formatDayMonthYear(deletingEntry.date)} (${deletingEntry.bodyWeightKg} kg)?`
            : ''
        }
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeletingEntry(null)}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />
    </section>
  );
}
