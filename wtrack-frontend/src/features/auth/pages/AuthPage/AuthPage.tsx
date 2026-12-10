import { useEffect, useState, type FormEvent } from 'react';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import GoogleIcon from '@mui/icons-material/Google';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import WcOutlinedIcon from '@mui/icons-material/WcOutlined';
import {
  Alert,
  Button,
  Checkbox,
  Divider,
  IconButton,
  Typography,
} from '@mui/material';
import { AppButton, AppCard, AppTextField } from '../../../../components/index.ts';
import { PROFILE_GENDER_OPTIONS } from '../../../../constants/profile.constants.ts';
import { useAuth } from '../../../../context/AuthContext/AuthContext.ts';
import { AUTH_ERROR_MESSAGES, DEV_LOGIN_CREDENTIALS, type AuthMode } from './AuthPage.ts';
import './AuthPage.css';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState(DEV_LOGIN_CREDENTIALS?.username ?? '');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [password, setPassword] = useState(DEV_LOGIN_CREDENTIALS?.password ?? '');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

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
    setInfo(null);

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please agree to the Terms & Privacy Policy.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, dateOfBirth, gender });
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfo(null);
    setPassword('');
    setConfirmPassword('');
    if (DEV_LOGIN_CREDENTIALS) {
      setEmail(next === 'login' ? DEV_LOGIN_CREDENTIALS.username : '');
      if (next === 'login') setPassword(DEV_LOGIN_CREDENTIALS.password);
    }
  };

  return (
    <main
      className="wtrack-auth-page"
      aria-label={mode === 'login' ? 'Log in to wtrack' : 'Register for wtrack'}
    >
      <div className="wtrack-auth-page__container">
        <AppCard className="wtrack-auth-page__card">
          <div className="wtrack-auth-page__brand">
            <img
              src="/icons/favicons/icon-192.png"
              alt=""
              className="wtrack-auth-page__logo"
            />
            <Typography variant="h2" component="h1" className="wtrack-auth-page__title">
              wtrack
            </Typography>
          </div>

          {error ? <Alert severity="error">{error}</Alert> : null}
          {info ? <Alert severity="info">{info}</Alert> : null}

          <form className="wtrack-auth-page__form" onSubmit={(e) => void handleSubmit(e)}>
            {mode === 'register' ? (
              <AppTextField
                id="auth-page-name"
                label="Name"
                value={name}
                onChange={setName}
                placeholder="Your name"
                autoComplete="name"
                required
                disabled={submitting}
                startAdornment={<PersonOutlineIcon fontSize="small" />}
              />
            ) : null}

            <AppTextField
              id="auth-page-email"
              label="Email"
              // Development sign-in uses a plain username, which an email field would reject
              type={DEV_LOGIN_CREDENTIALS && mode === 'login' ? 'text' : 'email'}
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={submitting}
              startAdornment={
                mode === 'register' ? (
                  <MailOutlineIcon fontSize="small" />
                ) : (
                  <PersonOutlineIcon fontSize="small" />
                )
              }
            />

            {mode === 'register' ? (
              <>
                <AppTextField
                  id="auth-page-dob"
                  label="Date of Birth"
                  type="date"
                  value={dateOfBirth}
                  onChange={setDateOfBirth}
                  shrinkLabel
                  disabled={submitting}
                  startAdornment={<CalendarTodayOutlinedIcon fontSize="small" />}
                />

                <AppTextField
                  id="auth-page-gender"
                  label="Gender"
                  select
                  options={PROFILE_GENDER_OPTIONS}
                  value={gender}
                  onChange={setGender}
                  disabled={submitting}
                  startAdornment={<WcOutlinedIcon fontSize="small" />}
                />
              </>
            ) : null}

            <AppTextField
              id="auth-page-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={setPassword}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              disabled={submitting}
              startAdornment={<LockOutlinedIcon fontSize="small" />}
              endAdornment={
                <IconButton
                  size="small"
                  edge="end"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={submitting}
                >
                  {showPassword ? (
                    <VisibilityOffOutlinedIcon fontSize="small" />
                  ) : (
                    <VisibilityOutlinedIcon fontSize="small" />
                  )}
                </IconButton>
              }
            />

            {mode === 'register' ? (
              <>
                <AppTextField
                  id="auth-page-confirm-password"
                  label="Confirm Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  autoComplete="new-password"
                  required
                  disabled={submitting}
                  startAdornment={<LockOutlinedIcon fontSize="small" />}
                  endAdornment={
                    <IconButton
                      size="small"
                      edge="end"
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      disabled={submitting}
                    >
                      {showConfirmPassword ? (
                        <VisibilityOffOutlinedIcon fontSize="small" />
                      ) : (
                        <VisibilityOutlinedIcon fontSize="small" />
                      )}
                    </IconButton>
                  }
                />

                <label className="wtrack-auth-page__terms-row">
                  <Checkbox
                    size="small"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    disabled={submitting}
                    className="wtrack-auth-page__checkbox"
                  />
                  <span>
                    I agree to the{' '}
                    <button
                      type="button"
                      className="wtrack-auth-page__link-btn wtrack-auth-page__link-btn--inline"
                      onClick={() =>
                        setInfo(
                          'Terms of Service: wtrack is a personal fitness tracking tool. You own your workout, meal, and body data.',
                        )
                      }
                    >
                      Terms
                    </button>{' '}
                    &amp;{' '}
                    <button
                      type="button"
                      className="wtrack-auth-page__link-btn wtrack-auth-page__link-btn--inline"
                      onClick={() =>
                        setInfo(
                          'Privacy Policy: Your data is stored in your private MongoDB account and local device cache, never shared with third parties.',
                        )
                      }
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>
              </>
            ) : (
              <div className="wtrack-auth-page__forgot-row">
                <button
                  type="button"
                  className="wtrack-auth-page__link-btn"
                  onClick={() => {
                    setError(null);
                    setInfo(
                      'Password reset emails are not enabled yet. If you signed up with Google, use "Log in with Google" below.',
                    );
                  }}
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <AppButton
              type="submit"
              label={mode === 'login' ? 'Log In' : 'Register'}
              variant="contained"
              loading={submitting}
              fullWidth
            />
          </form>

          <Divider>
            <Typography variant="caption" color="text.secondary">
              or
            </Typography>
          </Divider>

          <Button
            component="a"
            href={`/api/auth/google?intent=${mode}`}
            variant="outlined"
            color="inherit"
            startIcon={<GoogleIcon />}
            fullWidth
            className="wtrack-auth-page__google-btn"
          >
            {mode === 'login' ? 'Log in with Google' : 'Sign up with Google'}
          </Button>

          <div className="wtrack-auth-page__footer">
            {mode === 'login' ? (
              <>
                <span>New user?</span>
                <button
                  type="button"
                  className="wtrack-auth-page__link-btn"
                  onClick={() => switchMode('register')}
                >
                  Registration
                </button>
              </>
            ) : (
              <>
                <span>Already have an account?</span>
                <button
                  type="button"
                  className="wtrack-auth-page__link-btn"
                  onClick={() => switchMode('login')}
                >
                  Log In
                </button>
              </>
            )}
          </div>
        </AppCard>
      </div>
    </main>
  );
}
