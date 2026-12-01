import { ConfirmDialog } from '../../../../components/index.ts';
import { buildRestDayWarningMessage, type RestDayDialogProps } from './RestDayDialog.ts';
import './RestDayDialog.css';

export function RestDayDialog({
  open,
  loggedPlannedSetsCount,
  extraExercisesCount,
  loading = false,
  onConfirm,
  onCancel,
}: RestDayDialogProps) {
  return (
    <div className="wtrack-rest-day-dialog">
      <ConfirmDialog
        open={open}
        title="Mark Today as Rest Day?"
        message="Planned exercises for today's scheduled workout will be cleared."
        warningDetail={buildRestDayWarningMessage(loggedPlannedSetsCount, extraExercisesCount)}
        confirmLabel="Rest Today"
        cancelLabel="Keep Workout"
        tone="danger"
        loading={loading}
        onConfirm={() => void onConfirm()}
        onCancel={onCancel}
      />
    </div>
  );
}
