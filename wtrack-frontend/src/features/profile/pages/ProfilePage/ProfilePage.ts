import { MAX_SPLIT_CYCLE_DAYS, MIN_SPLIT_CYCLE_DAYS } from '../../../../constants/split.constants.ts';
import type { UserProfile, WTrackDatabase } from '../../../../database/index.ts';

export type ProfileSection =
  | 'user-details'
  | 'goals'
  | 'bmi'
  | 'appearance'
  | 'apple-watch'
  | 'apple-fitness';

export interface ProfilePageProps {
  database?: WTrackDatabase;
  initialSection?: ProfileSection | null;
  onProfileUpdated?: (profile: UserProfile) => void;
  onBack?: () => void;
}

export function validateSplitComposition(workingDays: number, restDays: number): string | null {
  if (!Number.isInteger(workingDays) || workingDays < 1) {
    return 'Select at least 1 working day.';
  }
  if (!Number.isInteger(restDays) || restDays < 0) {
    return 'Rest days cannot be negative.';
  }
  const total = workingDays + restDays;
  if (total < MIN_SPLIT_CYCLE_DAYS || total > MAX_SPLIT_CYCLE_DAYS) {
    return `Total cycle must be between ${MIN_SPLIT_CYCLE_DAYS} and ${MAX_SPLIT_CYCLE_DAYS} days (currently ${total}).`;
  }
  return null;
}

export const PROFILE_SECTION_TITLES: Record<ProfileSection, string> = {
  'user-details': 'User Details',
  goals: 'Goals',
  bmi: 'BMI Calculator',
  appearance: 'Appearance',
  'apple-watch': 'Apple Watch',
  'apple-fitness': 'Apple Fitness & Health',
};

export function getProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function parseOptionalInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) ? parsed : Number.NaN;
}

export function formatSyncTimestamp(iso: string | null): string {
  if (!iso) return 'Never synced';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Never synced';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
