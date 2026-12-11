import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { addStarterLibraryOnce } from '../../database/index.ts';
import {
  clearLocalDatabase,
  getLastSyncTimestamp,
  prepareLocalDataFor,
  SyncError,
  syncWithCloud,
} from '../../services/sync.service.ts';
import { AuthContext, type AuthUser, type RegisterInput } from './AuthContext.ts';

const MIN_AUTO_SYNC_INTERVAL_MS = 30_000;
const AUTH_USER_CACHE_KEY = 'wtrack-auth-user';

/**
 * Adds the starter library once per account (see starterLibrary.repository.ts). It never stops a
 * sync: if it fails, the next sync tries again.
 */
function addStarterLibrary() {
  return addStarterLibraryOnce().catch(() => null);
}

/** The last signed-in user, so the app can open from local data without a network round trip. */
function readCachedUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(AUTH_USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (typeof parsed.userId !== 'string' || typeof parsed.email !== 'string') return null;
    return {
      userId: parsed.userId,
      email: parsed.email,
      name: typeof parsed.name === 'string' ? parsed.name : '',
    };
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUser | null): void {
  try {
    if (user) {
      window.localStorage.setItem(AUTH_USER_CACHE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(AUTH_USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(readCachedUser);
  // With a cached user the app renders immediately; the session is confirmed in the background
  const [loading, setLoading] = useState(user === null);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(getLastSyncTimestamp);
  const [syncError, setSyncError] = useState<string | null>(null);

  const setUser = useCallback((next: AuthUser | null) => {
    writeCachedUser(next);
    setUserState(next);
  }, []);

  const syncingRef = useRef(false);
  const lastAttemptRef = useRef(0);

  const syncNow = useCallback(async () => {
    if (syncingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    syncingRef.current = true;
    lastAttemptRef.current = Date.now();
    setSyncing(true);
    try {
      let completedAt = await syncWithCloud();
      // This device now has the account's data, so the user's own copies are seen and kept.
      // When the starter library was just added, upload it (and its marker) straight away.
      if (await addStarterLibrary()) completedAt = await syncWithCloud();
      setLastSyncedAt(completedAt);
      // Cleared only on success, so a failure notice stays up while a retry runs
      setSyncError(null);
    } catch (err) {
      if (err instanceof SyncError && err.status === 401) {
        // Session expired: back to sign-in, as on app start. Local data is kept, so signing in
        // again with the same account picks up and uploads everything.
        setSyncError(null);
        setUser(null);
        return;
      }
      if (import.meta.env.DEV && err instanceof SyncError && err.status === 503) {
        // Cloud sync is off in local development: the data on this device is all there is
        await addStarterLibrary();
      }
      setSyncError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [setUser]);

  useEffect(() => {
    let active = true;
    void fetch('/api/auth/me', { credentials: 'include' })
      .then(async (res) => {
        // Server error: keep the cached user rather than signing out
        if (!res.ok) return null;
        return (await res.json()) as {
          user: AuthUser | null;
        };
      })
      .then(async (data) => {
        if (!active || !data) return;
        // A different account than the one whose data is on this device: clear that data first
        if (data.user) await prepareLocalDataFor(data.user.userId);
        if (!active) return;
        // The server answered: a null user means the session expired or was revoked
        setUser(data.user ?? null);
        if (data.user) {
          if (typeof window !== 'undefined' && window.location.search.includes('authSuccess=')) {
            const params = new URLSearchParams(window.location.search);
            params.delete('authSuccess');
            const nextSearch = params.toString();
            window.history.replaceState(
              {},
              '',
              `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`,
            );
          }
          void syncNow();
        }
      })
      .catch(() => {
        // Offline or API unavailable: keep the cached user and continue in local-only mode
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [syncNow, setUser]);

  useEffect(() => {
    if (!user) return;

    const handleReconnectOrForeground = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastAttemptRef.current < MIN_AUTO_SYNC_INTERVAL_MS) return;
      void syncNow();
    };

    window.addEventListener('online', handleReconnectOrForeground);
    document.addEventListener('visibilitychange', handleReconnectOrForeground);
    return () => {
      window.removeEventListener('online', handleReconnectOrForeground);
      document.removeEventListener('visibilitychange', handleReconnectOrForeground);
    };
  }, [user, syncNow]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !json.user) {
        throw new Error(json.error || 'Unable to sign in.');
      }
      await prepareLocalDataFor(json.user.userId);
      setUser(json.user);
      await syncNow();
    },
    [syncNow, setUser],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(input),
      });
      const json = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !json.user) {
        throw new Error(json.error || 'Unable to create account.');
      }
      await prepareLocalDataFor(json.user.userId);
      setUser(json.user);
      await syncNow();
    },
    [syncNow, setUser],
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Clear local session even if offline
    }
    await clearLocalDatabase();
    setUser(null);
    setLastSyncedAt(null);
    setSyncError(null);
  }, [setUser]);

  const value = useMemo(
    () => ({
      user,
      loading,
      syncing,
      lastSyncedAt,
      syncError,
      login,
      register,
      logout,
      syncNow,
    }),
    [user, loading, syncing, lastSyncedAt, syncError, login, register, logout, syncNow],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
