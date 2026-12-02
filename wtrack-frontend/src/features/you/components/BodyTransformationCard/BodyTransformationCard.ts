import {
  BODY_TREND_METRICS,
  type BodyTrendMetricKey,
  type BodyTrendMetricOption,
  type BodyTrendTimeframe,
} from '../../../../constants/bodyStats.constants.ts';
import type { BodyStatCheckIn } from '../../../../database/index.ts';
import type { BodyTrendPoint } from '../../services/trends.service.ts';

export interface BodyTransformationCardProps {
  checkIns: readonly BodyStatCheckIn[];
  referenceDateKey: string;
  selectedMetric: BodyTrendMetricKey;
  selectedTimeframe: BodyTrendTimeframe;
  onSelectMetric: (metric: BodyTrendMetricKey) => void;
  onSelectTimeframe: (timeframe: BodyTrendTimeframe) => void;
}

export function getBodyTrendMetricMeta(metric: BodyTrendMetricKey): BodyTrendMetricOption {
  return BODY_TREND_METRICS.find((item) => item.key === metric) ?? BODY_TREND_METRICS[0];
}

export interface ChartCoordinate {
  id: string;
  date: string;
  value: number;
  x: number;
  y: number;
}

export interface SvgChartGeometry {
  width: number;
  height: number;
  padX: number;
  padY: number;
  coords: ChartCoordinate[];
  linePath: string;
  areaPath: string;
  targetY: number | null;
}

export function computeSvgChartGeometry(
  points: readonly BodyTrendPoint[],
  minValue: number,
  maxValue: number,
  targetWeightKg: number | null,
): SvgChartGeometry {
  const width = 320;
  const height = 140;
  const padX = 16;
  const padY = 16;
  const innerWidth = width - padX * 2;
  const innerHeight = height - padY * 2;

  const span = maxValue - minValue;
  const paddedMin = span > 0 ? minValue - span * 0.12 : minValue - 1;
  const paddedMax = span > 0 ? maxValue + span * 0.12 : maxValue + 1;
  const denom = paddedMax - paddedMin || 1;

  const toY = (val: number): number => {
    const ratio = (val - paddedMin) / denom;
    return Math.round((padY + innerHeight * (1 - ratio)) * 10) / 10;
  };

  const coords: ChartCoordinate[] = points.map((point, index) => {
    const x =
      points.length === 1
        ? width / 2
        : Math.round((padX + (innerWidth * index) / (points.length - 1)) * 10) / 10;
    return {
      id: point.id,
      date: point.date,
      value: point.value,
      x,
      y: toY(point.value),
    };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');

  const baselineY = height - padY;
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x} ${baselineY} L ${coords[0].x} ${baselineY} Z`
      : '';

  const targetY = targetWeightKg !== null ? toY(targetWeightKg) : null;

  return {
    width,
    height,
    padX,
    padY,
    coords,
    linePath,
    areaPath,
    targetY,
  };
}
