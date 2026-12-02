import { useEffect, useMemo, useState } from 'react';
import { ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { AppBadge, AppButton, AppCard, AppTextField } from '../../../../components/index.ts';
import {
  MAX_PROFILE_HEIGHT_CM,
  MIN_PROFILE_HEIGHT_CM,
} from '../../../../constants/profile.constants.ts';
import {
  BMI_CATEGORIES,
  calculateBmi,
  cmToFeetInches,
  feetInchesToCm,
  kgToLb,
  lbToKg,
  type BmiUnitSystem,
} from '../../services/bmi.service.ts';
import type { BmiCalculatorProps } from './BmiCalculator.ts';
import './BmiCalculator.css';

function parsePositiveNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseNonNegativeNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function BmiCalculator({
  savedHeightCm,
  latestWeightKg,
  fallbackWeightKg = null,
  onSaveHeight,
}: BmiCalculatorProps) {
  const [unit, setUnit] = useState<BmiUnitSystem>('metric');

  // Metric inputs
  const [heightCmInput, setHeightCmInput] = useState('');
  const [weightKgInput, setWeightKgInput] = useState('');

  // Imperial inputs
  const [feetInput, setFeetInput] = useState('');
  const [inchesInput, setInchesInput] = useState('');
  const [weightLbInput, setWeightLbInput] = useState('');

  const [savingHeight, setSavingHeight] = useState(false);

  useEffect(() => {
    if (savedHeightCm !== null) {
      setHeightCmInput(String(savedHeightCm));
      const { feet, inches } = cmToFeetInches(savedHeightCm);
      setFeetInput(String(feet));
      setInchesInput(String(inches));
    }
  }, [savedHeightCm]);

  useEffect(() => {
    const initialWeight = latestWeightKg ?? fallbackWeightKg;
    if (initialWeight !== null) {
      setWeightKgInput((prev) => (prev === '' ? String(initialWeight) : prev));
      setWeightLbInput((prev) => (prev === '' ? String(kgToLb(initialWeight)) : prev));
    }
  }, [latestWeightKg, fallbackWeightKg]);

  const effectiveHeightCm = useMemo(() => {
    if (unit === 'metric') {
      return parsePositiveNumber(heightCmInput);
    }
    const feet = parseNonNegativeNumber(feetInput);
    const inches = parseNonNegativeNumber(inchesInput);
    if (feet === null || inches === null || (feet === 0 && inches === 0)) {
      return null;
    }
    return feetInchesToCm(feet, inches);
  }, [unit, heightCmInput, feetInput, inchesInput]);

  const effectiveWeightKg = useMemo(() => {
    if (unit === 'metric') {
      return parsePositiveNumber(weightKgInput);
    }
    const lb = parsePositiveNumber(weightLbInput);
    return lb !== null ? lbToKg(lb) : null;
  }, [unit, weightKgInput, weightLbInput]);

  const result = useMemo(() => {
    if (effectiveWeightKg === null || effectiveHeightCm === null) {
      return null;
    }
    return calculateBmi(effectiveWeightKg, effectiveHeightCm);
  }, [effectiveWeightKg, effectiveHeightCm]);

  const handleUnitChange = (
    _event: React.MouseEvent<HTMLElement>,
    nextUnit: BmiUnitSystem | null,
  ) => {
    if (!nextUnit || nextUnit === unit) return;

    if (nextUnit === 'imperial') {
      const cm = parsePositiveNumber(heightCmInput);
      if (cm !== null) {
        const { feet, inches } = cmToFeetInches(cm);
        setFeetInput(String(feet));
        setInchesInput(String(inches));
      }
      const kg = parsePositiveNumber(weightKgInput);
      if (kg !== null) {
        setWeightLbInput(String(kgToLb(kg)));
      }
    } else {
      const feet = parseNonNegativeNumber(feetInput);
      const inches = parseNonNegativeNumber(inchesInput);
      if (feet !== null && inches !== null && (feet > 0 || inches > 0)) {
        setHeightCmInput(String(feetInchesToCm(feet, inches)));
      }
      const lb = parsePositiveNumber(weightLbInput);
      if (lb !== null) {
        setWeightKgInput(String(lbToKg(lb)));
      }
    }

    setUnit(nextUnit);
  };

  const canSaveHeight =
    effectiveHeightCm !== null &&
    effectiveHeightCm >= MIN_PROFILE_HEIGHT_CM &&
    effectiveHeightCm <= MAX_PROFILE_HEIGHT_CM &&
    Math.round(effectiveHeightCm * 10) / 10 !== savedHeightCm;

  const handleSaveHeightClick = async () => {
    if (effectiveHeightCm === null) return;
    setSavingHeight(true);
    try {
      await onSaveHeight(Math.round(effectiveHeightCm * 10) / 10);
    } finally {
      setSavingHeight(false);
    }
  };

  const healthyRangeText = useMemo(() => {
    if (!result) return null;
    if (unit === 'imperial') {
      return `${kgToLb(result.healthyWeightMinKg)} – ${kgToLb(result.healthyWeightMaxKg)} lb`;
    }
    return `${result.healthyWeightMinKg} – ${result.healthyWeightMaxKg} kg`;
  }, [result, unit]);

  return (
    <div className="wtrack-bmi">
      <div className="wtrack-bmi__unit-row">
        <ToggleButtonGroup
          value={unit}
          exclusive
          size="small"
          color="primary"
          aria-label="BMI unit system"
          onChange={handleUnitChange}
        >
          <ToggleButton value="metric">Metric (cm / kg)</ToggleButton>
          <ToggleButton value="imperial">Imperial (ft / lb)</ToggleButton>
        </ToggleButtonGroup>
      </div>

      {unit === 'metric' ? (
        <div className="wtrack-bmi__inputs-grid">
          <AppTextField
            id="bmi-height-cm"
            label="Height (cm)"
            type="number"
            value={heightCmInput}
            onChange={setHeightCmInput}
            placeholder="e.g., 175"
          />
          <AppTextField
            id="bmi-weight-kg"
            label="Weight (kg)"
            type="number"
            value={weightKgInput}
            onChange={setWeightKgInput}
            placeholder="e.g., 70"
          />
        </div>
      ) : (
        <div className="wtrack-bmi__inputs-grid wtrack-bmi__inputs-grid--imperial">
          <AppTextField
            id="bmi-height-ft"
            label="Height (ft)"
            type="number"
            value={feetInput}
            onChange={setFeetInput}
            placeholder="e.g., 5"
          />
          <AppTextField
            id="bmi-height-in"
            label="Height (in)"
            type="number"
            value={inchesInput}
            onChange={setInchesInput}
            placeholder="e.g., 9"
          />
          <AppTextField
            id="bmi-weight-lb"
            label="Weight (lb)"
            type="number"
            value={weightLbInput}
            onChange={setWeightLbInput}
            placeholder="e.g., 154"
          />
        </div>
      )}

      {canSaveHeight ? (
        <div className="wtrack-bmi__save-row">
          <AppButton
            label="Save Height"
            size="small"
            variant="outlined"
            loading={savingHeight}
            onClick={() => void handleSaveHeightClick()}
          />
        </div>
      ) : null}

      <AppCard>
        {result ? (
          <div className="wtrack-bmi__result" aria-live="polite">
            <div className="wtrack-bmi__score-row">
              <div className="wtrack-bmi__score-block">
                <span className="wtrack-bmi__score-label">Your BMI</span>
                <span className="wtrack-bmi__score-value">{result.bmi.toFixed(1)}</span>
              </div>
              <AppBadge label={result.label} tone={result.tone} />
            </div>

            <div className="wtrack-bmi__scale" aria-hidden="true">
              <div className="wtrack-bmi__scale-track">
                <span className="wtrack-bmi__scale-seg wtrack-bmi__scale-seg--underweight" />
                <span className="wtrack-bmi__scale-seg wtrack-bmi__scale-seg--normal" />
                <span className="wtrack-bmi__scale-seg wtrack-bmi__scale-seg--overweight" />
                <span className="wtrack-bmi__scale-seg wtrack-bmi__scale-seg--obese" />
              </div>
              <span
                className="wtrack-bmi__scale-marker"
                style={{ left: `${result.indicatorPercent}%` }}
              />
            </div>

            {healthyRangeText ? (
              <div className="wtrack-bmi__healthy-row">
                <span className="wtrack-bmi__healthy-label">Healthy weight range</span>
                <span className="wtrack-bmi__healthy-value">{healthyRangeText}</span>
              </div>
            ) : null}

            <div className="wtrack-bmi__ranges" role="list" aria-label="BMI categories">
              {BMI_CATEGORIES.map((item) => {
                const active = item.id === result.category;
                return (
                  <div
                    key={item.id}
                    role="listitem"
                    className={[
                      'wtrack-bmi__range-row',
                      active ? 'wtrack-bmi__range-row--active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="wtrack-bmi__range-name">
                      <span
                        className={`wtrack-bmi__range-dot wtrack-bmi__range-dot--${item.id}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="wtrack-bmi__range-bounds">{item.rangeLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <Typography variant="body2" className="wtrack-bmi__empty">
            Enter your height and weight above to calculate your BMI and healthy weight range.
          </Typography>
        )}
      </AppCard>
    </div>
  );
}
