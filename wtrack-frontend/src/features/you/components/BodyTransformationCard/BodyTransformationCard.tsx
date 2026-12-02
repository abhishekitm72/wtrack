import ShowChartIcon from '@mui/icons-material/ShowChart';
import { Typography } from '@mui/material';
import { AppCard } from '../../../../components/index.ts';
import {
  BODY_TREND_METRICS,
  BODY_TREND_TIMEFRAMES,
} from '../../../../constants/bodyStats.constants.ts';
import { formatShortLocalDate } from '../../../../utils/date.ts';
import { buildBodyTrendSeries } from '../../services/trends.service.ts';
import {
  computeSvgChartGeometry,
  getBodyTrendMetricMeta,
  type BodyTransformationCardProps,
} from './BodyTransformationCard.ts';
import './BodyTransformationCard.css';

export function BodyTransformationCard({
  checkIns,
  referenceDateKey,
  selectedMetric,
  selectedTimeframe,
  onSelectMetric,
  onSelectTimeframe,
}: BodyTransformationCardProps) {
  const meta = getBodyTrendMetricMeta(selectedMetric);
  const series = buildBodyTrendSeries(
    checkIns,
    selectedMetric,
    selectedTimeframe,
    referenceDateKey,
  );
  const geometry =
    series.points.length > 0
      ? computeSvgChartGeometry(
          series.points,
          series.minValue,
          series.maxValue,
          series.targetWeightKg,
        )
      : null;

  return (
    <AppCard className="wtrack-body-transform">
      <div className="wtrack-body-transform__header">
        <div>
          <span className="wtrack-body-transform__eyebrow">Body Transformation</span>
          <Typography variant="h2" component="h2" className="wtrack-body-transform__title">
            {meta.trendTitle}
          </Typography>
        </div>

        <div
          className="wtrack-body-transform__timeframes"
          role="group"
          aria-label="Trend timeframe"
        >
          {BODY_TREND_TIMEFRAMES.map((tf) => {
            const isActive = tf === selectedTimeframe;
            return (
              <button
                key={tf}
                type="button"
                aria-pressed={isActive}
                className={[
                  'wtrack-body-transform__tf-btn',
                  isActive ? 'wtrack-body-transform__tf-btn--active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onSelectTimeframe(tf)}
              >
                {tf}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="wtrack-body-transform__metrics"
        role="tablist"
        aria-label="Body transformation metric"
      >
        {BODY_TREND_METRICS.map((option) => {
          const isActive = option.key === selectedMetric;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={[
                'wtrack-body-transform__metric-chip',
                isActive ? 'wtrack-body-transform__metric-chip--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelectMetric(option.key)}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {series.points.length === 0 || !geometry ? (
        <div className="wtrack-body-transform__empty">
          <span className="wtrack-body-transform__empty-icon" aria-hidden="true">
            <ShowChartIcon />
          </span>
          <Typography variant="h4" component="p">
            No {meta.emptyNoun} trend yet
          </Typography>
          <Typography variant="body2" className="wtrack-body-transform__empty-desc">
            Log check-ins under This Week → Body Stats to populate monthly {meta.emptyNoun} charts.
          </Typography>
        </div>
      ) : (
        <div className="wtrack-body-transform__chart-wrap">
          <div className="wtrack-body-transform__stats-row">
            <span className="wtrack-body-transform__latest">
              {series.latestValue} {meta.unit}
            </span>
            {series.deltaValue !== null ? (
              <span className="wtrack-body-transform__delta">
                {series.deltaValue > 0 ? '+' : ''}
                {series.deltaValue} {meta.unit} ({selectedTimeframe})
              </span>
            ) : series.targetWeightKg !== null ? (
              <span className="wtrack-body-transform__delta">
                Target {series.targetWeightKg} kg
              </span>
            ) : null}
          </div>

          <svg
            className="wtrack-body-transform__svg"
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            role="img"
            aria-label={`${meta.trendTitle}: latest ${series.latestValue} ${meta.unit} across ${series.points.length} check-ins`}
          >
            {geometry.targetY !== null ? (
              <line
                x1={geometry.padX}
                y1={geometry.targetY}
                x2={geometry.width - geometry.padX}
                y2={geometry.targetY}
                className="wtrack-body-transform__target-line"
              />
            ) : null}

            {geometry.areaPath ? (
              <path d={geometry.areaPath} className="wtrack-body-transform__area" />
            ) : null}

            {geometry.coords.length >= 2 ? (
              <path d={geometry.linePath} className="wtrack-body-transform__line" />
            ) : null}

            {geometry.coords.map((coord) => (
              <circle
                key={coord.id}
                cx={coord.x}
                cy={coord.y}
                r={4}
                className="wtrack-body-transform__point"
              >
                <title>
                  {formatShortLocalDate(coord.date)}: {coord.value} {meta.unit}
                </title>
              </circle>
            ))}
          </svg>

          <div className="wtrack-body-transform__axis-row">
            <span>{formatShortLocalDate(series.points[0].date)}</span>
            <span>
              Range: {series.minValue}–{series.maxValue} {meta.unit}
            </span>
            <span>
              {formatShortLocalDate(series.points[series.points.length - 1].date)}
            </span>
          </div>
        </div>
      )}
    </AppCard>
  );
}
