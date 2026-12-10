export type AuthMode = 'login' | 'register';

/**
 * Development only: credentials from .env.development, pre-filled so one click on "Log in" signs
 * in. Always null in production builds (import.meta.env.DEV is false there).
 */
export const DEV_LOGIN_CREDENTIALS: { username: string; password: string } | null =
  import.meta.env.DEV &&
  import.meta.env.VITE_DEV_LOGIN_USERNAME &&
  import.meta.env.VITE_DEV_LOGIN_PASSWORD
    ? {
        username: import.meta.env.VITE_DEV_LOGIN_USERNAME,
        password: import.meta.env.VITE_DEV_LOGIN_PASSWORD,
      }
    : null;

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google Sign-In is not configured on the server yet.',
  google_state_invalid: 'Google Sign-In session expired. Please try again.',
  google_token_failed: 'Could not complete Google Sign-In. Please try again.',
  google_token_missing: 'Google Sign-In did not return an access token.',
  google_userinfo_failed: 'Could not load your Google profile.',
  google_email_missing: 'No verified email was returned by Google.',
  google_not_registered: 'No account found for this Google email. Please register first.',
  google_already_registered: 'An account with this Google email already exists. Please log in.',
  google_server_error: 'Google Sign-In encountered a server error.',
};
