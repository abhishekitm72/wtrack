import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import HotelIcon from '@mui/icons-material/Hotel';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import { IconButton, Tooltip, Typography } from '@mui/material';
import { AppBadge, AppButton, AppCard } from '../../../../components/index.ts';
import {
  getSplitDayDisplayName,
  getSplitDayNumberLabel,
  resolveDayExercises,
} from '../../services/split.service.ts';
import {
  canMoveDayDown,
  canMoveDayUp,
  formatDayShortCode,
  formatExercisePreviewLine,
  type SplitDayCardProps,
} from './SplitDayCard.ts';
import './SplitDayCard.css';

export function SplitDayCard({
  day,
  totalDays,
  selected,
  isToday = false,
  canDelete,
  exerciseMap,
  mealPlan,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDelete,
}: SplitDayCardProps) {
  const dayNumber = getSplitDayNumberLabel(day.dayIndex);
  const displayName = getSplitDayDisplayName(day);
  const assignedExercises = resolveDayExercises(day, exerciseMap);
  const previewNames = assignedExercises.map(({ exercise }) =>
    exercise ? exercise.name : 'Removed exercise',
  );
  const previewLine = formatExercisePreviewLine(previewNames, day.type === 'rest');

  const tileClasses = [
    'wtrack-split-day-card__tile',
    isToday ? 'wtrack-split-day-card__tile--today' : '',
    day.type === 'rest' && !isToday ? 'wtrack-split-day-card__tile--rest' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <AppCard
      selected={selected}
      className={isToday ? 'wtrack-split-day-card--today' : undefined}
      footer={
        <div className="wtrack-split-day-card__footer">
          <div className="wtrack-split-day-card__reorder">
            <Tooltip title="Move day earlier">
              <span>
                <IconButton
                  aria-label={`Move ${dayNumber} up`}
                  size="small"
                  disabled={!canMoveDayUp(day.dayIndex)}
                  onClick={() => onMoveUp(day.dayIndex)}
                >
                  <ArrowUpwardIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Move day later">
              <span>
                <IconButton
                  aria-label={`Move ${dayNumber} down`}
                  size="small"
                  disabled={!canMoveDayDown(day.dayIndex, totalDays)}
                  onClick={() => onMoveDown(day.dayIndex)}
                >
                  <ArrowDownwardIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </div>

          <div className="wtrack-split-day-card__actions">
            <AppButton
              label="Configure"
              variant={selected ? 'contained' : 'outlined'}
              size="small"
              startIcon={<EditOutlinedIcon fontSize="small" />}
              ariaLabel={`Configure ${dayNumber}`}
              onClick={() => onSelect(day.id)}
            />
            <Tooltip title={canDelete ? 'Delete day' : 'A split requires at least 1 day'}>
              <span>
                <IconButton
                  aria-label={`Delete ${dayNumber}`}
                  size="small"
                  color="error"
                  disabled={!canDelete}
                  onClick={() => onDelete(day)}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </div>
        </div>
      }
    >
      <div className="wtrack-split-day-card__row">
        <div className={tileClasses} aria-hidden="true">
          {day.type === 'rest' && !isToday ? (
            <HotelIcon fontSize="small" />
          ) : (
            formatDayShortCode(day.dayIndex)
          )}
        </div>

        <div className="wtrack-split-day-card__info">
          <div className="wtrack-split-day-card__title-row">
            <Typography variant="h4" component="h3">
              {displayName}
            </Typography>
            {isToday ? <span className="wtrack-split-day-card__today-pill">TODAY</span> : null}
            {day.type === 'rest' ? (
              <span className="wtrack-split-day-card__rest-pill">REST</span>
            ) : null}
          </div>

          <Typography variant="body2" className="wtrack-split-day-card__preview">
            {previewLine}
          </Typography>

          {mealPlan ? (
            <div className="wtrack-split-day-card__meal-row">
              <AppBadge
                label={mealPlan.name}
                tone="info"
                icon={<RestaurantMenuIcon fontSize="small" />}
              />
            </div>
          ) : null}
        </div>

        {day.type === 'workout' ? (
          <div className="wtrack-split-day-card__trailing" aria-hidden="true">
            <span className="wtrack-split-day-card__count-circle">
              {assignedExercises.length}
            </span>
            <ChevronRightIcon fontSize="small" className="wtrack-split-day-card__chevron" />
          </div>
        ) : null}
      </div>
    </AppCard>
  );
}
