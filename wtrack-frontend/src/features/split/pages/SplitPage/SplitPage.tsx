import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import LoopIcon from '@mui/icons-material/Loop';
import { Alert, CircularProgress, Typography, useMediaQuery, useTheme } from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppDialog,
  AppEmptyState,
  AppNumberInput,
  AppPageHeader,
  ConfirmDialog,
} from '../../../../components/index.ts';
import {
  MAX_SPLIT_CYCLE_DAYS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../../../constants/split.constants.ts';
import type { SplitDay } from '../../../../database/index.ts';
import { SplitDayCard } from '../../components/SplitDayCard/SplitDayCard.tsx';
import { SplitDayEditor } from '../../components/SplitDayEditor/SplitDayEditor.tsx';
import { useSplit } from '../../hooks/useSplit.ts';
import {
  getSplitDayDisplayName,
  getSplitDayNumberLabel,
  getSplitSummary,
  moveItem,
  validateCycleLengthInput,
} from '../../services/split.service.ts';
import {
  canAddSplitDay,
  canDeleteSplitDay,
  formatDeleteDayWarning,
  formatShrinkCycleWarning,
  type SplitPageProps,
} from './SplitPage.ts';
import { resolveScheduledSplitDay } from '../../../today/services/splitCycle.service.ts';
import { toLocalDateKey } from '../../../../utils/date.ts';
import './SplitPage.css';

export function SplitPage({ database, todayDateKey }: SplitPageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const {
    splitState,
    exercises,
    mealPlans,
    restOverrideDates,
    loading,
    error,
    changeCycleLength,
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

  const [cycleInput, setCycleInput] = useState<number>(MIN_SPLIT_CYCLE_DAYS);
  const [cycleError, setCycleError] = useState<string | null>(null);
  const [pendingShrinkLength, setPendingShrinkLength] = useState<number | null>(null);
  const [updatingCycle, setUpdatingCycle] = useState(false);

  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SplitDay | null>(null);
  const [deletingDay, setDeletingDay] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (splitState.days.length > 0) {
      setCycleInput(splitState.days.length);
    }
  }, [splitState.days.length]);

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

  const summary = useMemo(() => getSplitSummary(splitState.days), [splitState.days]);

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

  const applyCycleLength = async (targetLength: number) => {
    setUpdatingCycle(true);
    setActionError(null);
    try {
      await changeCycleLength(targetLength);
      setPendingShrinkLength(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update cycle length.');
    } finally {
      setUpdatingCycle(false);
    }
  };

  const handleCycleLengthSubmit = async () => {
    const validationError = validateCycleLengthInput(cycleInput);
    setCycleError(validationError);
    if (validationError) {
      return;
    }
    if (cycleInput === splitState.days.length) {
      return;
    }
    if (cycleInput < splitState.days.length) {
      setPendingShrinkLength(cycleInput);
      return;
    }
    await applyCycleLength(cycleInput);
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
      onClose={!isDesktop ? () => setMobileEditorOpen(false) : undefined}
    />
  ) : null;

  return (
    <section
      className="wtrack-split-page page-container page-container--wide"
      aria-label="Workout Split"
    >
      <AppPageHeader
        title="Workout Split"
        subtitle={
          summary.totalDays > 0
            ? `Repeating ${summary.totalDays}-day cycle · ${summary.workoutDays} workout, ${summary.restDays} rest`
            : 'Configure a repeating 1 to 14 day workout and rest cycle.'
        }
        actions={
          <AppButton
            label="Add Day"
            startIcon={<AddIcon />}
            disabled={!canAddSplitDay(splitState.days.length)}
            onClick={() => void handleAddDay()}
          />
        }
      />

      {displayedError ? <Alert severity="error">{displayedError}</Alert> : null}

      <AppCard
        title={
          summary.totalDays > 0
            ? `${summary.totalDays}-Day Repeating Cycle`
            : 'Repeating Cycle'
        }
        description={
          resolvedToday
            ? `Today: Day ${resolvedToday.cycleDayIndex + 1} · ${getSplitDayDisplayName(resolvedToday.splitDay)}`
            : 'Configure how many days repeat in your split (1–14 days).'
        }
      >
        <div className="wtrack-split-page__cycle-bar">
          <div className="wtrack-split-page__cycle-controls">
            <div className="wtrack-split-page__cycle-input-row">
              <AppNumberInput
                id="split-cycle-length"
                label="Cycle Length"
                value={cycleInput}
                onChange={(next) => {
                  setCycleInput(next);
                  setCycleError(validateCycleLengthInput(next));
                }}
                min={MIN_SPLIT_CYCLE_DAYS}
                max={MAX_SPLIT_CYCLE_DAYS}
                step={1}
                unit="days"
                error={cycleError}
                helperText={`Range: ${MIN_SPLIT_CYCLE_DAYS}–${MAX_SPLIT_CYCLE_DAYS} days`}
              />
              <div className="wtrack-split-page__cycle-apply">
                <AppButton
                  label="Apply Cycle"
                  variant="outlined"
                  loading={updatingCycle}
                  disabled={Boolean(cycleError) || cycleInput === splitState.days.length}
                  onClick={() => void handleCycleLengthSubmit()}
                />
              </div>
            </div>

            {summary.totalDays > 0 ? (
              <div className="wtrack-split-page__summary-badges">
                <AppBadge label={`${summary.workoutDays} Workout`} tone="primary" />
                <AppBadge label={`${summary.restDays} Rest`} tone="secondary" />
                <AppBadge
                  label={`${summary.totalExercisesAssigned} Assigned`}
                  tone="default"
                />
              </div>
            ) : null}
          </div>

          {splitState.days.length > 0 ? (
            <div className="wtrack-split-page__cycle-strip" role="list" aria-label="Cycle overview">
              {splitState.days.map((day) => {
                const isSelected = day.id === selectedDayId;
                return (
                  <button
                    key={day.id}
                    type="button"
                    role="listitem"
                    onClick={() => handleSelectDay(day.id)}
                    className={[
                      'wtrack-split-page__cycle-pill',
                      isSelected ? 'wtrack-split-page__cycle-pill--selected' : '',
                      day.type === 'rest' ? 'wtrack-split-page__cycle-pill--rest' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span>{getSplitDayNumberLabel(day.dayIndex)}</span>
                    <span>·</span>
                    <span>{day.type === 'rest' ? 'Rest' : getSplitDayDisplayName(day)}</span>
                  </button>
                );
              })}
              <span className="wtrack-split-page__cycle-repeat">
                <LoopIcon fontSize="small" />
                <Typography variant="caption">Repeats</Typography>
              </span>
            </div>
          ) : null}
        </div>
      </AppCard>

      {loading ? (
        <div className="wtrack-split-page__loading" role="status" aria-label="Loading split">
          <CircularProgress />
        </div>
      ) : splitState.days.length === 0 ? (
        <AppEmptyState
          icon={<CalendarMonthIcon />}
          title="No split cycle configured yet"
          description="Set your cycle length above or add your first day to start building your repeating workout split."
          primaryAction={{
            label: 'Add First Day',
            onClick: () => void handleAddDay(),
            startIcon: <AddIcon />,
          }}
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

      <ConfirmDialog
        open={pendingShrinkLength !== null}
        title="Shorten Split Cycle"
        message={
          pendingShrinkLength !== null
            ? formatShrinkCycleWarning(splitState.days.length, pendingShrinkLength)
            : ''
        }
        confirmLabel="Shorten Cycle"
        tone="danger"
        loading={updatingCycle}
        onConfirm={() => {
          if (pendingShrinkLength !== null) {
            void applyCycleLength(pendingShrinkLength);
          }
        }}
        onCancel={() => {
          setPendingShrinkLength(null);
          setCycleInput(splitState.days.length);
        }}
      />
    </section>
  );
}
