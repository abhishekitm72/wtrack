import { useState } from 'react';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { Alert, Button, Typography } from '@mui/material';
import { useAuth } from '../../../../context/AuthContext/AuthContext.ts';
import { getAccountDisplayName } from './AccountSection.ts';
import './AccountSection.css';

export function AccountSection() {
  const { user, syncError, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return null;
  }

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
              {getAccountDisplayName(user.name, user.email)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user.email}
            </Typography>
          </div>
        </div>
      </div>

      {syncError ? <Alert severity="error">{syncError}</Alert> : null}

      <div className="wtrack-account__actions">
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<LogoutIcon />}
          disabled={signingOut}
          onClick={() => void handleLogout()}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
}
