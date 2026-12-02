import { useState, type MouseEvent } from 'react';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Typography } from '@mui/material';
import { AppCard, MacroSummary } from '../../../../components/index.ts';
import { computeMealPlanSummary } from '../../services/nutrition.service.ts';
import { formatAttachedSplitDaysLabel, type MealPlanCardProps } from './MealPlanCard.ts';
import './MealPlanCard.css';

export function MealPlanCard({
  plan,
  attachedSplitDays,
  onEdit,
  onDelete,
}: MealPlanCardProps) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const summary = computeMealPlanSummary(plan);

  const handleOpenMenu = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
  };

  const handleCloseMenu = () => setMenuAnchor(null);

  return (
    <>
      <AppCard clickable>
        <div className="wtrack-meal-plan-card">
          <div className="wtrack-meal-plan-card__top">
            <button
              type="button"
              className="wtrack-meal-plan-card__title-btn"
              aria-label={`Edit ${plan.name}`}
              onClick={() => onEdit(plan)}
            >
              <Typography variant="h4" component="h3">
                {plan.name}
              </Typography>
              <Typography variant="body2" className="wtrack-meal-plan-card__subtitle">
                {summary.foodCount} {summary.foodCount === 1 ? 'food' : 'foods'}
              </Typography>
            </button>

            <IconButton
              aria-label={`Options for ${plan.name}`}
              size="small"
              onClick={handleOpenMenu}
            >
              <MoreHorizIcon />
            </IconButton>
          </div>

          <button
            type="button"
            className="wtrack-meal-plan-card__body-btn"
            onClick={() => onEdit(plan)}
          >
            <MacroSummary
              calories={summary.calories}
              proteinGrams={summary.proteinGrams}
              carbsGrams={summary.carbsGrams}
              fatGrams={summary.fatGrams}
            />

            <Typography variant="caption" className="wtrack-meal-plan-card__attachment">
              {formatAttachedSplitDaysLabel(attachedSplitDays)}
            </Typography>
          </button>
        </div>
      </AppCard>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={handleCloseMenu}>
        <MenuItem
          onClick={() => {
            handleCloseMenu();
            onEdit(plan);
          }}
        >
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit Plan</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleCloseMenu();
            onDelete(plan);
          }}
        >
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete Plan</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
