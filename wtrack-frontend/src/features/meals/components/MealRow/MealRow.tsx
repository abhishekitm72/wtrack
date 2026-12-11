import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { ListCard, MacroSummary } from '../../../../components/index.ts';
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
  const hasFoods = meal.items.length > 0;

  return (
    <ListCard
      title={meal.title}
      openLabel={`Edit ${meal.title}`}
      onOpen={() => onSelect(meal.id)}
      moveLabel={meal.title}
      canMoveUp={index > 0}
      canMoveDown={index < totalMeals - 1}
      onMoveUp={() => onMoveUp(index)}
      onMoveDown={() => onMoveDown(index)}
      selected={selected}
      className="wtrack-meal-card"
      tile={<RestaurantIcon fontSize="small" />}
      tileTone="primary-subtle"
      value={hasFoods ? { amount: Math.round(macros.calories), unit: 'kcal' } : null}
      meta={
        formattedTime ? (
          <span className="wtrack-meal-card__time-pill">
            <AccessTimeIcon fontSize="inherit" aria-hidden="true" />
            <span>{formattedTime}</span>
          </span>
        ) : null
      }
      chips={
        hasFoods ? (
          <MacroSummary
            calories={macros.calories}
            proteinGrams={macros.proteinGrams}
            carbsGrams={macros.carbsGrams}
            fatGrams={macros.fatGrams}
            showCalories={false}
          />
        ) : undefined
      }
      emptyText="No foods yet"
    />
  );
}
