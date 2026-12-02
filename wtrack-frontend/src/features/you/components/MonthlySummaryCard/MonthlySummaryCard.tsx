import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import HotelIcon from '@mui/icons-material/Hotel';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import ScaleOutlinedIcon from '@mui/icons-material/ScaleOutlined';
import { Typography } from '@mui/material';
import { AppCard } from '../../../../components/index.ts';
import { formatMonthYear } from '../../../../utils/date.ts';
import {
  formatWeightDelta,
  type MonthlySummaryCardProps,
} from './MonthlySummaryCard.ts';
import './MonthlySummaryCard.css';

export function MonthlySummaryCard({
  calendar,
  nutrition,
  bodyStats,
}: MonthlySummaryCardProps) {
  const monthLabel = formatMonthYear(calendar.year, calendar.month);

  return (
    <AppCard className="wtrack-monthly-summary">
      <div className="wtrack-monthly-summary__header">
        <div>
          <span className="wtrack-monthly-summary__eyebrow">Monthly Summary</span>
          <Typography variant="h2" component="h2" className="wtrack-monthly-summary__title">
            {monthLabel}
          </Typography>
        </div>

        <span className="wtrack-monthly-summary__rest-pill">
          <HotelIcon fontSize="inherit" aria-hidden="true" />
          {calendar.restCount} rest
        </span>
      </div>

      <div className="wtrack-monthly-summary__grid">
        <div className="wtrack-monthly-summary__tile">
          <span className="wtrack-monthly-summary__tile-label">
            <FitnessCenterIcon
              fontSize="inherit"
              className="wtrack-monthly-summary__tile-icon--primary"
              aria-hidden="true"
            />
            Training
          </span>
          <div className="wtrack-monthly-summary__tile-value">
            <span className="wtrack-monthly-summary__tile-number">
              {calendar.doneCount}/{calendar.scheduledWorkoutCount}
            </span>
            <span className="wtrack-monthly-summary__tile-unit">workouts</span>
          </div>
          <span className="wtrack-monthly-summary__tile-sub">
            {calendar.restCount} rest days
          </span>
        </div>

        <div className="wtrack-monthly-summary__tile">
          <span className="wtrack-monthly-summary__tile-label">
            <RestaurantIcon
              fontSize="inherit"
              className="wtrack-monthly-summary__tile-icon--secondary"
              aria-hidden="true"
            />
            Nutrition Avg
          </span>
          <div className="wtrack-monthly-summary__tile-value">
            <span className="wtrack-monthly-summary__tile-number">
              {nutrition.loggedDaysCount > 0 ? nutrition.avgCalories.toLocaleString() : '—'}
            </span>
            {nutrition.loggedDaysCount > 0 ? (
              <span className="wtrack-monthly-summary__tile-unit">kcal/d</span>
            ) : null}
          </div>
          <span className="wtrack-monthly-summary__tile-sub">
            {nutrition.loggedDaysCount > 0
              ? `${nutrition.loggedDaysCount} days · ${nutrition.avgProteinGrams}g P`
              : 'No meals logged'}
          </span>
        </div>

        <div className="wtrack-monthly-summary__tile">
          <span className="wtrack-monthly-summary__tile-label">
            <ScaleOutlinedIcon
              fontSize="inherit"
              className="wtrack-monthly-summary__tile-icon--secondary"
              aria-hidden="true"
            />
            Logged Volume
          </span>
          <div className="wtrack-monthly-summary__tile-value">
            <span className="wtrack-monthly-summary__tile-number">
              {calendar.totalSets > 0 ? calendar.totalVolumeKg.toLocaleString() : '—'}
            </span>
            {calendar.totalSets > 0 ? (
              <span className="wtrack-monthly-summary__tile-unit">kg</span>
            ) : null}
          </div>
          <span className="wtrack-monthly-summary__tile-sub">
            {calendar.totalSets > 0 ? `${calendar.totalSets} sets logged` : 'No sets logged'}
          </span>
        </div>

        <div className="wtrack-monthly-summary__tile">
          <span className="wtrack-monthly-summary__tile-label">
            <MonitorWeightOutlinedIcon
              fontSize="inherit"
              className="wtrack-monthly-summary__tile-icon--secondary"
              aria-hidden="true"
            />
            Body Stats
          </span>
          <div className="wtrack-monthly-summary__tile-value">
            <span className="wtrack-monthly-summary__tile-number">
              {bodyStats.latestWeightKg !== null ? bodyStats.latestWeightKg : '—'}
            </span>
            {bodyStats.latestWeightKg !== null ? (
              <span className="wtrack-monthly-summary__tile-unit">kg</span>
            ) : null}
          </div>
          <span className="wtrack-monthly-summary__tile-sub">
            {formatWeightDelta(bodyStats.weightDeltaKg, bodyStats.checkInCount)}
          </span>
        </div>
      </div>
    </AppCard>
  );
}
