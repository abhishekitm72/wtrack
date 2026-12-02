import { useEffect, useState } from 'react';
import { InputAdornment, TextField } from '@mui/material';
import { AppButton, AppDialog } from '../../../../components/index.ts';
import {
  validateBodyStatForm,
  type BodyStatFormDraft,
} from '../../services/trends.service.ts';
import {
  createInitialBodyStatDraft,
  type LogBodyStatsDialogProps,
} from './LogBodyStatsDialog.ts';
import './LogBodyStatsDialog.css';

interface MeasurementFieldSpec {
  field: keyof BodyStatFormDraft;
  label: string;
  placeholder: string;
  unit: string;
  fullWidth?: boolean;
}

const TORSO_FIELDS: readonly MeasurementFieldSpec[] = [
  { field: 'neckCm', label: 'Neck', placeholder: '38.5', unit: 'cm' },
  { field: 'chestCm', label: 'Chest', placeholder: '101.5', unit: 'cm' },
  { field: 'bellyCm', label: 'Belly', placeholder: '84.0', unit: 'cm' },
  { field: 'waistCm', label: 'Waist', placeholder: '80.5', unit: 'cm' },
  { field: 'hipCm', label: 'Hip', placeholder: '96.0', unit: 'cm', fullWidth: true },
];

const LIMB_FIELDS: readonly MeasurementFieldSpec[] = [
  { field: 'leftArmCm', label: 'Left Arm', placeholder: '36.4', unit: 'cm' },
  { field: 'rightArmCm', label: 'Right Arm', placeholder: '36.7', unit: 'cm' },
  { field: 'leftThighCm', label: 'Left Thigh', placeholder: '57.8', unit: 'cm' },
  { field: 'rightThighCm', label: 'Right Thigh', placeholder: '58.0', unit: 'cm' },
];

export function LogBodyStatsDialog({
  open,
  defaultDateKey,
  initialEntry,
  defaultTargetWeightKg = null,
  onClose,
  onSave,
}: LogBodyStatsDialogProps) {
  const [draft, setDraft] = useState<BodyStatFormDraft>(() =>
    createInitialBodyStatDraft(defaultDateKey, initialEntry, defaultTargetWeightKg),
  );
  const [submitted, setSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(createInitialBodyStatDraft(defaultDateKey, initialEntry, defaultTargetWeightKg));
      setSubmitted(false);
      setIsSaving(false);
      setSubmitError(null);
    }
  }, [open, defaultDateKey, initialEntry, defaultTargetWeightKg]);

  const validation = validateBodyStatForm(draft);

  const updateField = (field: keyof BodyStatFormDraft, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setSubmitError(null);
  };

  const handleSave = async () => {
    setSubmitted(true);
    const result = validateBodyStatForm(draft);
    if (!result.isValid || !result.payload) {
      return;
    }

    setIsSaving(true);
    setSubmitError(null);
    try {
      await onSave(result.payload, initialEntry?.id ?? null);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save body stats.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderNumericField = (spec: MeasurementFieldSpec) => {
    const errorMsg = submitted ? validation.errors[spec.field] : undefined;
    const inputId = `body-stat-${spec.field}`;
    return (
      <div
        key={spec.field}
        className={[
          'wtrack-body-stats-dialog__field',
          spec.fullWidth ? 'wtrack-body-stats-dialog__field--full' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <label htmlFor={inputId} className="wtrack-body-stats-dialog__label">
          {spec.label}
        </label>
        <TextField
          id={inputId}
          size="small"
          value={draft[spec.field]}
          placeholder={spec.placeholder}
          onChange={(e) => updateField(spec.field, e.target.value)}
          error={Boolean(errorMsg)}
          helperText={errorMsg}
          className="wtrack-body-stats-dialog__input"
          slotProps={{
            htmlInput: {
              inputMode: 'decimal',
              'aria-label': spec.label,
            },
            input: {
              endAdornment: <InputAdornment position="end">{spec.unit}</InputAdornment>,
            },
          }}
        />
      </div>
    );
  };

  return (
    <AppDialog
      open={open}
      title={initialEntry ? 'Edit Body Stats' : 'Log Body Stats'}
      onClose={onClose}
      disableClose={isSaving}
      ariaLabelledBy="log-body-stats-dialog-title"
      actions={
        <>
          <AppButton label="Cancel" variant="text" onClick={onClose} disabled={isSaving} />
          <AppButton label="Save" variant="contained" onClick={handleSave} loading={isSaving} />
        </>
      }
    >
      <div className="wtrack-body-stats-dialog">
        {submitError ? (
          <div role="alert" className="wtrack-body-stats-dialog__error">
            {submitError}
          </div>
        ) : null}

        <section className="wtrack-body-stats-dialog__card" aria-label="Composition">
          <span className="wtrack-body-stats-dialog__eyebrow">Composition</span>
          <div className="wtrack-body-stats-dialog__grid">
            {renderNumericField({
              field: 'bodyWeightKg',
              label: 'Body Weight',
              placeholder: '74.2',
              unit: 'kg',
            })}
            {renderNumericField({
              field: 'bodyFatPercent',
              label: 'Body Fat (Optional)',
              placeholder: '15.2',
              unit: '%',
            })}
          </div>
        </section>

        <section className="wtrack-body-stats-dialog__card" aria-label="Torso Measurements">
          <span className="wtrack-body-stats-dialog__eyebrow">Torso Measurements (cm)</span>
          <div className="wtrack-body-stats-dialog__grid">
            {TORSO_FIELDS.map(renderNumericField)}
          </div>
        </section>

        <section className="wtrack-body-stats-dialog__card" aria-label="Arms and Thighs">
          <span className="wtrack-body-stats-dialog__eyebrow">Arms &amp; Thighs (cm)</span>
          <div className="wtrack-body-stats-dialog__grid">
            {LIMB_FIELDS.map(renderNumericField)}
          </div>
        </section>

        <section className="wtrack-body-stats-dialog__card" aria-label="Check-In Details">
          <span className="wtrack-body-stats-dialog__eyebrow">Check-In Details</span>

          <div className="wtrack-body-stats-dialog__date-row">
            <label htmlFor="body-stat-date" className="wtrack-body-stats-dialog__date-title">
              Date
            </label>
            <input
              id="body-stat-date"
              type="date"
              aria-label="Check-in date"
              className="wtrack-body-stats-dialog__date-input"
              value={draft.date}
              onChange={(e) => updateField('date', e.target.value)}
            />
          </div>
          {submitted && validation.errors.date ? (
            <span className="wtrack-body-stats-dialog__error">{validation.errors.date}</span>
          ) : null}

          <div className="wtrack-body-stats-dialog__field">
            <TextField
              id="body-stat-note"
              size="small"
              value={draft.note}
              placeholder="Optional note (e.g. Fasted morning)"
              onChange={(e) => updateField('note', e.target.value)}
              error={Boolean(submitted && validation.errors.note)}
              helperText={submitted ? validation.errors.note : undefined}
              className="wtrack-body-stats-dialog__input"
              slotProps={{
                htmlInput: {
                  'aria-label': 'Optional note',
                },
              }}
            />
          </div>

          {renderNumericField({
            field: 'targetWeightKg',
            label: 'Target Weight (Optional)',
            placeholder: '72.0',
            unit: 'kg',
            fullWidth: true,
          })}
        </section>
      </div>
    </AppDialog>
  );
}
