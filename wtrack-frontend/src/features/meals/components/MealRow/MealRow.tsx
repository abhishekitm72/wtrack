import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { IconButton, Tooltip } from '@mui/material';
import { formatMealTime, sumMealMacros } from '../../services/nutrition.service.ts';
import type { MealRowProps } from './MealRow.ts';
import './MealRow.css';

export function MealRow({
  meal,
  index,
  totalMeals,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
}: MealRowProps) {
  const macros = sumMealMacros(meal);
  const formattedTime = formatMealTime(meal.time);
  const itemCountLabel = meal.items.length === 1 ? '1 food' : `${meal.items.length} foods`;
  const subline =
    meal.items.length === 0
      ? 'No foods yet'
      : `${itemCountLabel} · ${macros.calories} kcal · P ${macros.proteinGrams}g · C ${macros.carbsGrams}g · F ${macros.fatGrams}g`;

  const rowClasses = [
    'wtrack-meal-row',
    selected ? 'wtrack-meal-row--selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rowClasses}>
      <button
        type="button"
        className="wtrack-meal-row__trigger"
        onClick={() => onSelect(meal.id)}
        aria-label={`Edit ${meal.title}`}
        aria-current={selected ? 'true' : undefined}
      >
        <span className="wtrack-meal-row__copy">
          <span className="wtrack-meal-row__title-line">
            <span className="wtrack-meal-row__title">{meal.title}</span>
            {formattedTime ? (
              <span className="wtrack-meal-row__time">
                <AccessTimeIcon fontSize="inherit" aria-hidden="true" />
                <span>{formattedTime}</span>
              </span>
            ) : null}
          </span>
          <span className="wtrack-meal-row__sub">{subline}</span>
        </span>
      </button>

      <div className="wtrack-meal-row__trailing">
        <Tooltip title="Move earlier">
          <span>
            <IconButton
              size="small"
              aria-label={`Move ${meal.title} up`}
              disabled={index === 0}
              onClick={() => onMoveUp(index)}
              className="wtrack-meal-row__icon-btn"
            >
              <ArrowUpwardIcon fontSize="inherit" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Move later">
          <span>
            <IconButton
              size="small"
              aria-label={`Move ${meal.title} down`}
              disabled={index === totalMeals - 1}
              onClick={() => onMoveDown(index)}
              className="wtrack-meal-row__icon-btn"
            >
              <ArrowDownwardIcon fontSize="inherit" />
            </IconButton>
          </span>
        </Tooltip>
        <ChevronRightIcon fontSize="small" className="wtrack-meal-row__chevron" aria-hidden="true" />
      </div>
    </div>
  );
}
