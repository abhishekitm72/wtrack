import RestaurantIcon from '@mui/icons-material/Restaurant';
import { Typography } from '@mui/material';
import { AppCard } from '../../../../components/index.ts';
import { NUTRITION_TREND_METRICS } from '../../../../constants/bodyStats.constants.ts';
import { buildWeeklyNutritionSeries } from '../../services/trends.service.ts';
import {
  formatNutritionAverage,
  formatNutritionTick,
  getMetricModifierClass,
  getNutritionMetricMeta,
  type NutritionTrendsCardProps,
} from './NutritionTrendsCard.ts';
import './NutritionTrendsCard.css';

export function NutritionTrendsCard({
  todayDateKey,
  weeklyMealLogs,
  goals,
  selectedMetric,
  onSelectMetric,
}: NutritionTrendsCardProps) {
  const meta = getNutritionMetricMeta(selectedMetric);
  const metricMod = getMetricModifierClass(selectedMetric);
  const series = buildWeeklyNutritionSeries(todayDateKey, weeklyMealLogs, goals, selectedMetric);

  const goalPercent = Math.min(100, Math.max(0, (series.goalValue / series.maxValue) * 100));
  const midTick = Math.round(series.maxValue / 2);

  return (
    <AppCard className="wtrack-nutrition-trends">
      <div className="wtrack-nutrition-trends__header">
        <div>
          <span className="wtrack-nutrition-trends__eyebrow">Nutrition Trends</span>
          <Typography variant="h2" component="h2" className="wtrack-nutrition-trends__title">
            {meta.heading}
          </Typography>
        </div>

        <span className="wtrack-nutrition-trends__days-pill" aria-label="Logged meal days in past 7 days">
          <RestaurantIcon fontSize="inherit" />
          {series.loggedDaysCount}/{series.totalDays} days
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Nutrition trend metric"
        className="wtrack-nutrition-trends__tabs"
      >
        {NUTRITION_TREND_METRICS.map((option) => {
          const optionMod = getMetricModifierClass(option.key);
          const isActive = option.key === selectedMetric;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={[
                'wtrack-nutrition-trends__tab',
                isActive ? 'wtrack-nutrition-trends__tab--active' : '',
                isActive ? `wtrack-nutrition-trends__tab--active-${optionMod}` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelectMetric(option.key)}
            >
              <span
                className={`wtrack-nutrition-trends__dot wtrack-nutrition-trends__dot--${optionMod}`}
                aria-hidden="true"
              />
              {option.label}
            </button>
          );
        })}
      </div>

      {series.loggedDaysCount === 0 ? (
        <div className="wtrack-nutrition-trends__empty">
          <span className="wtrack-nutrition-trends__empty-icon" aria-hidden="true">
            <RestaurantIcon />
          </span>
          <Typography variant="h4" component="p" className="wtrack-nutrition-trends__empty-title">
            No meals logged in the past 7 days
          </Typography>
          <Typography variant="body2" className="wtrack-nutrition-trends__empty-desc">
            Log your daily meals under Today → Meals to unlock calorie and macro trends.
          </Typography>
        </div>
      ) : (
        <>
          <div className="wtrack-nutrition-trends__summary-row">
            <span className="wtrack-nutrition-trends__avg">
              7-day avg {formatNutritionAverage(series.averageValue, meta.unit)}
            </span>
            <span className="wtrack-nutrition-trends__goal">
              Goal {formatNutritionAverage(series.goalValue, meta.unit)}
            </span>
          </div>

          <div
            className="wtrack-nutrition-trends__chart"
            role="img"
            aria-label={`${meta.heading} for the past 7 days. Average ${formatNutritionAverage(series.averageValue, meta.unit)}.`}
          >
            <div className="wtrack-nutrition-trends__y-axis" aria-hidden="true">
              <span>{formatNutritionTick(series.maxValue, meta.unit)}</span>
              <span>{formatNutritionTick(midTick, meta.unit)}</span>
              <span>0</span>
            </div>

            <div className="wtrack-nutrition-trends__plot-wrap">
              <div className="wtrack-nutrition-trends__bars-area">
                {series.goalValue > 0 ? (
                  <div
                    className="wtrack-nutrition-trends__goal-line"
                    style={{ bottom: `${goalPercent}%` }}
                    aria-hidden="true"
                  />
                ) : null}

                {series.days.map((day) => {
                  const pct = day.hasLoggedMeals
                    ? Math.max(6, Math.round((day.value / series.maxValue) * 100))
                    : 0;
                  return (
                    <div
                      key={day.date}
                      className="wtrack-nutrition-trends__bar-col"
                      title={`${day.weekdayLabel} (${day.date}): ${day.value} ${meta.unit}`}
                    >
                      <div
                        className={[
                          'wtrack-nutrition-trends__bar',
                          day.hasLoggedMeals
                            ? `wtrack-nutrition-trends__bar--${metricMod}`
                            : 'wtrack-nutrition-trends__bar--empty',
                        ].join(' ')}
                        style={day.hasLoggedMeals ? { height: `${pct}%` } : undefined}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="wtrack-nutrition-trends__x-axis">
                {series.days.map((day) => (
                  <span key={day.date}>{day.weekdayLabel}</span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </AppCard>
  );
}
