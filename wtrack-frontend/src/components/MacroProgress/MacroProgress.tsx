import { LinearProgress, Typography } from '@mui/material';
import {
  computeMacroFillPercent,
  formatGramValue,
  type MacroProgressProps,
} from './MacroProgress.ts';
import './MacroProgress.css';

export function MacroProgress({
  proteinGrams,
  proteinGoal,
  carbsGrams,
  carbsGoal,
  fatGrams,
  fatGoal,
}: MacroProgressProps) {
  const items = [
    {
      key: 'protein',
      label: 'PROTEIN',
      actual: proteinGrams,
      goal: proteinGoal,
      percent: computeMacroFillPercent(proteinGrams, proteinGoal),
    },
    {
      key: 'carbs',
      label: 'CARBS',
      actual: carbsGrams,
      goal: carbsGoal,
      percent: computeMacroFillPercent(carbsGrams, carbsGoal),
    },
    {
      key: 'fat',
      label: 'FAT',
      actual: fatGrams,
      goal: fatGoal,
      percent: computeMacroFillPercent(fatGrams, fatGoal),
    },
  ] as const;

  return (
    <div className="wtrack-macro-progress">
      {items.map((macro) => (
        <div
          key={macro.key}
          className={`wtrack-macro-progress__card wtrack-macro-progress__card--${macro.key}`}
        >
          <div className="wtrack-macro-progress__label-row">
            <span className={`wtrack-macro-progress__dot wtrack-macro-progress__dot--${macro.key}`} />
            <span className="wtrack-macro-progress__label">{macro.label}</span>
          </div>
          <Typography variant="body2" fontWeight={700} className="wtrack-macro-progress__values">
            {formatGramValue(macro.actual)}
            <span className="wtrack-macro-progress__goal">/{formatGramValue(macro.goal)}g</span>
          </Typography>
          <LinearProgress
            variant="determinate"
            value={macro.percent}
            className={`wtrack-macro-progress__bar wtrack-macro-progress__bar--${macro.key}`}
            aria-label={`${macro.label} progress`}
          />
        </div>
      ))}
    </div>
  );
}
