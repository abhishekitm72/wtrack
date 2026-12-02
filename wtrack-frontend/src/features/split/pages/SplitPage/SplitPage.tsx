import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import {
  Button,
  CircularProgress,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  AppCard,
  AppDialog,
  AppEmptyState,
  AppToast,
  ConfirmDialog,
  type AppToastState,
} from '../../../../components/index.ts';
import type { SplitDay } from '../../../../database/index.ts';
import { toLocalDateKey } from '../../../../utils/date.ts';
import { resolveScheduledSplitDay } from '../../../today/services/splitCycle.service.ts';
import { SplitDayCard } from '../../components/SplitDayCard/SplitDayCard.tsx';
import { SplitDayEditor } from '../../components/SplitDayEditor/SplitDayEditor.tsx';
import { useSplit } from '../../hooks/useSplit.ts';
import {
  getSplitDayDisplayName,
  getSplitDayNumberLabel,
  getSplitSummary,
  moveItem,
} from '../../services/split.service.ts';
import {
  canAddSplitDay,
  canDeleteSplitDay,
  formatDeleteDayWarning,
  type SplitPageProps,
} from './SplitPage.ts';
import './SplitPage.css';

export function SplitPage({
  database,
  todayDateKey,
  onOpenExerciseLibrary,
  onNavigateToGoals,
}: SplitPageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const {
    splitState,
    exercises,
    restOverrideDates,
    loading,
    error,
    createDay,
    saveDay,
    removeDay,
    reorderDays,
    assignExercises,
    reorderExercises,
    changeExerciseSets,
    removeAssignedExercise,
    quickCreateExercise,
  } = useSplit(database);

  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [addingDay, setAddingDay] = useState(false);
  const [savingDay, setSavingDay] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SplitDay | null>(null);
  const [deletingDay, setDeletingDay] = useState(false);
  const [toast, setToast] = useState<AppToastState | null>(null);

  const showToast = (severity: AppToastState['severity'], message: string) => {
    setToast({ id: Date.now() + Math.random(), severity, message });
  };

  useEffect(() => {
    if (error) {
      showToast('error', error);
    }
  }, [error]);

  useEffect(() => {
    if (splitState.days.length === 0) {
      setSelectedDayId(null);
      setMobileEditorOpen(false);
      return;
    }
    const stillExists = splitState.days.some((day) => day.id === selectedDayId);
    if (!stillExists) {
      setSelectedDayId(splitState.days[0].id);
    }
  }, [splitState.days, selectedDayId]);

  const effectiveTodayKey = todayDateKey ?? toLocalDateKey(new Date());

  const todaySplitDayId = useMemo(() => {
    if (splitState.days.length === 0 || !splitState.cycleStartDate) {
      return null;
    }
    const resolved = resolveScheduledSplitDay({
      targetDate: effectiveTodayKey,
      cycleStartDate: splitState.cycleStartDate,
      days: splitState.days,
      restOverrideDates,
    });
    return resolved?.splitDay.id ?? null;
  }, [splitState.days, splitState.cycleStartDate, effectiveTodayKey, restOverrideDates]);

  const selectedDay = useMemo(
    () => splitState.days.find((day) => day.id === selectedDayId) ?? null,
    [splitState.days, selectedDayId],
  );

  const summary = useMemo(() => getSplitSummary(splitState.days), [splitState.days]);

  const handleSelectDay = (dayId: string) => {
    setSelectedDayId(dayId);
    if (!isDesktop) {
      setMobileEditorOpen(true);
    }
  };

  const handleAddDay = async () => {
    setAddingDay(true);
    try {
      const created = await createDay({ type: 'workout' });
      setSelectedDayId(created.id);
      showToast('success', `${getSplitDayNumberLabel(created.dayIndex)} added.`);
      if (!isDesktop) {
        setMobileEditorOpen(true);
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to add split day.');
    } finally {
      setAddingDay(false);
    }
  };

  const handleMoveDay = async (fromIndex: number, toIndex: number) => {
    try {
      const ids = splitState.days.map((day) => day.id);
      const reordered = moveItem(ids, fromIndex, toIndex);
      await reorderDays(reordered);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to reorder split days.');
    }
  };

  const handleConfirmDeleteDay = async () => {
    if (!deleteTarget) {
      return;
    }
    setDeletingDay(true);
    try {
      await removeDay(deleteTarget.id);
      setDeleteTarget(null);
      setMobileEditorOpen(false);
      showToast('success', 'Split day deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to delete split day.');
    } finally {
      setDeletingDay(false);
    }
  };

  const handleSaveDay = async (
    dayId: string,
    patch: Parameters<typeof saveDay>[1],
  ) => {
    setSavingDay(true);
    try {
      await saveDay(dayId, patch);
      showToast('success', 'Split day saved.');
    } finally {
      setSavingDay(false);
    }
  };

  const editorProps = selectedDay
    ? {
        day: selectedDay,
        exercises,
        canDelete: canDeleteSplitDay(splitState.days.length),
        saving: savingDay,
        onSaveDay: handleSaveDay,
        onDeleteDay: (day: SplitDay) => setDeleteTarget(day),
        onAssignExercises: async (dayId: string, exerciseIds: string[]) => {
          await assignExercises(dayId, exerciseIds);
        },
        onReorderExercises: async (dayId: string, orderedIds: string[]) => {
          await reorderExercises(dayId, orderedIds);
        },
        onChangeExerciseSets: async (dayId: string, assignmentId: string, sets: number) => {
          await changeExerciseSets(dayId, assignmentId, sets);
        },
        onRemoveExercise: async (dayId: string, assignmentId: string) => {
          await removeAssignedExercise(dayId, assignmentId);
        },
        onQuickCreateExercise: async (
          values: Parameters<typeof quickCreateExercise>[0],
        ) => {
          await quickCreateExercise(values);
        },
        onOpenExerciseLibrary,
      }
    : null;

  return (
    <section
      className="wtrack-split-page page-container page-container--wide"
      aria-label="Workout Split"
    >
      <header className="wtrack-split-page__header">
        <div className="wtrack-split-page__title-row">
          <Typography variant="h2" component="h1">
            Workout Split
          </Typography>

          {onOpenExerciseLibrary ? (
            <Button
              variant="text"
              size="small"
              startIcon={<MenuBookOutlinedIcon fontSize="small" />}
              onClick={onOpenExerciseLibrary}
              className="wtrack-split-page__library-btn"
            >
              Library
            </Button>
          ) : null}
        </div>

        {summary.totalDays > 0 ? (
          <Typography variant="body2" className="wtrack-split-page__subtitle">
            {summary.totalDays}-day cycle · {summary.workoutDays} working, {summary.restDays} rest
          </Typography>
        ) : null}
      </header>

      {loading ? (
        <div className="wtrack-split-page__loading" role="status" aria-label="Loading split">
          <CircularProgress />
        </div>
      ) : splitState.days.length === 0 ? (
        <AppEmptyState
          icon={<CalendarMonthIcon />}
          title="No workout split yet"
          description="Set working and rest days in Profile → Goals."
          primaryAction={
            onNavigateToGoals
              ? {
                  label: 'Go to Goals',
                  onClick: onNavigateToGoals,
                  startIcon: <FlagOutlinedIcon />,
                }
              : undefined
          }
        />
      ) : (
        <div className="wtrack-split-page__layout">
          <div className="wtrack-split-page__list" aria-label="Split cycle days">
            {splitState.days.map((day) => (
              <SplitDayCard
                key={day.id}
                day={day}
                totalDays={splitState.days.length}
                selected={selectedDay?.id === day.id}
                isToday={todaySplitDayId === day.id}
                onSelect={handleSelectDay}
                onMoveUp={(index) => void handleMoveDay(index, index - 1)}
                onMoveDown={(index) => void handleMoveDay(index, index + 1)}
              />
            ))}
          </div>

          {isDesktop && editorProps ? (
            <div className="wtrack-split-page__editor-pane">
              <AppCard>
                <SplitDayEditor {...editorProps} />
              </AppCard>
            </div>
          ) : null}
        </div>
      )}

      {!loading && splitState.days.length > 0 && canAddSplitDay(splitState.days.length) ? (
        <Tooltip title="Add Day">
          <button
            type="button"
            className="wtrack-split-page__fab"
            aria-label="Add Day"
            disabled={addingDay}
            onClick={() => void handleAddDay()}
          >
            <AddIcon />
          </button>
        </Tooltip>
      ) : null}

      {!isDesktop && editorProps && selectedDay ? (
        <AppDialog
          open={mobileEditorOpen}
          title={`${getSplitDayNumberLabel(selectedDay.dayIndex)} · ${getSplitDayDisplayName(selectedDay)}`}
          maxWidth="sm"
          onClose={() => setMobileEditorOpen(false)}
        >
          <SplitDayEditor {...editorProps} onClose={() => setMobileEditorOpen(false)} />
        </AppDialog>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Split Day"
        message={
          deleteTarget
            ? `Delete ${getSplitDayNumberLabel(deleteTarget.dayIndex)} (${getSplitDayDisplayName(deleteTarget)})?`
            : ''
        }
        warningDetail={formatDeleteDayWarning(deleteTarget)}
        confirmLabel="Delete Day"
        tone="danger"
        loading={deletingDay}
        onConfirm={() => void handleConfirmDeleteDay()}
        onCancel={() => setDeleteTarget(null)}
      />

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
