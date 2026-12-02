import { useMemo } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { Button, Collapse, IconButton, Tooltip, Typography } from '@mui/material';
import { AppBadge, AppCard } from '../../../../components/index.ts';
import { computeExerciseAnalytics } from '../../services/exerciseHistory.service.ts';
import { ExerciseHistory } from '../ExerciseHistory/ExerciseHistory.tsx';
import { WorkoutSetRow } from '../WorkoutSetRow/WorkoutSetRow.tsx';
import {
  canLogDefaultSets,
  formatExerciseSetSummary,
  formatLogDefaultSetsLabel,
  type ExerciseSessionCardProps,
} from './ExerciseSessionCard.ts';
import './ExerciseSessionCard.css';

export function ExerciseSessionCard({
  exerciseSession,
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
              edge="start"
              onClick={() => void onToggleComplete(!exerciseSession.isCompleted)}
            >
              {exerciseSession.isCompleted ? (
                <CheckCircleIcon />
              ) : (
                <RadioButtonUncheckedIcon />
              )}
            </IconButton>
          </Tooltip>

          <button
            type="button"
            className="wtrack-exercise-session-card__header-main"
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${exerciseSession.exerciseName}`}
            onClick={onToggleExpand}
          >
            <div className="wtrack-exercise-session-card__title-group">
              <div className="wtrack-exercise-session-card__title-row">
                <Typography
                  variant="h4"
                  component="h3"
                  className={
                    exerciseSession.isCompleted
                      ? 'wtrack-exercise-session-card__title-completed'
                      : undefined
                  }
                >
                  {exerciseSession.exerciseName}
                </Typography>
                {exerciseSession.isExtra ? <AppBadge label="Extra" tone="info" /> : null}
                {analytics.hasPR ? (
                  <AppBadge
                    label="PR"
                    tone="secondary"
                    icon={<EmojiEventsIcon fontSize="small" />}
                  />
                ) : null}
              </div>
              <Typography variant="body2" className="wtrack-exercise-session-card__subtitle">
                {formatExerciseSetSummary(sets.length, exerciseSession.defaultSets)}
              </Typography>
            </div>

            <span className="wtrack-exercise-session-card__chevron" aria-hidden="true">
              {expanded ? <KeyboardArrowDownIcon /> : <ChevronRightIcon />}
            </span>
          </button>
        </div>

        <Collapse in={expanded} unmountOnExit>
          <div className="wtrack-exercise-session-card__body">
            {notes ? (
              <Typography variant="body2" className="wtrack-exercise-session-card__notes">
                {notes}
              </Typography>
            ) : null}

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
            ) : null}

            <div className="wtrack-exercise-session-card__actions">
              {allowLogDefault ? (
                <Button
                  startIcon={<LayersOutlinedIcon fontSize="small" />}
                  onClick={() => void onLogDefaultSets()}
                  className="wtrack-exercise-session-card__log-btn"
                >
                  {formatLogDefaultSetsLabel(exerciseSession.defaultSets)}
                </Button>
              ) : null}
              <Button
                startIcon={<AddIcon fontSize="small" />}
                onClick={() => void onAddSet()}
                className="wtrack-exercise-session-card__add-set-btn"
              >
                1 Set
              </Button>
            </div>

            <ExerciseHistory sessions={historySessions} />
          </div>
        </Collapse>
      </div>
    </AppCard>
  );
}
