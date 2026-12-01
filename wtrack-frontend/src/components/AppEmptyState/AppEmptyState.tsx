import { Typography } from '@mui/material';
import { AppButton } from '../AppButton/AppButton.tsx';
import { hasEmptyStateActions, type AppEmptyStateProps } from './AppEmptyState.ts';
import './AppEmptyState.css';

export function AppEmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: AppEmptyStateProps) {
  return (
    <div className={['wtrack-empty-state', className ?? ''].filter(Boolean).join(' ')}>
      {icon ? <div className="wtrack-empty-state__icon">{icon}</div> : null}
      <Typography variant="h4" component="h3">
        {title}
      </Typography>
      {description ? (
        <Typography variant="body2" className="wtrack-empty-state__description">
          {description}
        </Typography>
      ) : null}
      {hasEmptyStateActions(primaryAction, secondaryAction) ? (
        <div className="wtrack-empty-state__actions">
          {primaryAction ? (
            <AppButton
              label={primaryAction.label}
              onClick={primaryAction.onClick}
              startIcon={primaryAction.startIcon}
            />
          ) : null}
          {secondaryAction ? (
            <AppButton
              label={secondaryAction.label}
              variant="outlined"
              onClick={secondaryAction.onClick}
              startIcon={secondaryAction.startIcon}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
