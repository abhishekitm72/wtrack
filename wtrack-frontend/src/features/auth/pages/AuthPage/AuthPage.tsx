import { useEffect, useState, type FormEvent } from 'react';
import GoogleIcon from '@mui/icons-material/Google';
import { Alert, Button, Divider, Tab, Tabs, Typography } from '@mui/material';
import { AppButton, AppCard, AppTextField } from '../../../../components/index.ts';
import { useAuth } from '../../../../context/AuthContext/AuthContext.ts';
import './AuthPage.css';

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google Sign-In is not configured on the server yet.',
  google_state_invalid: 'Google Sign-In session expired. Please try again.',
  google_token_failed: 'Could not complete Google Sign-In. Please try again.',
  google_token_missing: 'Google Sign-In did not return an access token.',
  google_userinfo_failed: 'Could not load your Google profile.',
  google_email_missing: 'No verified email was returned by Google.',
  google_server_error: 'Google Sign-In encountered a server error.',
};

export function AuthPage() {
  const { googleEnabled, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('authError');
    if (authError) {
      setError(AUTH_ERROR_MESSAGES[authError] ?? 'Authentication failed. Please try again.');
      params.delete('authError');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="wtrack-auth-page" aria-label="Sign in to wtrack">
      <div className="wtrack-auth-page__container">
        <div className="wtrack-auth-page__brand">
          <img
            src="/icons/favicons/icon-192.png"
            alt=""
            className="wtrack-auth-page__logo"
          />
          <div>
            <Typography variant="h2" component="h1" className="wtrack-auth-page__title">
              wtrack
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Training, split, meals &amp; body stats synced across your devices
            </Typography>
          </div>
        </div>

        <AppCard className="wtrack-auth-page__card">
          <Tabs
            value={mode}
            onChange={(_e, next: 'login' | 'register') => {
              setMode(next);
              setError(null);
            }}
            variant="fullWidth"
            className="wtrack-auth-page__tabs"
          >
            <Tab value="login" label="Sign In" />
            <Tab value="register" label="Create Account" />
          </Tabs>

          {error ? <Alert severity="error">{error}</Alert> : null}

          <form className="wtrack-auth-page__form" onSubmit={(e) => void handleSubmit(e)}>
            {mode === 'register' ? (
              <AppTextField
                id="auth-page-name"
                label="Name"
                value={name}
                onChange={setName}
                placeholder="Your name"
                disabled={submitting}
              />
            ) : null}

            <AppTextField
              id="auth-page-email"
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              required
              disabled={submitting}
            />

            <AppTextField
              id="auth-page-password"
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              required
              disabled={submitting}
            />

            <AppButton
              type="submit"
              label={mode === 'login' ? 'Sign In' : 'Create Account'}
              variant="contained"
              loading={submitting}
              fullWidth
            />
          </form>

          {googleEnabled ? (
            <>
              <Divider>
                <Typography variant="caption" color="text.secondary">
                  OR
                </Typography>
              </Divider>

              <Button
                component="a"
                href="/api/auth/google"
                variant="outlined"
                color="inherit"
                startIcon={<GoogleIcon />}
                disabled={submitting}
                fullWidth
                className="wtrack-auth-page__google-btn"
              >
                Continue with Google
              </Button>
            </>
          ) : null}
        </AppCard>
      </div>
    </main>
  );
}
