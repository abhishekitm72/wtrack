import BedtimeIcon from '@mui/icons-material/Bedtime';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { IconButton, Typography } from '@mui/material';
import { AppCard } from '../../../../components/index.ts';
import { CALENDAR_WEEKDAY_HEADERS } from '../../../../constants/bodyStats.constants.ts';
import { formatMonthYear } from '../../../../utils/date.ts';
import {
  getCalendarSubtitle,
  type MonthlyCalendarCardProps,
} from './MonthlyCalendarCard.ts';
import './MonthlyCalendarCard.css';

export function MonthlyCalendarCard({
  calendar,
  onPrevMonth,
  onNextMonth,
}: MonthlyCalendarCardProps) {
  const monthLabel = formatMonthYear(calendar.year, calendar.month);

  return (
    <AppCard className="wtrack-monthly-calendar">
      <div className="wtrack-monthly-calendar__header">
        <div>
          <span className="wtrack-monthly-calendar__eyebrow">Monthly Calendar</span>
          <Typography variant="h2" component="h2" className="wtrack-monthly-calendar__title">
            {monthLabel}
          </Typography>
          <Typography variant="body2" className="wtrack-monthly-calendar__subtitle">
            {getCalendarSubtitle(calendar.doneCount, calendar.scheduledWorkoutCount)}
          </Typography>
        </div>

        <div className="wtrack-monthly-calendar__nav">
          <IconButton aria-label="Previous month" onClick={onPrevMonth} size="small">
            <ChevronLeftIcon />
          </IconButton>
          <IconButton aria-label="Next month" onClick={onNextMonth} size="small">
            <ChevronRightIcon />
          </IconButton>
        </div>
      </div>

      <div className="wtrack-monthly-calendar__weekdays" aria-hidden="true">
        {CALENDAR_WEEKDAY_HEADERS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>

      <div
        className="wtrack-monthly-calendar__grid"
        role="grid"
        aria-label={`Workout schedule for ${monthLabel}`}
      >
        {Array.from({ length: calendar.leadingEmptyCells }).map((_, idx) => (
          <div key={`empty-${idx}`} aria-hidden="true" />
        ))}

        {calendar.cells.map((cell) => {
          const titleText = cell.label
            ? `${cell.date}: ${cell.label} (${cell.status})`
            : cell.date;
          return (
            <div
              key={cell.date}
              role="gridcell"
              title={titleText}
              aria-label={titleText}
              className={[
                'wtrack-monthly-calendar__cell',
                `wtrack-monthly-calendar__cell--${cell.status}`,
                cell.isToday ? 'wtrack-monthly-calendar__cell--today' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <span className="wtrack-monthly-calendar__day-num">{cell.dayNumber}</span>
              {cell.status === 'done' ? (
                <span
                  className="wtrack-monthly-calendar__dot wtrack-monthly-calendar__dot--done"
                  aria-hidden="true"
                />
              ) : null}
              {cell.status === 'planned' ? (
                <span
                  className="wtrack-monthly-calendar__dot wtrack-monthly-calendar__dot--planned"
                  aria-hidden="true"
                />
              ) : null}
              {cell.status === 'rest' ? (
                <span className="wtrack-monthly-calendar__rest-icon" aria-hidden="true">
                  <BedtimeIcon fontSize="inherit" />
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="wtrack-monthly-calendar__legend" aria-label="Calendar legend">
        <span className="wtrack-monthly-calendar__legend-item">
          <span
            className="wtrack-monthly-calendar__dot wtrack-monthly-calendar__dot--done"
            aria-hidden="true"
          />
          Done ({calendar.doneCount})
        </span>
        <span className="wtrack-monthly-calendar__legend-item">
          <span
            className="wtrack-monthly-calendar__dot wtrack-monthly-calendar__dot--planned"
            aria-hidden="true"
          />
          Planned ({calendar.plannedCount})
        </span>
        <span className="wtrack-monthly-calendar__legend-item">
          <span
            className="wtrack-monthly-calendar__dot wtrack-monthly-calendar__dot--rest"
            aria-hidden="true"
          />
          Rest ({calendar.restCount})
        </span>
      </div>
    </AppCard>
  );
}
