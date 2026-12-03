export const ACTIVE_USER_PROFILE_ID = 'active' as const;
export const ACTIVE_BODY_STATS_GOALS_ID = 'active' as const;

export const MAX_PROFILE_NAME_LENGTH = 80;
export const MAX_PROFILE_MOBILE_LENGTH = 24;
export const MAX_PROFILE_EMAIL_LENGTH = 120;
export const MIN_PROFILE_AGE = 10;
export const MAX_PROFILE_AGE = 120;
export const MIN_PROFILE_HEIGHT_CM = 50;
export const MAX_PROFILE_HEIGHT_CM = 260;

export const PROFILE_GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
] as const;
