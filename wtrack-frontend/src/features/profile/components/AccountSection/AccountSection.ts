export function formatAccountSyncTime(lastSyncedAt: string | null): string {
  if (!lastSyncedAt) return 'Syncing...';
  const date = new Date(lastSyncedAt);
  if (Number.isNaN(date.getTime())) return 'Syncing...';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
