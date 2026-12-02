import HistoryIcon from '@mui/icons-material/History';
import { Typography } from '@mui/material';
import { AppBadge } from '../../../../components/index.ts';
import { formatShortLocalDate } from '../../../../utils/date.ts';
import { formatHistorySetChip, type ExerciseHistoryProps } from './ExerciseHistory.ts';
import './ExerciseHistory.css';

export function ExerciseHistory({ sessions }: ExerciseHistoryProps) {
  return (
    <div className="wtrack-exercise-history" aria-label="Previous exercise history">
      <div className="wtrack-exercise-history__header">
        <HistoryIcon fontSize="inherit" />
        <span className="wtrack-exercise-history__title">PREVIOUS</span>
      </div>

      {sessions.length === 0 ? (
        <Typography variant="body2" className="wtrack-exercise-history__empty">
          No previous sessions logged
        </Typography>
      ) : (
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
      )}
    </div>
  );
}
