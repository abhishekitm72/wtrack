import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import HotelIcon from '@mui/icons-material/Hotel';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import { IconButton, Tooltip, Typography } from '@mui/material';
import { AppBadge, AppButton, AppCard } from '../../../../components/index.ts';
import { formatSetsLabel } from '../../../exercises/services/exercise.service.ts';
import {
  getSplitDayDisplayName,
  getSplitDayNumberLabel,
  resolveDayExercises,
} from '../../services/split.service.ts';
import {
  canMoveDayDown,
  canMoveDayUp,
  type SplitDayCardProps,
} from './SplitDayCard.ts';
import './SplitDayCard.css';

export function SplitDayCard({
  day,
  totalDays,
  selected,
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

  return (
    <AppCard
      selected={selected}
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
      <div className="wtrack-split-day-card__body">
        <div>
          <div className="wtrack-split-day-card__badges">
            <AppBadge label={dayNumber} tone="primary" />
            <AppBadge
              label={day.type === 'workout' ? 'Workout' : 'Rest'}
              tone={day.type === 'workout' ? 'secondary' : 'default'}
              icon={
                day.type === 'workout' ? (
                  <FitnessCenterIcon fontSize="small" />
                ) : (
                  <HotelIcon fontSize="small" />
                )
              }
            />
            {mealPlan ? (
              <AppBadge
                label={mealPlan.name}
                tone="info"
                icon={<RestaurantMenuIcon fontSize="small" />}
              />
            ) : null}
          </div>
          <Typography variant="h4" component="h3">
            {displayName}
          </Typography>
        </div>

        {day.type === 'rest' ? (
          <Typography variant="body2" className="wtrack-split-day-card__empty-text">
            Scheduled rest day in the repeating cycle.
          </Typography>
        ) : assignedExercises.length === 0 ? (
          <Typography variant="body2" className="wtrack-split-day-card__empty-text">
            No exercises assigned yet.
          </Typography>
        ) : (
          <ol className="wtrack-split-day-card__exercises" aria-label={`${dayNumber} exercises`}>
            {assignedExercises.map(({ assignment, exercise }, index) => (
              <li key={assignment.id} className="wtrack-split-day-card__exercise-row">
                <div className="wtrack-split-day-card__exercise-name">
                  <Typography variant="caption" className="wtrack-split-day-card__order">
                    {index + 1}.
                  </Typography>
                  <Typography variant="body2" className="truncate">
                    {exercise ? exercise.name : 'Removed exercise'}
                  </Typography>
                </div>
                <AppBadge label={formatSetsLabel(assignment.sets)} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </AppCard>
  );
}
