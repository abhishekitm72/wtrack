import { formatMacroValue, type MacroSummaryProps } from './MacroSummary.ts';
import './MacroSummary.css';

export function MacroSummary({
  calories,
  proteinGrams,
  carbsGrams,
  fatGrams,
  showCalories = true,
  className,
}: MacroSummaryProps) {
  return (
    <div className={['wtrack-macro-summary', className ?? ''].filter(Boolean).join(' ')}>
      {showCalories ? (
        <span className="wtrack-macro-summary__pill wtrack-macro-summary__pill--calories">
          <span className="wtrack-macro-summary__key">cal</span>
          <span className="wtrack-macro-summary__val">{Math.round(calories)}</span>
          <span>kcal</span>
        </span>
      ) : null}
      <span className="wtrack-macro-summary__pill wtrack-macro-summary__pill--protein">
        <span className="wtrack-macro-summary__key">P</span>
        <span className="wtrack-macro-summary__val">{formatMacroValue(proteinGrams)}</span>
        <span>g</span>
      </span>
      <span className="wtrack-macro-summary__pill wtrack-macro-summary__pill--carbs">
        <span className="wtrack-macro-summary__key">C</span>
        <span className="wtrack-macro-summary__val">{formatMacroValue(carbsGrams)}</span>
        <span>g</span>
      </span>
      <span className="wtrack-macro-summary__pill wtrack-macro-summary__pill--fat">
        <span className="wtrack-macro-summary__key">F</span>
        <span className="wtrack-macro-summary__val">{formatMacroValue(fatGrams)}</span>
        <span>g</span>
      </span>
    </div>
  );
}
