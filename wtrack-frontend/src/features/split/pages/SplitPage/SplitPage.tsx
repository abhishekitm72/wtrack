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
    mealPlans,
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

  const [deleteTarget, setDeleteTarget] = useState<SplitDay | null>(null);
  const [deletingDay, setDeletingDay] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const summary = useMemo(() => getSplitSummary(splitState.days), [splitState.days]);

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

  const exerciseMap = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises],
  );

  const mealPlanMap = useMemo(
    () => new Map(mealPlans.map((plan) => [plan.id, plan])),
    [mealPlans],
  );

  const resolvedToday = useMemo(() => {
    if (splitState.days.length === 0 || !splitState.cycleStartDate) {
      return null;
    }
    return resolveScheduledSplitDay({
      targetDate: todayDateKey ?? toLocalDateKey(new Date()),
      cycleStartDate: splitState.cycleStartDate,
      days: splitState.days,
      restOverrideDates,
    });
  }, [splitState.days, splitState.cycleStartDate, todayDateKey, restOverrideDates]);

  const selectedDay = useMemo(
    () => splitState.days.find((day) => day.id === selectedDayId) ?? null,
    [splitState.days, selectedDayId],
  );

  const handleSelectDay = (dayId: string) => {
    setSelectedDayId(dayId);
    if (!isDesktop) {
      setMobileEditorOpen(true);
    }
  };

  const handleAddDay = async () => {
    setActionError(null);
    try {
      const created = await createDay({ type: 'workout' });
      setSelectedDayId(created.id);
      if (!isDesktop) {
        setMobileEditorOpen(true);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add split day.');
    }
  };

  const handleReorderDay = async (fromIndex: number, toIndex: number) => {
    setActionError(null);
    const ids = splitState.days.map((day) => day.id);
    const reordered = moveItem(ids, fromIndex, toIndex);
    try {
      await reorderDays(reordered);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to reorder split days.');
    }
  };

  const handleConfirmDeleteDay = async () => {
    if (!deleteTarget) {
      return;
    }
    setDeletingDay(true);
    setActionError(null);
    try {
      await removeDay(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete split day.');
    } finally {
      setDeletingDay(false);
    }
  };

  const displayedError = actionError ?? error;

  const editorNode = selectedDay ? (
    <SplitDayEditor
      day={selectedDay}
      exercises={exercises}
      mealPlans={mealPlans}
      onSaveDay={async (dayId, patch) => {
        await saveDay(dayId, patch);
      }}
      onAssignExercises={async (dayId, exerciseIds) => {
        await assignExercises(dayId, exerciseIds);
      }}
      onReorderExercises={async (dayId, orderedIds) => {
        await reorderExercises(dayId, orderedIds);
      }}
      onChangeExerciseSets={async (dayId, assignmentId, sets) => {
        await changeExerciseSets(dayId, assignmentId, sets);
      }}
      onRemoveExercise={async (dayId, assignmentId) => {
        await removeAssignedExercise(dayId, assignmentId);
      }}
      onQuickCreateExercise={quickCreateExercise}
      onOpenExerciseLibrary={onOpenExerciseLibrary}
      onClose={!isDesktop ? () => setMobileEditorOpen(false) : undefined}
    />
  ) : null;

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

        <Typography variant="body2" className="wtrack-split-page__subtitle">
          {summary.totalDays > 0
            ? `Repeating ${summary.totalDays}-day cycle · ${summary.workoutDays} working, ${summary.restDays} rest`
            : 'Configure working and rest days in Profile → Goals, then assign exercises and meal plans here.'}
        </Typography>
      </header>

      {loading ? (
        <div className="wtrack-split-page__loading" role="status" aria-label="Loading split">
          <CircularProgress />
        </div>
      ) : splitState.days.length === 0 ? (
        <AppEmptyState
          icon={<CalendarMonthIcon />}
          title="No workout split configured yet"
          description="Set your working days and rest days in Profile → Goals to generate your repeating split cycle."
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
          <div className="wtrack-split-page__days-list" aria-label="Split cycle days">
            {splitState.days.map((day) => (
              <SplitDayCard
                key={day.id}
                day={day}
                totalDays={splitState.days.length}
                selected={day.id === selectedDayId}
                isToday={resolvedToday?.splitDay.id === day.id}
                canDelete={canDeleteSplitDay(splitState.days.length)}
                exerciseMap={exerciseMap}
                mealPlan={day.mealPlanId ? mealPlanMap.get(day.mealPlanId) : undefined}
                onSelect={handleSelectDay}
                onMoveUp={(index) => void handleReorderDay(index, index - 1)}
                onMoveDown={(index) => void handleReorderDay(index, index + 1)}
                onDelete={(target) => setDeleteTarget(target)}
              />
            ))}
          </div>

          {isDesktop && editorNode ? (
            <div className="wtrack-split-page__editor-panel">
              <AppCard>{editorNode}</AppCard>
            </div>
          ) : null}
        </div>
      )}

      {!isDesktop && selectedDay && editorNode ? (
        <AppDialog
          open={mobileEditorOpen}
          title={getSplitDayNumberLabel(selectedDay.dayIndex)}
          subtitle={getSplitDayDisplayName(selectedDay)}
          maxWidth="sm"
          onClose={() => setMobileEditorOpen(false)}
        >
          {editorNode}
        </AppDialog>
      ) : null}

      {splitState.days.length > 0 && canAddSplitDay(splitState.days.length) ? (
        <Tooltip title="Add Day">
          <button
            type="button"
            aria-label="Add Day"
            className="wtrack-split-page__fab"
            onClick={() => void handleAddDay()}
          >
            <AddIcon />
          </button>
        </Tooltip>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Split Day"
        message={
          deleteTarget
            ? `Delete ${getSplitDayNumberLabel(deleteTarget.dayIndex)} (${getSplitDayDisplayName(deleteTarget)}) from your split cycle?`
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
        open={Boolean(displayedError)}
        severity="error"
        message={displayedError}
        onClose={() => setActionError(null)}
      />
    </section>
  );
}
