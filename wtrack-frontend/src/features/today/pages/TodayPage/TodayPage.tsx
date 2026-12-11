import { useEffect, useMemo, useRef, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import {
  Button,
  CircularProgress,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { AppEmptyState, AppToast } from '../../../../components/index.ts';
import { formatTodayDateSubtitle, toLocalDateKey } from '../../../../utils/date.ts';
import { TodayMealsSection } from '../../../meals/components/TodayMealsSection/TodayMealsSection.tsx';
import { AddExtraExerciseDialog } from '../../components/AddExtraExerciseDialog/AddExtraExerciseDialog.tsx';
import { ExerciseSessionCard } from '../../components/ExerciseSessionCard/ExerciseSessionCard.tsx';
import { RestDayDialog } from '../../components/RestDayDialog/RestDayDialog.tsx';
import { WorkoutHero } from '../../components/WorkoutHero/WorkoutHero.tsx';
import { useTodayWorkout } from '../../hooks/useTodayWorkout.ts';
import { pickExerciseToOpen, resolveWeightStepKg } from '../../services/quickLog.service.ts';
import {
  computeTodayWorkoutTotals,
  type TodayMode,
  type TodayPageProps,
} from './TodayPage.ts';
import './TodayPage.css';

export function TodayPage({
  dateKey,
  database,
  onNavigateToSplit,
  onNavigateToMeals,
}: TodayPageProps) {
  const effectiveDate = dateKey ?? toLocalDateKey(new Date());
  const [mode, setMode] = useState<TodayMode>('workout');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const autoExpandedSessionRef = useRef<string | null>(null);

  const [extraDialogOpen, setExtraDialogOpen] = useState(false);
  const [addingExtra, setAddingExtra] = useState(false);

  const [restDialogOpen, setRestDialogOpen] = useState(false);
  const [restBusy, setRestBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    snapshot,
    loading,
    error,
    completeExercise,
    saveSet,
    deleteSet,
    setExerciseCompleted,
    addExtraExercises,
    quickCreateExercise,
    restToday,
    undoRestToday,
  } = useTodayWorkout(effectiveDate, database);

  // When today's workout loads, open the first exercise that isn't done yet
  useEffect(() => {
    if (!snapshot?.session || snapshot.exerciseSessions.length === 0) {
      return;
    }
    if (autoExpandedSessionRef.current === snapshot.session.id) {
      return;
    }
    const toOpen = pickExerciseToOpen(snapshot.exerciseSessions);
    setExpandedIds(new Set(toOpen ? [toOpen] : []));
    autoExpandedSessionRef.current = snapshot.session.id;
  }, [snapshot]);

  const totals = useMemo(() => {
    if (!snapshot) {
      return {
        totalExercises: 0,
        completedExercises: 0,
        totalSets: 0,
        totalVolumeKg: 0,
        loggedPlannedSets: 0,
        extraExercisesCount: 0,
      };
    }
    return computeTodayWorkoutTotals(
      snapshot.exerciseSessions,
      snapshot.setsByExerciseSessionId,
    );
  }, [snapshot]);

  const toggleExpand = (exerciseSessionId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(exerciseSessionId)) {
        next.delete(exerciseSessionId);
      } else {
        next.add(exerciseSessionId);
      }
      return next;
    });
  };

  // "Done" saves the exercise, closes it and opens the next one that isn't done
  const handleDone = async (
    exerciseSessionId: string,
    drafts: readonly { weightKg: number; reps: number }[],
  ) => {
    setActionError(null);
    try {
      await completeExercise(exerciseSessionId, drafts);
      const sessions = (snapshot?.exerciseSessions ?? []).map((es) =>
        es.id === exerciseSessionId ? { ...es, isCompleted: true } : es,
      );
      const toOpen = pickExerciseToOpen(sessions, exerciseSessionId);
      setExpandedIds(new Set(toOpen ? [toOpen] : []));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save exercise.');
    }
  };

  const handleRequestRestToday = async () => {
    setActionError(null);
    if (totals.loggedPlannedSets > 0) {
      setRestDialogOpen(true);
      return;
    }
    setRestBusy(true);
    try {
      await restToday();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to mark rest day.');
    } finally {
      setRestBusy(false);
    }
  };

  const handleConfirmRestToday = async () => {
    setRestBusy(true);
    setActionError(null);
    try {
      await restToday();
      setRestDialogOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to mark rest day.');
    } finally {
      setRestBusy(false);
    }
  };

  const handleUndoRest = async () => {
    setRestBusy(true);
    setActionError(null);
    try {
      await undoRestToday();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to undo rest day.');
    } finally {
      setRestBusy(false);
    }
  };

  const handleAddExtras = async (exerciseIds: string[]) => {
    setAddingExtra(true);
    setActionError(null);
    try {
      await addExtraExercises(exerciseIds);
      setExtraDialogOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add extra exercises.');
    } finally {
      setAddingExtra(false);
    }
  };

  const dateSubtitle = formatTodayDateSubtitle(effectiveDate);
  const displayedError = actionError ?? error;

  return (
    <section className="wtrack-today-page page-container" aria-label="Today">
      <header className="wtrack-today-page__header">
        <div className="wtrack-today-page__title-block">
          <Typography variant="h1" component="h1">
            Today
          </Typography>
          <Typography variant="body2" className="wtrack-today-page__date-meta">
            {dateSubtitle}
          </Typography>
        </div>

        <ToggleButtonGroup
          value={mode}
          exclusive
          onChange={(_event, next: TodayMode | null) => {
            if (next) setMode(next);
          }}
          aria-label="Today mode"
          className="wtrack-today-page__mode-pill"
        >
          <ToggleButton value="workout">
            <FitnessCenterIcon fontSize="small" />
            <span>Workout</span>
          </ToggleButton>
          <ToggleButton value="meals">
            <RestaurantIcon fontSize="small" />
            <span>Meals</span>
          </ToggleButton>
        </ToggleButtonGroup>
      </header>

      {mode === 'meals' ? (
        <TodayMealsSection
          dateKey={effectiveDate}
          database={database}
          onNavigateToMeals={onNavigateToMeals}
        />
      ) : loading ? (
        <div className="wtrack-today-page__loading" role="status" aria-label="Loading today workout">
          <CircularProgress />
        </div>
      ) : (
        <>
          {!snapshot || snapshot.status === 'no-split' ? (
            <AppEmptyState
              icon={<CalendarMonthIcon />}
              title="No workout split configured yet"
              description="Set up your repeating working and rest days in Split first, and Today will automatically resolve your daily workout."
              primaryAction={
                onNavigateToSplit
                  ? {
                      label: 'Configure Split',
                      onClick: onNavigateToSplit,
                      startIcon: <CalendarMonthIcon />,
                    }
                  : undefined
              }
            />
          ) : (
            <div className="wtrack-today-page__workspace">
              <div className="wtrack-today-page__hero-col">
                <WorkoutHero
                  workoutName={snapshot.session?.workoutName ?? 'Workout'}
                  splitDayNumber={
                    snapshot.resolvedSplitDay ? snapshot.resolvedSplitDay.cycleDayIndex + 1 : null
                  }
                  status={snapshot.status}
                  totalExercises={totals.totalExercises}
                  completedExercises={totals.completedExercises}
                  totalSets={totals.totalSets}
                  totalVolumeKg={totals.totalVolumeKg}
                  onRestToday={() => void handleRequestRestToday()}
                  onUndoRest={() => void handleUndoRest()}
                  busy={restBusy}
                />

                <Button
                  startIcon={<AddIcon />}
                  onClick={() => setExtraDialogOpen(true)}
                  className="wtrack-today-page__extra-btn"
                >
                  Add Extra Exercise
                </Button>
              </div>

              <div className="wtrack-today-page__exercises-col">
                {snapshot.exerciseSessions.length > 0 ? (
                  <>
                    <div className="wtrack-today-page__section-bar">
                      <span className="wtrack-today-page__section-eyebrow">
                        {snapshot.status === 'workout' ? 'EXERCISES' : 'EXTRA EXERCISES'}
                      </span>
                      <span className="wtrack-today-page__section-progress">
                        {totals.completedExercises} of {totals.totalExercises} done
                      </span>
                    </div>

                    <div className="wtrack-today-page__exercise-list" aria-label="Today exercises">
                      {snapshot.exerciseSessions.map((exerciseSession, index) => {
                        const libExercise = snapshot.exercisesById[exerciseSession.exerciseId];
                        const sets = snapshot.setsByExerciseSessionId[exerciseSession.id] ?? [];
                        const history = snapshot.historyByExerciseId[exerciseSession.exerciseId] ?? [];

                        return (
                          <ExerciseSessionCard
                            key={exerciseSession.id}
                            exerciseSession={exerciseSession}
                            displayOrder={index + 1}
                            notes={libExercise?.notes}
                            repRange={libExercise?.repRange}
                            weightStepKg={resolveWeightStepKg(libExercise)}
                            sets={sets}
                            historySessions={history}
                            expanded={expandedIds.has(exerciseSession.id)}
                            onToggleExpand={() => toggleExpand(exerciseSession.id)}
                            onToggleComplete={(nextCompleted) =>
                              setExerciseCompleted(exerciseSession.id, nextCompleted)
                            }
                            onDone={(drafts) => handleDone(exerciseSession.id, drafts)}
                            onSaveSet={saveSet}
                            onDeleteSet={deleteSet}
                          />
                        );
                      })}
                    </div>
                  </>
                ) : snapshot.status === 'workout' ? (
                  <AppEmptyState
                    icon={<FitnessCenterIcon />}
                    title="No exercises scheduled for this day"
                    description="Assign exercises to this split day in Split Management, or add an extra exercise for today."
                  />
                ) : (
                  <div className="wtrack-today-page__rest-centered">
                    <div className="wtrack-today-page__rest-icon-circle">
                      <DirectionsWalkIcon />
                    </div>
                    <Typography variant="body1">
                      {snapshot.status === 'rest-override'
                        ? 'Rest Taken Today'
                        : 'Scheduled Rest Day'}
                    </Typography>
                  </div>
                )}
              </div>

              <AddExtraExerciseDialog
                open={extraDialogOpen}
                exercises={snapshot.allExercises}
                existingExerciseIds={snapshot.exerciseSessions.map((es) => es.exerciseId)}
                submitting={addingExtra}
                onAddExercises={handleAddExtras}
                onCreateExercise={quickCreateExercise}
                onClose={() => setExtraDialogOpen(false)}
              />

              <RestDayDialog
                open={restDialogOpen}
                loggedPlannedSetsCount={totals.loggedPlannedSets}
                extraExercisesCount={totals.extraExercisesCount}
                loading={restBusy}
                onConfirm={handleConfirmRestToday}
                onCancel={() => setRestDialogOpen(false)}
              />
            </div>
          )}
        </>
      )}

      <AppToast
        open={Boolean(displayedError)}
        severity="error"
        message={displayedError}
        onClose={() => setActionError(null)}
      />
    </section>
  );
}
