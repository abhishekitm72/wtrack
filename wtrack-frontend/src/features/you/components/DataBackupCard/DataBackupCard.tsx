import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import UploadOutlinedIcon from '@mui/icons-material/UploadOutlined';
import { Typography } from '@mui/material';
import { AppButton, AppCard, ConfirmDialog } from '../../../../components/index.ts';
import {
  db,
  exportWTrackBackup,
  getLocalDataSummary,
  importWTrackBackup,
  parseAndValidateWTrackBackup,
  type WTrackBackupPayload,
  type WTrackDataSummary,
} from '../../../../database/index.ts';
import {
  buildBackupFilename,
  formatSummaryLine,
  type DataBackupCardProps,
} from './DataBackupCard.ts';
import './DataBackupCard.css';

export function DataBackupCard({
  todayDateKey,
  database = db,
  onDataRestored,
}: DataBackupCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [summary, setSummary] = useState<WTrackDataSummary | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    payload: WTrackBackupPayload;
    summary: WTrackDataSummary;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const next = await getLocalDataSummary(database);
      setSummary(next);
    } catch {
      // Keep UI resilient if summary count fails
    }
  }, [database]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleExport = async () => {
    setIsExporting(true);
    setFeedback(null);
    try {
      const backup = await exportWTrackBackup(database);
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = buildBackupFilename(todayDateKey);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setFeedback({
        tone: 'success',
        message: `Exported ${buildBackupFilename(todayDateKey)}.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to export backup.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleTriggerImport = () => {
    setFeedback(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseAndValidateWTrackBackup(text);
      if (!result.ok) {
        setFeedback({ tone: 'error', message: result.error });
        return;
      }
      setPendingImport({ payload: result.payload, summary: result.summary });
    } catch {
      setFeedback({ tone: 'error', message: 'Unable to read the selected file.' });
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    setIsImporting(true);
    try {
      const restored = await importWTrackBackup(pendingImport.payload, database);
      setPendingImport(null);
      setSummary(restored);
      await onDataRestored();
      setFeedback({
        tone: 'success',
        message: `Backup restored (${formatSummaryLine(restored)}).`,
      });
    } catch (err) {
      setPendingImport(null);
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to restore backup.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <AppCard className="wtrack-data-backup">
      <div>
        <span className="wtrack-data-backup__eyebrow">Local Data &amp; Backup</span>
        <Typography variant="h4" component="h2" className="wtrack-data-backup__title">
          Backup &amp; Restore
        </Typography>
        <Typography variant="body2" className="wtrack-data-backup__desc">
          All workouts, splits, meals, and body stats stay offline on this device. Export a JSON
          backup anytime to safeguard or transfer your data.
        </Typography>
      </div>

      {summary ? (
        <div className="wtrack-data-backup__stats" aria-label="Local storage summary">
          {formatSummaryLine(summary)}
        </div>
      ) : null}

      <div className="wtrack-data-backup__actions">
        <AppButton
          label="Export Backup"
          variant="outlined"
          size="small"
          startIcon={<DownloadOutlinedIcon fontSize="small" />}
          loading={isExporting}
          onClick={() => {
            void handleExport();
          }}
        />
        <AppButton
          label="Import Backup"
          variant="outlined"
          color="secondary"
          size="small"
          startIcon={<UploadOutlinedIcon fontSize="small" />}
          loading={isImporting}
          onClick={handleTriggerImport}
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        aria-label="Choose backup JSON file"
        className="wtrack-data-backup__file-input"
        onChange={(event) => {
          void handleFileChange(event);
        }}
      />

      {feedback ? (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`wtrack-data-backup__status wtrack-data-backup__status--${feedback.tone}`}
        >
          {feedback.message}
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Restore backup?"
        message="Importing this backup will replace all current local workouts, splits, meals, and body stats on this device."
        warningDetail={
          pendingImport ? `Backup contains: ${formatSummaryLine(pendingImport.summary)}` : undefined
        }
        confirmLabel="Restore Backup"
        tone="danger"
        loading={isImporting}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          void handleConfirmImport();
        }}
      />
    </AppCard>
  );
}
