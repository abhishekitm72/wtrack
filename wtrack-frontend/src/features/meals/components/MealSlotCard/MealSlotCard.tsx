import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import LocalCafeOutlinedIcon from '@mui/icons-material/LocalCafeOutlined';
import NightsStayOutlinedIcon from '@mui/icons-material/NightsStayOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import WbTwilightIcon from '@mui/icons-material/WbTwilight';
import { Button, IconButton, Tooltip, Typography } from '@mui/material';
import { AppCard, MacroSummary } from '../../../../components/index.ts';
import type { DailyMealSlotType } from '../../../../database/index.ts';
import { sumLoggedItemMacros } from '../../services/nutrition.service.ts';
import type { MealSlotCardProps } from './MealSlotCard.ts';
import './MealSlotCard.css';

function renderSlotIcon(slotType: DailyMealSlotType) {
  switch (slotType) {
    case 'breakfast':
      return <WbTwilightIcon fontSize="small" />;
    case 'lunch':
      return <WbSunnyOutlinedIcon fontSize="small" />;
    case 'pre-workout':
    case 'post-workout':
      return <FitnessCenterIcon fontSize="small" />;
    case 'snacks1':
    case 'snacks2':
      return <LocalCafeOutlinedIcon fontSize="small" />;
    case 'before-bed':
      return <NightsStayOutlinedIcon fontSize="small" />;
    default:
      return <RestaurantIcon fontSize="small" />;
  }
}

export function MealSlotCard({
  slot,
  onToggleComplete,
  onRequestAddFood,
  onRemoveItem,
  onDeleteExtraSlot,
}: MealSlotCardProps) {
  const slotTotals = sumLoggedItemMacros(slot.items);

  return (
    <AppCard selected={slot.isCompleted}>
      <div className="wtrack-meal-slot">
        <div className="wtrack-meal-slot__header">
          <div className="wtrack-meal-slot__left">
            <Tooltip
              title={slot.isCompleted ? `Mark ${slot.title} incomplete` : `Mark ${slot.title} complete`}
            >
              <IconButton
                aria-label={
                  slot.isCompleted
                    ? `Mark ${slot.title} incomplete`
                    : `Mark ${slot.title} complete`
                }
                color={slot.isCompleted ? 'success' : 'default'}
                edge="start"
                onClick={() => void onToggleComplete(slot.id, !slot.isCompleted)}
              >
                {slot.isCompleted ? <CheckCircleIcon /> : <RadioButtonUncheckedIcon />}
              </IconButton>
            </Tooltip>

            <span className="wtrack-meal-slot__icon" aria-hidden="true">
              {renderSlotIcon(slot.slotType)}
            </span>

            <Typography
              variant="h4"
              component="h3"
              className={slot.isCompleted ? 'wtrack-meal-slot__title-done' : undefined}
            >
              {slot.title}
            </Typography>
          </div>

          <div className="wtrack-meal-slot__actions">
            <Button
              size="small"
              startIcon={<AddIcon fontSize="small" />}
              aria-label={`Add food to ${slot.title}`}
              onClick={() => onRequestAddFood(slot)}
              className="wtrack-meal-slot__add-btn"
            >
              Add
            </Button>
            {slot.isExtra && onDeleteExtraSlot ? (
              <Tooltip title={`Delete ${slot.title}`}>
                <IconButton
                  aria-label={`Delete ${slot.title}`}
                  size="small"
                  color="error"
                  onClick={() => void onDeleteExtraSlot(slot.id)}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ) : null}
          </div>
        </div>

        {slot.items.length === 0 ? (
          <Typography variant="body2" className="wtrack-meal-slot__empty">
            Nothing logged yet
          </Typography>
        ) : (
          <>
            <div className="wtrack-meal-slot__items">
              {slot.items.map((item) => (
                <div key={item.id} className="wtrack-meal-slot__item">
                  <div className="wtrack-meal-slot__item-info">
                    <Typography variant="body2" fontWeight={600}>
                      {item.foodName}
                    </Typography>
                    <Typography variant="caption" className="wtrack-meal-slot__item-sub">
                      {item.servings} × {item.servingSize} · {item.calories} kcal · P {item.proteinGrams}g · C {item.carbsGrams}g · F {item.fatGrams}g
                    </Typography>
                  </div>
                  <Tooltip title={`Remove ${item.foodName}`}>
                    <IconButton
                      aria-label={`Remove ${item.foodName} from ${slot.title}`}
                      size="small"
                      color="error"
                      onClick={() => void onRemoveItem(slot.id, item.id)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              ))}
            </div>

            <MacroSummary
              calories={slotTotals.calories}
              proteinGrams={slotTotals.proteinGrams}
              carbsGrams={slotTotals.carbsGrams}
              fatGrams={slotTotals.fatGrams}
            />
          </>
        )}
      </div>
    </AppCard>
  );
}
