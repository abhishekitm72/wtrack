import AccessibilityNewIcon from '@mui/icons-material/AccessibilityNew';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { IconButton, Typography } from '@mui/material';
import { AppButton, AppCard } from '../../../../components/index.ts';
import { formatDayMonthYear } from '../../../../utils/date.ts';
import {
  getMeasurementSummaryChips,
  type BodyStatsSectionProps,
} from './BodyStatsSection.ts';
import './BodyStatsSection.css';

export function BodyStatsSection({
  checkIns,
  onOpenLogDialog,
  onEditCheckIn,
  onDeleteCheckIn,
}: BodyStatsSectionProps) {
  return (
    <AppCard className="wtrack-body-stats">
      <div className="wtrack-body-stats__header">
        <div>
          <span className="wtrack-body-stats__eyebrow">Body Stats</span>
          <Typography variant="h4" component="h2" className="wtrack-body-stats__subtitle">
            Weekly Check-In
          </Typography>
        </div>

        <AppButton
          label="Log Stats"
          variant="contained"
          size="small"
          startIcon={<AddIcon fontSize="small" />}
          onClick={onOpenLogDialog}
        />
      </div>

      {checkIns.length === 0 ? (
        <div className="wtrack-body-stats__empty">
          <span className="wtrack-body-stats__empty-icon" aria-hidden="true">
            <AccessibilityNewIcon />
          </span>
          <Typography variant="h4" component="p" className="wtrack-body-stats__empty-title">
            No weekly body stats logged yet
          </Typography>
          <Typography variant="body2" className="wtrack-body-stats__empty-desc">
            Record weekly body weight, optional body fat %, and circumference measurements to see
            monthly trends.
          </Typography>
        </div>
      ) : (
        <ul className="wtrack-body-stats__list" aria-label="Logged body stats check-ins">
          {checkIns.map((entry) => {
            const chips = getMeasurementSummaryChips(entry);
            const dateLabel = formatDayMonthYear(entry.date);
            return (
              <li key={entry.id} className="wtrack-body-stats__item">
                <div className="wtrack-body-stats__item-top">
                  <div className="wtrack-body-stats__item-primary">
                    <span className="wtrack-body-stats__weight">{entry.bodyWeightKg} kg</span>
                    <span className="wtrack-body-stats__date">{dateLabel}</span>
                    {entry.targetWeightKg !== null ? (
                      <span className="wtrack-body-stats__target">
                        Target {entry.targetWeightKg} kg
                      </span>
                    ) : null}
                  </div>

                  <div className="wtrack-body-stats__actions">
                    <IconButton
                      size="small"
                      aria-label={`Edit check-in from ${dateLabel}`}
                      onClick={() => onEditCheckIn(entry)}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label={`Delete check-in from ${dateLabel}`}
                      onClick={() => onDeleteCheckIn(entry)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </div>
                </div>

                {chips.length > 0 ? (
                  <div className="wtrack-body-stats__chips">
                    {chips.map((chip) => (
                      <span key={chip.label} className="wtrack-body-stats__chip">
                        {chip.label} <strong>{chip.value}</strong>
                      </span>
                    ))}
                  </div>
                ) : null}

                {entry.note ? <p className="wtrack-body-stats__note">{entry.note}</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </AppCard>
  );
}
