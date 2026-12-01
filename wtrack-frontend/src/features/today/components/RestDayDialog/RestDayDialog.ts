export interface RestDayDialogProps {
  open: boolean;
  loggedPlannedSetsCount: number;
  extraExercisesCount: number;
  loading?: boolean;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
}

export function buildRestDayWarningMessage(
  loggedPlannedSetsCount: number,
  extraExercisesCount: number,
): string {
  const parts: string[] = [];
  if (loggedPlannedSetsCount > 0) {
    parts.push(
      `${loggedPlannedSetsCount} logged ${
        loggedPlannedSetsCount === 1 ? 'set' : 'sets'
      } on planned exercises will be cleared.`,
    );
  }
  if (extraExercisesCount > 0) {
    parts.push(
      `Your ${extraExercisesCount} extra ${
        extraExercisesCount === 1 ? 'exercise' : 'exercises'
      } will be kept.`,
    );
  }
  parts.push('Future scheduled split days will shift forward by one day.');
  return parts.join(' ');
}
