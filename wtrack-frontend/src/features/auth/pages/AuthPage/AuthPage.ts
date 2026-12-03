export type AuthMode = 'login' | 'register';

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
