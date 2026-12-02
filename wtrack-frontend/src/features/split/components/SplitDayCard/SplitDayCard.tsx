import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import HotelIcon from '@mui/icons-material/Hotel';
import { IconButton, Tooltip } from '@mui/material';
import {
  getSplitDayDisplayName,
  getSplitDayNumberLabel,
} from '../../services/split.service.ts';
import {
  canMoveDayDown,
  canMoveDayUp,
  formatDayShortCode,
  formatDaySubtitle,
  type SplitDayCardProps,
} from './SplitDayCard.ts';
import './SplitDayCard.css';

export function SplitDayCard({
  day,
  totalDays,
  selected,
  isToday = false,
  onSelect,
  onMoveUp,
  onMoveDown,
}: SplitDayCardProps) {
  const dayNumber = getSplitDayNumberLabel(day.dayIndex);
  const displayName = getSplitDayDisplayName(day);
  const subtitle = formatDaySubtitle(day);

  const rowClasses = [
    'wtrack-split-row',
    selected ? 'wtrack-split-row--selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const tileClasses = [
    'wtrack-split-row__tile',
    isToday ? 'wtrack-split-row__tile--today' : '',
    day.type === 'rest' && !isToday ? 'wtrack-split-row__tile--rest' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rowClasses}>
      <button
        type="button"
        className="wtrack-split-row__trigger"
        onClick={() => onSelect(day.id)}
        aria-label={`Configure ${dayNumber}`}
        aria-current={selected ? 'true' : undefined}
      >
        <span className={tileClasses} aria-hidden="true">
          {day.type === 'rest' && !isToday ? (
            <HotelIcon fontSize="small" />
          ) : (
            formatDayShortCode(day.dayIndex)
          )}
        </span>

        <span className="wtrack-split-row__copy">
          <span className="wtrack-split-row__title-line">
            <span className="wtrack-split-row__title">{displayName}</span>
            {isToday ? <span className="wtrack-split-row__today-tag">Today</span> : null}
          </span>
          <span className="wtrack-split-row__sub">{subtitle}</span>
        </span>
      </button>

      <div className="wtrack-split-row__trailing">
        <Tooltip title="Move earlier">
          <span>
            <IconButton
              aria-label={`Move ${dayNumber} up`}
              size="small"
              disabled={!canMoveDayUp(day.dayIndex)}
              onClick={() => onMoveUp(day.dayIndex)}
              className="wtrack-split-row__icon-btn"
            >
              <ArrowUpwardIcon fontSize="inherit" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Move later">
          <span>
            <IconButton
              aria-label={`Move ${dayNumber} down`}
              size="small"
              disabled={!canMoveDayDown(day.dayIndex, totalDays)}
              onClick={() => onMoveDown(day.dayIndex)}
              className="wtrack-split-row__icon-btn"
            >
              <ArrowDownwardIcon fontSize="inherit" />
            </IconButton>
          </span>
        </Tooltip>
        <ChevronRightIcon fontSize="small" className="wtrack-split-row__chevron" aria-hidden="true" />
      </div>
    </div>
  );
}
