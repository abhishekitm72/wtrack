import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { IconButton, Tooltip, Typography } from '@mui/material';
import { AppCard } from '../AppCard/AppCard.tsx';
import { getListCardClassName, getListCardTileClassName, type ListCardProps } from './ListCard.ts';
import './ListCard.css';

/** One item of a reorderable list: a tap anywhere opens it, the arrows move it. */
export function ListCard({
  title,
  openLabel,
  onOpen,
  moveLabel,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  tile,
  tileTone = 'neutral',
  value,
  meta,
  chips,
  emptyText,
  selected = false,
  quiet = false,
  className,
}: ListCardProps) {
  const thirdLine = chips ?? (emptyText ? <span className="wtrack-list-card__empty">{emptyText}</span> : null);
  const bodyClasses = ['wtrack-list-card__body', thirdLine ? '' : 'wtrack-list-card__body--two-lines']
    .filter(Boolean)
    .join(' ');

  return (
    <AppCard clickable selected={selected} className={getListCardClassName(quiet, className)}>
      <div className={bodyClasses}>
        <span className={getListCardTileClassName(tileTone)} aria-hidden="true">
          {tile}
        </span>

        <Typography variant="h4" component="h3" className="wtrack-list-card__title">
          {title}
        </Typography>

        {/* Covers the whole card, so a tap anywhere opens it; the move buttons sit above it.
            Placed after the name so a screen reader meets the name first. */}
        <button
          type="button"
          className="wtrack-list-card__trigger"
          onClick={onOpen}
          aria-label={openLabel}
          aria-current={selected ? 'true' : undefined}
        />

        {value ? (
          <span className="wtrack-list-card__value">
            <span className="wtrack-list-card__value-num">{value.amount}</span>{' '}
            <span className="wtrack-list-card__value-unit">{value.unit}</span>
          </span>
        ) : null}

        <div className="wtrack-list-card__meta">{meta}</div>

        <div className="wtrack-list-card__actions">
          <Tooltip title="Move earlier">
            <span>
              <IconButton
                size="small"
                aria-label={`Move ${moveLabel} up`}
                disabled={!canMoveUp}
                onClick={onMoveUp}
                className="wtrack-list-card__icon-btn"
              >
                <ArrowUpwardIcon fontSize="inherit" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Move later">
            <span>
              <IconButton
                size="small"
                aria-label={`Move ${moveLabel} down`}
                disabled={!canMoveDown}
                onClick={onMoveDown}
                className="wtrack-list-card__icon-btn"
              >
                <ArrowDownwardIcon fontSize="inherit" />
              </IconButton>
            </span>
          </Tooltip>
          <ChevronRightIcon fontSize="small" className="wtrack-list-card__chevron" aria-hidden="true" />
        </div>

        {thirdLine ? <div className="wtrack-list-card__chips">{thirdLine}</div> : null}
      </div>
    </AppCard>
  );
}
