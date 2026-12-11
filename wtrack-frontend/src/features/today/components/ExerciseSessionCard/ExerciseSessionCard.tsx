import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CheckIcon from '@mui/icons-material/Check';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { Button, Collapse, IconButton, Tooltip, Typography } from '@mui/material';
import { AppBadge, AppCard } from '../../../../components/index.ts';
import { recallDraftPlan, rememberDraftPlan } from '../../services/draftPlanStore.ts';
import { computeExerciseAnalytics } from '../../services/exerciseHistory.service.ts';
import {
  applyDraftWeight,
  parseRepRange,
  planDraftSets,
  type DraftSet,
} from '../../services/quickLog.service.ts';
import { ExerciseHistory } from '../ExerciseHistory/ExerciseHistory.tsx';
import { LoggedSetRow, WorkoutSetRow } from '../WorkoutSetRow/WorkoutSetRow.tsx';
import {
  FIRST_TIME_WEIGHT_HELPER,
  formatExerciseSetSummary,
  type ExerciseSessionCardProps,
} from './ExerciseSessionCard.ts';
import './ExerciseSessionCard.css';

export function ExerciseSessionCard({
  exerciseSession,
  notes,
  repRange,
  weightStepKg,
  sets,
  historySessions,
  expanded,
  onToggleExpand,
  onToggleComplete,
  onDone,
  onSaveSet,
  onDeleteSet,
}: ExerciseSessionCardProps) {
  const analytics = useMemo(
    () => computeExerciseAnalytics(sets, historySessions),
    [sets, historySessions],
  );

  // The sets still to do, shown on screen only until "Done" saves them. Planned again whenever the
  // logged sets or completion change; a completed exercise starts with none. Rows already shown for
  // the same plan come back after the card is rebuilt (Workout/Meals switch, leaving Today).
  const planKey = `${exerciseSession.id}:${sets.length}:${exerciseSession.isCompleted}`;
  const makePlan = () => recallDraftPlan(exerciseSession.id, planKey) ?? ({
    key: planKey,
    ...planDraftSets({
      plannedCount: exerciseSession.isCompleted ? 0 : exerciseSession.defaultSets,
      loggedSets: sets,
      lastSession: historySessions[0] ?? null,
      repRange,
      weightStepKg,
    }),
  });
  const [plan, setPlan] = useState(makePlan);
  if (plan.key !== planKey) {
    setPlan(makePlan());
  }
  useEffect(() => {
    rememberDraftPlan(exerciseSession.id, plan);
  }, [exerciseSession.id, plan]);
  const [saving, setSaving] = useState(false);

  const setDrafts = (update: (drafts: DraftSet[]) => DraftSet[]) =>
    setPlan((prev) => ({ ...prev, drafts: update(prev.drafts) }));

  const handleDraftChange = (index: number, patch: { weightKg?: number; reps?: number }) => {
    setDrafts((drafts) => {
      const next =
        patch.weightKg !== undefined
          ? applyDraftWeight(drafts, index, patch.weightKg, plan.firstTime)
          : drafts;
      return patch.reps !== undefined
        ? next.map((row, rowIndex) => (rowIndex === index ? { ...row, reps: patch.reps! } : row))
        : next;
    });
  };

  const handleAddDraft = () => {
    setDrafts((drafts) => {
      const lastLogged = sets.length > 0 ? [...sets].sort((a, b) => a.setNumber - b.setNumber)[sets.length - 1] : null;
      const above = drafts[drafts.length - 1] ?? lastLogged;
      const copy: DraftSet = above
        ? { weightKg: above.weightKg, reps: above.reps, weightEdited: false }
        : { weightKg: 0, reps: parseRepRange(repRange).low, weightEdited: false };
      return [...drafts, copy];
    });
  };

  const handleDone = async () => {
    setSaving(true);
    try {
      await onDone(plan.drafts.map(({ weightKg, reps }) => ({ weightKg, reps })));
    } finally {
      setSaving(false);
    }
  };

  const showDone = !exerciseSession.isCompleted || plan.drafts.length > 0;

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

            {sets.length + plan.drafts.length > 0 ? (
              <div className="wtrack-exercise-session-card__sets">
                {sets.map((set) => (
                  <LoggedSetRow
                    key={set.id}
                    set={set}
                    weightStepKg={weightStepKg}
                    isPR={analytics.prSetIds.has(set.id)}
                    positiveDelta={analytics.positiveDeltaBySetId[set.id] ?? null}
                    onSave={onSaveSet}
                    onDelete={onDeleteSet}
                  />
                ))}
                {plan.drafts.map((draft, index) => (
                  <WorkoutSetRow
                    key={`draft-${index}`}
                    setNumber={sets.length + index + 1}
                    weightKg={draft.weightKg}
                    reps={draft.reps}
                    weightStepKg={weightStepKg}
                    weightHelperText={
                      plan.firstTime && index === 0 && sets.length === 0
                        ? FIRST_TIME_WEIGHT_HELPER
                        : undefined
                    }
                    disabled={saving}
                    onChange={(patch) => handleDraftChange(index, patch)}
                    onDelete={() =>
                      setDrafts((drafts) => drafts.filter((_, rowIndex) => rowIndex !== index))
                    }
                  />
                ))}
              </div>
            ) : null}

            <div className="wtrack-exercise-session-card__actions">
              {showDone ? (
                <Button
                  startIcon={<CheckIcon fontSize="small" />}
                  disabled={saving}
                  onClick={() => void handleDone()}
                  className="wtrack-exercise-session-card__done-btn"
                >
                  Done
                </Button>
              ) : null}
              <Button
                startIcon={<AddIcon fontSize="small" />}
                disabled={saving}
                onClick={handleAddDraft}
                className="wtrack-exercise-session-card__add-set-btn"
              >
                Add Set
              </Button>
            </div>

            <ExerciseHistory sessions={historySessions} />
          </div>
        </Collapse>
      </div>
    </AppCard>
  );
}
