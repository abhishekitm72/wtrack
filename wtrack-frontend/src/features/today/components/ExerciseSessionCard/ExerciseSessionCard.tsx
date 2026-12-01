import { useMemo } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { Collapse, IconButton, Tooltip, Typography } from '@mui/material';
import { AppBadge, AppButton, AppCard } from '../../../../components/index.ts';
import { computeExerciseAnalytics } from '../../services/exerciseHistory.service.ts';
import { ExerciseHistory } from '../ExerciseHistory/ExerciseHistory.tsx';
import { WorkoutSetRow } from '../WorkoutSetRow/WorkoutSetRow.tsx';
import {
  canLogDefaultSets,
  formatLogDefaultSetsLabel,
  type ExerciseSessionCardProps,
} from './ExerciseSessionCard.ts';
import './ExerciseSessionCard.css';

export function ExerciseSessionCard({
  exerciseSession,
  displayOrder,
  notes,
  sets,
  historySessions,
  expanded,
  onToggleExpand,
  onToggleComplete,
  onLogDefaultSets,
  onAddSet,
  onSaveSet,
  onDeleteSet,
}: ExerciseSessionCardProps) {
  const analytics = useMemo(
    () => computeExerciseAnalytics(sets, historySessions),
    [sets, historySessions],
  );

  const allowLogDefault = canLogDefaultSets(sets.length, exerciseSession.defaultSets);

  return (
    <AppCard selected={exerciseSession.isCompleted}>
      <div className="wtrack-exercise-session-card">
        <div className="wtrack-exercise-session-card__header">
          <button
            type="button"
            className="wtrack-exercise-session-card__header-main"
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${exerciseSession.exerciseName}`}
            onClick={onToggleExpand}
          >
            <div className="wtrack-exercise-session-card__title-group">
              <Typography
                variant="h4"
                component="h3"
                className={
                  exerciseSession.isCompleted
                    ? 'wtrack-exercise-session-card__title-completed'
                    : undefined
                }
              >
                {displayOrder}. {exerciseSession.exerciseName}
              </Typography>
              <div className="wtrack-exercise-session-card__meta">
                <AppBadge
                  label={`${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`}
                  tone={sets.length > 0 ? 'primary' : 'default'}
                />
                {exerciseSession.isExtra ? <AppBadge label="Extra" tone="info" /> : null}
                {exerciseSession.isCompleted ? <AppBadge label="Done" tone="success" /> : null}
                {analytics.hasPR ? (
                  <AppBadge
                    label="PR"
                    tone="secondary"
                    icon={<EmojiEventsIcon fontSize="small" />}
                  />
                ) : null}
              </div>
            </div>
          </button>

          <div className="wtrack-exercise-session-card__header-actions">
            <Tooltip
              title={
                exerciseSession.isCompleted
                  ? 'Mark exercise incomplete'
                  : 'Mark exercise complete'
              }
            >
              <IconButton
                aria-label={
                  exerciseSession.isCompleted
                    ? `Mark ${exerciseSession.exerciseName} incomplete`
                    : `Mark ${exerciseSession.exerciseName} complete`
                }
                color={exerciseSession.isCompleted ? 'success' : 'default'}
                onClick={() => void onToggleComplete(!exerciseSession.isCompleted)}
              >
                {exerciseSession.isCompleted ? (
                  <CheckCircleIcon />
                ) : (
                  <RadioButtonUncheckedIcon />
                )}
              </IconButton>
            </Tooltip>

            <IconButton
              aria-label={expanded ? 'Collapse exercise details' : 'Expand exercise details'}
              onClick={onToggleExpand}
            >
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </div>
        </div>

        <Collapse in={expanded} unmountOnExit>
          <div className="wtrack-exercise-session-card__body">
            {notes ? (
              <Typography variant="body2" className="wtrack-exercise-session-card__notes">
                {notes}
              </Typography>
            ) : null}

            <div className="wtrack-exercise-session-card__actions">
              <AppButton
                label={formatLogDefaultSetsLabel(exerciseSession.defaultSets)}
                variant="outlined"
                size="small"
                startIcon={<PlaylistAddIcon fontSize="small" />}
                disabled={!allowLogDefault}
                onClick={() => void onLogDefaultSets()}
              />
              <AppButton
                label="Add Set"
                variant="contained"
                size="small"
                startIcon={<AddIcon fontSize="small" />}
                onClick={() => void onAddSet()}
              />
            </div>

            {sets.length > 0 ? (
              <div className="wtrack-exercise-session-card__sets">
                {sets.map((set) => (
                  <WorkoutSetRow
                    key={set.id}
                    set={set}
                    isPR={analytics.prSetIds.has(set.id)}
                    positiveDelta={analytics.positiveDeltaBySetId[set.id] ?? null}
                    onSave={onSaveSet}
                    onDelete={onDeleteSet}
                  />
                ))}
              </div>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No sets logged yet. Tap &ldquo;{formatLogDefaultSetsLabel(exerciseSession.defaultSets)}&rdquo; or &ldquo;Add Set&rdquo; to begin.
              </Typography>
            )}

            <ExerciseHistory sessions={historySessions} />
          </div>
        </Collapse>
      </div>
    </AppCard>
  );
}
