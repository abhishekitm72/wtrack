import { useState } from 'react';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import SyncIcon from '@mui/icons-material/Sync';
import { Alert, Button, Typography } from '@mui/material';
import { AppButton } from '../../../../components/index.ts';
import { useAuth } from '../../../../context/AuthContext/AuthContext.ts';
import type { AccountSectionProps } from './AccountSection.ts';
import './AccountSection.css';

export function AccountSection({ onSynced }: AccountSectionProps) {
  const { user, syncing, lastSyncedAt, syncError, logout, syncNow } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return null;
  }

  const formattedLastSync = (() => {
    if (!lastSyncedAt) return 'Not synced yet';
    const d = new Date(lastSyncedAt);
    if (Number.isNaN(d.getTime())) return 'Not synced yet';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  })();

  const handleSyncNow = async () => {
    await syncNow();
    onSynced?.();
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="wtrack-account">
      <div className="wtrack-account__signed-in-card">
        <div className="wtrack-account__identity">
          <CloudDoneOutlinedIcon color="primary" fontSize="small" />
          <div>
            <Typography variant="body2" fontWeight={700}>
              {user.name || user.email}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user.email}
            </Typography>
          </div>
        </div>

        <Typography variant="caption" color="text.secondary">
          Last cloud sync: <strong>{formattedLastSync}</strong>
        </Typography>
      </div>

      {syncError ? <Alert severity="error">{syncError}</Alert> : null}

      <div className="wtrack-account__actions">
        <AppButton
          label={syncing ? 'Syncing...' : 'Sync Now'}
          variant="contained"
          startIcon={<SyncIcon />}
          loading={syncing}
          onClick={() => void handleSyncNow()}
        />
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<LogoutIcon />}
          disabled={signingOut || syncing}
          onClick={() => void handleLogout()}
        >
          Sign Out
        </Button>
      </div>

      <Typography variant="caption" color="text.secondary">
        Changes save locally first for offline speed and sync automatically to MongoDB when online.
        Signing out clears this device&apos;s local cache.
      </Typography>
    </div>
  );
}
