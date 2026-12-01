import { useEffect, useMemo, useRef, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import HotelIcon from '@mui/icons-material/Hotel';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import {
  Alert,
  CircularProgress,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  AppBadge,
  AppButton,
  AppEmptyState,
  AppSectionHeader,
} from '../../../../components/index.ts';
import {
  formatFullLocalDate,
  formatWeekday,
  getTimeGreeting,
  toLocalDateKey,
} from '../../../../utils/date.ts';
import { AddExtraExerciseDialog } from '../../components/AddExtraExerciseDialog/AddExtraExerciseDialog.tsx';
import { ExerciseSessionCard } from '../../components/ExerciseSessionCard/ExerciseSessionCard.tsx';
import { RestDayDialog } from '../../components/RestDayDialog/RestDayDialog.tsx';
import { WorkoutHero } from '../../components/WorkoutHero/WorkoutHero.tsx';
import { useTodayWorkout } from '../../hooks/useTodayWorkout.ts';
import {
  computeTodayWorkoutTotals,
  type TodayMode,
  type TodayPageProps,
} from './TodayPage.ts';
import './TodayPage.css';

export function TodayPage({ dateKey, database, onNavigateToSplit }: TodayPageProps) {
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
    logDefaultSets,
    addSet,
    saveSet,
    deleteSet,
    setExerciseCompleted,
    addExtraExercises,
    quickCreateExercise,
    restToday,
    undoRestToday,
  } = useTodayWorkout(effectiveDate, database);

  // Expand the first exercise automatically when a new workout is initialized
  useEffect(() => {
    if (!snapshot?.session || snapshot.exerciseSessions.length === 0) {
      return;
    }
    if (autoExpandedSessionRef.current === snapshot.session.id) {
      return;
    }
    const firstExerciseId = snapshot.exerciseSessions[0].id;
    const anySetsLogged = snapshot.exerciseSessions.some(
      (es) => (snapshot.setsByExerciseSessionId[es.id]?.length ?? 0) > 0,
    );
    if (snapshot.isNewlyInitialized || !anySetsLogged) {
      setExpandedIds(new Set([firstExerciseId]));
    }
    autoExpandedSessionRef.current = snapshot.session.id;
  }, [snapshot]);

  const totals = useMemo(() => {
    if (!snapshot) {
      return {
        totalExercises: 0,
        completedExercises: 0,
        totalSets: 0,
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

  const weekdayLabel = formatWeekday(effectiveDate);
  const fullDateLabel = formatFullLocalDate(effectiveDate);
  const greeting = getTimeGreeting();
  const displayedError = actionError ?? error;

  const headerStatusBadge = (() => {
    if (!snapshot || snapshot.status === 'no-split') return null;
    if (snapshot.status === 'rest-override') {
      return <AppBadge label="Rest Override" tone="warning" />;
    }
    if (snapshot.status === 'scheduled-rest') {
      return <AppBadge label="Rest Day" tone="secondary" />;
    }
    return <AppBadge label="Workout" tone="primary" />;
  })();

  return (
    <section className="wtrack-today-page page-container" aria-label="Today">
      <header className="wtrack-today-page__header">
        <div className="wtrack-today-page__header-top">
          <div>
            <Typography variant="body2" className="wtrack-today-page__date-meta">
              {weekdayLabel} · {fullDateLabel}
            </Typography>
            <Typography variant="h2" component="h1">
              {greeting}
            </Typography>
          </div>
          {headerStatusBadge}
        </div>

        <ToggleButtonGroup
          value={mode}
          exclusive
          onChange={(_event, next: TodayMode | null) => {
            if (next) setMode(next);
          }}
          aria-label="Today mode"
          color="primary"
          className="wtrack-today-page__mode-toggle"
        >
          <ToggleButton value="workout" className="wtrack-today-page__mode-button">
            <FitnessCenterIcon fontSize="small" />
            <span>Workout</span>
          </ToggleButton>
          <ToggleButton value="meals" className="wtrack-today-page__mode-button">
            <RestaurantMenuIcon fontSize="small" />
            <span>Meals</span>
          </ToggleButton>
        </ToggleButtonGroup>
      </header>

      {mode === 'meals' ? (
        <AppEmptyState
          icon={<RestaurantMenuIcon />}
          title="Today's Meals"
          description="Daily meal tracking and macro logging will be implemented in the upcoming Meals phase."
        />
      ) : loading ? (
        <div className="wtrack-today-page__loading" role="status" aria-label="Loading today workout">
          <CircularProgress />
        </div>
      ) : (
        <>
          {displayedError ? <Alert severity="error">{displayedError}</Alert> : null}

          {!snapshot || snapshot.status === 'no-split' ? (
            <AppEmptyState
              icon={<CalendarMonthIcon />}
              title="No workout split configured yet"
              description="Set up your repeating 1 to 14 day workout split first, and Today will automatically resolve your daily workout."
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
            <>
              <WorkoutHero
                workoutName={snapshot.session?.workoutName ?? 'Workout'}
                splitDayNumber={
                  snapshot.resolvedSplitDay ? snapshot.resolvedSplitDay.cycleDayIndex + 1 : null
                }
                status={snapshot.status}
                totalExercises={totals.totalExercises}
                completedExercises={totals.completedExercises}
                totalSets={totals.totalSets}
                onRestToday={() => void handleRequestRestToday()}
                onUndoRest={() => void handleUndoRest()}
                busy={restBusy}
              />

              {snapshot.exerciseSessions.length > 0 ? (
                <>
                  <AppSectionHeader
                    title={
                      snapshot.status === 'workout' ? 'Exercises' : 'Extra Exercises'
                    }
                    count={snapshot.exerciseSessions.length}
                  />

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
                          sets={sets}
                          historySessions={history}
                          expanded={expandedIds.has(exerciseSession.id)}
                          onToggleExpand={() => toggleExpand(exerciseSession.id)}
                          onToggleComplete={(nextCompleted) =>
                            setExerciseCompleted(exerciseSession.id, nextCompleted)
                          }
                          onLogDefaultSets={() =>
                            logDefaultSets(exerciseSession.id, exerciseSession.defaultSets)
                          }
                          onAddSet={() => addSet(exerciseSession.id)}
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
                  primaryAction={{
                    label: 'Add Extra Exercise',
                    onClick: () => setExtraDialogOpen(true),
                    startIcon: <AddIcon />,
                  }}
                />
              ) : (
                <AppEmptyState
                  icon={<HotelIcon />}
                  title="Enjoy your rest day"
                  description="Recovery is part of your repeating cycle. You can still log an extra exercise below if you decide to train."
                />
              )}

              <div className="wtrack-today-page__footer-actions">
                <AppButton
                  label="Add Extra Exercise"
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => setExtraDialogOpen(true)}
                />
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
            </>
          )}
        </>
      )}
    </section>
  );
}
