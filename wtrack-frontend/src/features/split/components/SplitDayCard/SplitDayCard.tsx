import HotelIcon from '@mui/icons-material/Hotel';
import { AppBadge, ListCard, type ListCardTileTone } from '../../../../components/index.ts';
import {
  getSplitDayDisplayName,
  getSplitDayNumberLabel,
} from '../../services/split.service.ts';
import {
  MAX_EXERCISE_CHIPS,
  canMoveDayDown,
  canMoveDayUp,
  formatDayExerciseCount,
  formatDayShortCode,
  type SplitDayCardProps,
} from './SplitDayCard.ts';
import './SplitDayCard.css';

export function SplitDayCard({
  day,
  totalDays,
  selected,
  isToday = false,
  exerciseNames,
  onSelect,
  onMoveUp,
  onMoveDown,
}: SplitDayCardProps) {
  const dayNumber = getSplitDayNumberLabel(day.dayIndex);
  const isRest = day.type === 'rest';
  const showsRestIcon = isRest && !isToday;
  const shownNames = exerciseNames.slice(0, MAX_EXERCISE_CHIPS);
  const hiddenCount = exerciseNames.length - shownNames.length;
  const tileTone: ListCardTileTone = isToday ? 'primary' : isRest ? 'muted' : 'neutral';

  return (
    <ListCard
      title={getSplitDayDisplayName(day)}
      openLabel={`Configure ${dayNumber}`}
      onOpen={() => onSelect(day.id)}
      moveLabel={dayNumber}
      canMoveUp={canMoveDayUp(day.dayIndex)}
      canMoveDown={canMoveDayDown(day.dayIndex, totalDays)}
      onMoveUp={() => onMoveUp(day.dayIndex)}
      onMoveDown={() => onMoveDown(day.dayIndex)}
      selected={selected}
      quiet={isRest}
      className="wtrack-split-card"
      tile={showsRestIcon ? <HotelIcon fontSize="small" /> : formatDayShortCode(day.dayIndex)}
      tileTone={tileTone}
      value={formatDayExerciseCount(day)}
      meta={
        <>
          {isToday ? <AppBadge label="Today" tone="primary" /> : null}
          {isRest ? <span className="wtrack-split-card__rest-label">Rest</span> : null}
        </>
      }
      chips={
        !isRest && exerciseNames.length > 0 ? (
          <>
            {shownNames.map((name, index) => (
              <span key={`${index}-${name}`} className="wtrack-split-card__chip">
                {name}
              </span>
            ))}
            {hiddenCount > 0 ? <span className="wtrack-split-card__chip">+{hiddenCount}</span> : null}
          </>
        ) : undefined
      }
      emptyText={isRest ? undefined : 'No exercises yet'}
    />
  );
}
