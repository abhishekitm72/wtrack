import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HotelIcon from '@mui/icons-material/Hotel';
import UndoIcon from '@mui/icons-material/Undo';
import { Button, LinearProgress, Typography } from '@mui/material';
import { AppBadge, AppCard } from '../../../../components/index.ts';
import { formatVolumeKg } from '../../services/exerciseHistory.service.ts';
import {
  computeWorkoutProgressPercent,
  isWorkoutFullyCompleted,
  type WorkoutHeroProps,
} from './WorkoutHero.ts';
import './WorkoutHero.css';

export function WorkoutHero({
  workoutName,
  splitDayNumber,
  status,
  totalExercises,
  completedExercises,
  totalSets,
  totalVolumeKg,
  onRestToday,
  onUndoRest,
  busy = false,
}: WorkoutHeroProps) {
  const progressPercent = computeWorkoutProgressPercent(completedExercises, totalExercises);
  const allComplete = isWorkoutFullyCompleted(status, completedExercises, totalExercises);
  const isRest = status === 'scheduled-rest' || status === 'rest-override';

  return (
    <AppCard className="wtrack-workout-hero-card">
      <div className="wtrack-workout-hero">
        <div className="wtrack-workout-hero__top">
          <div className="wtrack-workout-hero__title-block">
            <div className="wtrack-workout-hero__eyebrow-row">
              <span
                className={[
                  'wtrack-workout-hero__eyebrow',
                  isRest ? 'wtrack-workout-hero__eyebrow--rest' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {status === 'rest-override'
                  ? 'REST TODAY'
                  : status === 'scheduled-rest'
                    ? splitDayNumber !== null
                      ? `DAY ${splitDayNumber} · REST DAY`
                      : 'REST DAY'
                    : "TODAY'S SPLIT"}
              </span>
              {allComplete ? (
                <AppBadge
                  label="Workout Complete"
                  tone="success"
                  icon={<CheckCircleOutlineIcon fontSize="small" />}
                />
              ) : null}
            </div>

            <Typography variant="h2" component="h2" className="wtrack-workout-hero__name">
              {status === 'rest-override' ? 'Rest' : workoutName}
            </Typography>
          </div>

          {status === 'workout' ? (
            <Button
              size="small"
              startIcon={<HotelIcon fontSize="small" />}
              disabled={busy}
              onClick={onRestToday}
              className="wtrack-workout-hero__pill-action"
            >
              Rest Today
            </Button>
          ) : status === 'rest-override' ? (
            <Button
              size="small"
              startIcon={<UndoIcon fontSize="small" />}
              disabled={busy}
              onClick={onUndoRest}
              className="wtrack-workout-hero__pill-action"
            >
              Undo Rest
            </Button>
          ) : (
            <AppBadge label="Rest Day" tone="secondary" />
          )}
        </div>

        {status === 'rest-override' ? (
          <Typography variant="body2" className="wtrack-workout-hero__rest-note">
            Marked as rest today · {workoutName} moved to tomorrow.
          </Typography>
        ) : status === 'scheduled-rest' ? (
          <Typography variant="body2" className="wtrack-workout-hero__rest-note">
            Scheduled rest day in your repeating cycle.
          </Typography>
        ) : (
          <>
            <LinearProgress
              variant="determinate"
              value={progressPercent}
              color={allComplete ? 'success' : 'primary'}
              className="wtrack-workout-hero__progress-bar"
              aria-label="Workout progress"
            />

            <div className="wtrack-workout-hero__stats">
              <div className="wtrack-workout-hero__stat">
                <span className="wtrack-workout-hero__stat-label">EXERCISES</span>
                <Typography variant="h4" className="text-numeric">
                  {completedExercises}/{totalExercises}
                </Typography>
              </div>
              <div className="wtrack-workout-hero__stat">
                <span className="wtrack-workout-hero__stat-label">SETS</span>
                <Typography variant="h4" className="text-numeric">
                  {totalSets}
                </Typography>
              </div>
              <div className="wtrack-workout-hero__stat">
                <span className="wtrack-workout-hero__stat-label">VOLUME</span>
                <Typography variant="h4" className="text-numeric">
                  {formatVolumeKg(totalVolumeKg)}
                </Typography>
              </div>
            </div>
          </>
        )}
      </div>
    </AppCard>
  );
}
