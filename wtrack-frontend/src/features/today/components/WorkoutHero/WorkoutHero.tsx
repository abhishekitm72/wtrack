import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HotelIcon from '@mui/icons-material/Hotel';
import UndoIcon from '@mui/icons-material/Undo';
import { LinearProgress, Typography } from '@mui/material';
import { AppBadge, AppButton, AppCard } from '../../../../components/index.ts';
import {
  computeWorkoutProgressPercent,
  getHeroStatusMeta,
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
  onRestToday,
  onUndoRest,
  busy = false,
}: WorkoutHeroProps) {
  const statusMeta = getHeroStatusMeta(status, completedExercises, totalExercises);
  const progressPercent = computeWorkoutProgressPercent(completedExercises, totalExercises);
  const allComplete = isWorkoutFullyCompleted(status, completedExercises, totalExercises);
  const isRest = status === 'scheduled-rest' || status === 'rest-override';

  return (
    <AppCard>
      <div className="wtrack-workout-hero">
        <div className="wtrack-workout-hero__top">
          <div className="wtrack-workout-hero__title-block">
            <div className="wtrack-workout-hero__badges">
              {splitDayNumber !== null ? (
                <AppBadge label={`Day ${splitDayNumber}`} tone="primary" />
              ) : null}
              <AppBadge
                label={statusMeta.label}
                tone={statusMeta.tone}
                icon={allComplete ? <CheckCircleOutlineIcon fontSize="small" /> : undefined}
              />
            </div>
            <Typography variant="h2" component="h2">
              {status === 'rest-override' ? 'Rest Day' : workoutName}
            </Typography>
          </div>

          {status === 'workout' ? (
            <AppButton
              label="Rest Today"
              variant="outlined"
              color="inherit"
              size="small"
              startIcon={<HotelIcon fontSize="small" />}
              disabled={busy}
              onClick={onRestToday}
            />
          ) : status === 'rest-override' ? (
            <AppButton
              label="Undo Rest"
              variant="outlined"
              color="primary"
              size="small"
              startIcon={<UndoIcon fontSize="small" />}
              disabled={busy}
              onClick={onUndoRest}
            />
          ) : null}
        </div>

        {isRest ? (
          <Typography variant="body2" className="wtrack-workout-hero__rest-note">
            {status === 'rest-override'
              ? `Today is marked as an unplanned rest day. "${workoutName}" and subsequent split days shift forward by 1 day.`
              : 'Scheduled rest day in your repeating split. You can still log extra exercises below if you choose to train.'}
          </Typography>
        ) : null}

        <div className="wtrack-workout-hero__stats">
          <div className="wtrack-workout-hero__stat">
            <Typography variant="caption" className="wtrack-workout-hero__stat-label">
              Exercises
            </Typography>
            <Typography variant="h3" className="text-numeric">
              {totalExercises}
            </Typography>
          </div>
          <div className="wtrack-workout-hero__stat">
            <Typography variant="caption" className="wtrack-workout-hero__stat-label">
              Completed
            </Typography>
            <Typography variant="h3" className="text-numeric">
              {completedExercises}/{totalExercises}
            </Typography>
          </div>
          <div className="wtrack-workout-hero__stat">
            <Typography variant="caption" className="wtrack-workout-hero__stat-label">
              Logged Sets
            </Typography>
            <Typography variant="h3" className="text-numeric">
              {totalSets}
            </Typography>
          </div>
        </div>

        {!isRest && totalExercises > 0 ? (
          <div className="wtrack-workout-hero__progress">
            <div className="wtrack-workout-hero__progress-header">
              <Typography variant="caption">Workout Progress</Typography>
              <Typography variant="caption" className="text-numeric">
                {progressPercent}%
              </Typography>
            </div>
            <LinearProgress
              variant="determinate"
              value={progressPercent}
              color={allComplete ? 'success' : 'primary'}
              className="wtrack-workout-hero__progress-bar"
              aria-label="Workout progress"
            />
          </div>
        ) : null}
      </div>
    </AppCard>
  );
}
