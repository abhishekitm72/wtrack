import { Typography } from '@mui/material';
import { AppBadge } from '../AppBadge/AppBadge.tsx';
import { formatSectionCount, type AppSectionHeaderProps } from './AppSectionHeader.ts';
import './AppSectionHeader.css';

export function AppSectionHeader({
  title,
  subtitle,
  count,
  action,
  className,
}: AppSectionHeaderProps) {
  const formattedCount = formatSectionCount(count);

  return (
    <div className={['wtrack-section-header', className ?? ''].filter(Boolean).join(' ')}>
      <div>
        <div className="wtrack-section-header__title-row">
          <Typography variant="h4" component="h2">
            {title}
          </Typography>
          {formattedCount !== null ? <AppBadge label={formattedCount} /> : null}
        </div>
        {subtitle ? (
          <Typography variant="body2" className="wtrack-section-header__subtitle">
            {subtitle}
          </Typography>
        ) : null}
      </div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
