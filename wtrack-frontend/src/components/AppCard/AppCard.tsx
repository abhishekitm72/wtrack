import { Card, CardActionArea, CardActions, CardContent, Typography } from '@mui/material';
import { getAppCardClassName, type AppCardProps } from './AppCard.ts';
import './AppCard.css';

export function AppCard({
  title,
  description,
  header,
  headerAction,
  children,
  footer,
  selected = false,
  clickable = false,
  onClick,
  ariaLabel,
  className,
}: AppCardProps) {
  const isInteractive = Boolean(clickable || onClick);
  const cardClass = getAppCardClassName(selected, isInteractive, className);

  const headerSection =
    header ??
    (title || description || headerAction ? (
      <div className="wtrack-app-card__header">
        <div className="wtrack-app-card__title-group">
          {title ? (
            typeof title === 'string' ? (
              <Typography variant="h4" component="h3">
                {title}
              </Typography>
            ) : (
              title
            )
          ) : null}
          {description ? (
            <Typography variant="body2" className="wtrack-app-card__description">
              {description}
            </Typography>
          ) : null}
        </div>
        {headerAction ? <div>{headerAction}</div> : null}
      </div>
    ) : null);

  const body = (
    <>
      {headerSection}
      {children ? <CardContent className="wtrack-app-card__content">{children}</CardContent> : null}
    </>
  );

  return (
    <Card className={cardClass} variant="outlined">
      {isInteractive && onClick ? (
        <CardActionArea onClick={onClick} aria-label={ariaLabel}>
          {body}
        </CardActionArea>
      ) : (
        body
      )}
      {footer ? <CardActions className="wtrack-app-card__footer">{footer}</CardActions> : null}
    </Card>
  );
}
