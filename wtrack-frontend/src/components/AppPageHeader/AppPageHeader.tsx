import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Breadcrumbs, IconButton, Link, Typography } from '@mui/material';
import { hasBreadcrumbs, type AppPageHeaderProps } from './AppPageHeader.ts';
import './AppPageHeader.css';

export function AppPageHeader({
  title,
  subtitle,
  breadcrumbs,
  onBack,
  backLabel = 'Go back',
  actions,
  className,
}: AppPageHeaderProps) {
  return (
    <header className={['wtrack-page-header', className ?? ''].filter(Boolean).join(' ')}>
      {hasBreadcrumbs(breadcrumbs) ? (
        <Breadcrumbs aria-label="Breadcrumb">
          {breadcrumbs!.map((crumb, index) =>
            crumb.onClick && index < breadcrumbs!.length - 1 ? (
              <Link
                key={crumb.label}
                component="button"
                type="button"
                underline="hover"
                color="inherit"
                onClick={crumb.onClick}
              >
                {crumb.label}
              </Link>
            ) : (
              <Typography key={crumb.label} variant="body2" color="text.secondary">
                {crumb.label}
              </Typography>
            ),
          )}
        </Breadcrumbs>
      ) : null}

      <div className="wtrack-page-header__row">
        <div className="wtrack-page-header__heading">
          {onBack ? (
            <IconButton aria-label={backLabel} onClick={onBack} edge="start">
              <ArrowBackIcon />
            </IconButton>
          ) : null}
          <div>
            <Typography variant="h2" component="h1">
              {title}
            </Typography>
            {subtitle ? (
              <Typography variant="body2" className="wtrack-page-header__subtitle">
                {subtitle}
              </Typography>
            ) : null}
          </div>
        </div>

        {actions ? <div className="wtrack-page-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}
