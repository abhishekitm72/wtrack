import { Typography } from '@mui/material';
import { AppBadge } from '../../../../components/index.ts';
import { formatShortLocalDate } from '../../../../utils/date.ts';
import { formatHistorySetChip, type ExerciseHistoryProps } from './ExerciseHistory.ts';
import './ExerciseHistory.css';

export function ExerciseHistory({ sessions }: ExerciseHistoryProps) {
  if (sessions.length === 0) {
    return null;
  }

  return (
    <div className="wtrack-exercise-history" aria-label="Previous exercise history">
      <Typography variant="caption" className="wtrack-exercise-history__title">
        Recent History (Last {sessions.length}{' '}
        {sessions.length === 1 ? 'session' : 'sessions'})
      </Typography>

      <div className="wtrack-exercise-history__sessions">
        {sessions.map((session) => (
          <div key={session.workoutSessionId} className="wtrack-exercise-history__session">
            <Typography variant="caption" className="wtrack-exercise-history__date">
              {formatShortLocalDate(session.date)}
            </Typography>
            <div className="wtrack-exercise-history__sets">
              {session.sets.map((set) => (
                <AppBadge
                  key={set.id}
                  label={formatHistorySetChip(set.setNumber, set.weightKg, set.reps)}
                  variant="outlined"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
