import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { IconButton, Tooltip, Typography } from '@mui/material';
import { AppButton, AppCard } from '../../../../components/index.ts';
import { formatMealTime, sumPlanSlotMacros } from '../../services/nutrition.service.ts';
import type { PlanMealCardProps } from './PlanMealCard.ts';
import './PlanMealCard.css';

export function PlanMealCard({
  slot,
  index,
  totalMeals,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDelete,
}: PlanMealCardProps) {
  const macros = sumPlanSlotMacros(slot);
  const formattedTime = formatMealTime(slot.time);
  const foodPreview =
    slot.items.length === 0
      ? 'No foods added yet'
      : `${slot.items.map((item) => item.foodName).join(', ')} · ${macros.calories} kcal`;

  return (
    <AppCard selected={selected}>
      <div className="wtrack-plan-meal-card">
        <button
          type="button"
          className="wtrack-plan-meal-card__main"
          onClick={() => onSelect(slot.id)}
          aria-label={`Select ${slot.title}`}
        >
          <span className="wtrack-plan-meal-card__tile" aria-hidden="true">
            M{index + 1}
          </span>

          <div className="wtrack-plan-meal-card__info">
            <div className="wtrack-plan-meal-card__title-line">
              <Typography variant="h4" component="h3">
                {slot.title}
              </Typography>
              {formattedTime ? (
                <span className="wtrack-plan-meal-card__time-pill">
                  <AccessTimeIcon fontSize="inherit" aria-hidden="true" />
                  <span>{formattedTime}</span>
                </span>
              ) : null}
            </div>

            <Typography variant="body2" className="wtrack-plan-meal-card__summary">
              {foodPreview}
            </Typography>
          </div>

          <span className="wtrack-plan-meal-card__right" aria-hidden="true">
            <span className="wtrack-plan-meal-card__count">{slot.items.length}</span>
            <ChevronRightIcon fontSize="small" className="wtrack-plan-meal-card__chevron" />
          </span>
        </button>

        <div className="wtrack-plan-meal-card__footer">
          <div className="wtrack-plan-meal-card__reorder">
            <Tooltip title="Move meal up">
              <span>
                <IconButton
                  size="small"
                  aria-label={`Move ${slot.title} up`}
                  disabled={index === 0}
                  onClick={() => onMoveUp(index)}
                >
                  <ArrowUpwardIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Move meal down">
              <span>
                <IconButton
                  size="small"
                  aria-label={`Move ${slot.title} down`}
                  disabled={index === totalMeals - 1}
                  onClick={() => onMoveDown(index)}
                >
                  <ArrowDownwardIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </div>

          <div className="wtrack-plan-meal-card__actions">
            <AppButton
              label="Configure"
              ariaLabel={`Configure ${slot.title}`}
              size="small"
              startIcon={<EditOutlinedIcon fontSize="small" />}
              onClick={() => onSelect(slot.id)}
            />
            <Tooltip title={`Delete ${slot.title}`}>
              <IconButton
                size="small"
                color="error"
                aria-label={`Delete ${slot.title}`}
                onClick={() => onDelete(slot)}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </div>
        </div>
      </div>
    </AppCard>
  );
}
