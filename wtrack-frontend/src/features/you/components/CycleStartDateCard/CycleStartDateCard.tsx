import RepeatIcon from '@mui/icons-material/Repeat';
import { Typography } from '@mui/material';
import { AppCard } from '../../../../components/index.ts';
import {
  getCycleSummaryText,
  type CycleStartDateCardProps,
} from './CycleStartDateCard.ts';
import './CycleStartDateCard.css';

export function CycleStartDateCard({
  cycleStartDate,
  cycleLength,
  todayDateKey,
  onChangeCycleStartDate,
}: CycleStartDateCardProps) {
  const effectiveDate = cycleStartDate ?? todayDateKey;

  const handleDateChange = (next: string) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(next)) {
      void onChangeCycleStartDate(next);
    }
  };

  return (
    <AppCard className="wtrack-cycle-start-card">
      <div className="wtrack-cycle-start-card__row">
        <div>
          <span className="wtrack-cycle-start-card__eyebrow">Split Schedule</span>
          <Typography variant="h3" component="h2" className="wtrack-cycle-start-card__title">
            Cycle Start Date
          </Typography>
        </div>

        <input
          type="date"
          aria-label="Cycle Start Date"
          className="wtrack-cycle-start-card__date-input"
          value={effectiveDate}
          onChange={(e) => handleDateChange(e.target.value)}
        />
      </div>

      <div className="wtrack-cycle-start-card__meta">
        <RepeatIcon fontSize="small" aria-hidden="true" />
        <span>{getCycleSummaryText(cycleLength)}</span>
      </div>
    </AppCard>
  );
}
