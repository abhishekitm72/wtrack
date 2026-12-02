import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import TuneIcon from '@mui/icons-material/Tune';
import { Alert, CircularProgress, Typography, useMediaQuery, useTheme } from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppDialog,
  AppNumberInput,
  AppPageHeader,
  ConfirmDialog,
} from '../../../../components/index.ts';
import {
  MAX_SPLIT_CYCLE_DAYS,
  MIN_SPLIT_CYCLE_DAYS,
} from '../../../../constants/split.constants.ts';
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
  validateSplitComposition,
  type SplitPageProps,
} from './SplitPage.ts';
import './SplitPage.css';

const DEFAULT_WORKING_DAYS = Math.max(1, MIN_SPLIT_CYCLE_DAYS - 1);
const DEFAULT_REST_DAYS = Math.max(0, MIN_SPLIT_CYCLE_DAYS - DEFAULT_WORKING_DAYS);

export function SplitPage({ database, todayDateKey, onOpenExerciseLibrary }: SplitPageProps) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  const {
    splitState,
    exercises,
    mealPlans,
    restOverrideDates,
    loading,
    error,
    applySplitComposition,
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

  const [setupOpen, setSetupOpen] = useState(false);
  const [workingDaysInput, setWorkingDaysInput] = useState<number>(DEFAULT_WORKING_DAYS);
  const [restDaysInput, setRestDaysInput] = useState<number>(DEFAULT_REST_DAYS);
  const [applyingSetup, setApplyingSetup] = useState(false);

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

  const compositionError = validateSplitComposition(workingDaysInput, restDaysInput);
  const totalCyclePreview = workingDaysInput + restDaysInput;

  const handleOpenSetupDialog = () => {
    setWorkingDaysInput(summary.workoutDays > 0 ? summary.workoutDays : DEFAULT_WORKING_DAYS);
    setRestDaysInput(summary.totalDays > 0 ? summary.restDays : DEFAULT_REST_DAYS);
    setActionError(null);
    setSetupOpen(true);
  };

  const handleApplyComposition = async () => {
    if (compositionError) return;
    setApplyingSetup(true);
    setActionError(null);
    try {
      await applySplitComposition(workingDaysInput, restDaysInput);
      setSetupOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to configure split cycle.');
    } finally {
      setApplyingSetup(false);
    }
  };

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

  const renderCompositionControls = () => (
    <>
      <div className="wtrack-split-page__setup-grid">
        <AppNumberInput
          id="split-working-days"
          label="Working Days"
          ariaLabel="Working Days"
          value={workingDaysInput}
          onChange={setWorkingDaysInput}
          min={1}
          max={MAX_SPLIT_CYCLE_DAYS}
          step={1}
          unit="days"
        />
        <AppNumberInput
          id="split-rest-days"
          label="Rest Days"
          ariaLabel="Rest Days"
          value={restDaysInput}
          onChange={setRestDaysInput}
          min={0}
          max={MAX_SPLIT_CYCLE_DAYS - 1}
          step={1}
          unit="days"
        />
      </div>

      <div className="wtrack-split-page__setup-summary">
        <Typography variant="body2" fontWeight={600}>
          {workingDaysInput} working + {restDaysInput} rest = {totalCyclePreview}-day repeating cycle
        </Typography>
        <AppBadge
          label={`Allowed: ${MIN_SPLIT_CYCLE_DAYS}–${MAX_SPLIT_CYCLE_DAYS} days`}
          tone={compositionError ? 'warning' : 'secondary'}
        />
      </div>

      {compositionError ? (
        <span role="alert" className="wtrack-split-page__setup-error">
          {compositionError}
        </span>
      ) : null}
    </>
  );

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
      <AppPageHeader
        title="Workout Split"
        subtitle={
          summary.totalDays > 0
            ? `Repeating ${summary.totalDays}-day cycle · ${summary.workoutDays} working, ${summary.restDays} rest`
            : 'Choose your working days and rest days to create a repeating calendar cycle.'
        }
        actions={
          splitState.days.length > 0 ? (
            <>
              <AppButton
                label="Split Setup"
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<TuneIcon fontSize="small" />}
                onClick={handleOpenSetupDialog}
              />
              {canAddSplitDay(splitState.days.length) ? (
                <AppButton
                  label="Add Day"
                  size="small"
                  startIcon={<AddIcon fontSize="small" />}
                  onClick={() => void handleAddDay()}
                />
              ) : null}
            </>
          ) : undefined
        }
      />

      {displayedError ? <Alert severity="error">{displayedError}</Alert> : null}

      {loading ? (
        <div className="wtrack-split-page__loading" role="status" aria-label="Loading split">
          <CircularProgress />
        </div>
      ) : splitState.days.length === 0 ? (
        <AppCard
          title="Choose Your Split Cycle"
          description="Select how many working days and rest days you want. Your split will repeat continuously on the calendar."
        >
          <div className="wtrack-split-page__setup-card">
            {renderCompositionControls()}
            <AppButton
              label="Create Split"
              disabled={Boolean(compositionError)}
              loading={applyingSetup}
              onClick={() => void handleApplyComposition()}
            />
          </div>
        </AppCard>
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

      <AppDialog
        open={setupOpen}
        title="Split Cycle Setup"
        subtitle="Adjust working days and rest days. Existing day plans are preserved where possible."
        maxWidth="sm"
        fullScreenOnMobile={false}
        disableClose={applyingSetup}
        onClose={() => setSetupOpen(false)}
        actions={
          <>
            <AppButton
              label="Cancel"
              variant="outlined"
              color="inherit"
              disabled={applyingSetup}
              onClick={() => setSetupOpen(false)}
            />
            <AppButton
              label="Update Split"
              disabled={Boolean(compositionError)}
              loading={applyingSetup}
              onClick={() => void handleApplyComposition()}
            />
          </>
        }
      >
        <div className="wtrack-split-page__setup-card">{renderCompositionControls()}</div>
      </AppDialog>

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
    </section>
  );
}
