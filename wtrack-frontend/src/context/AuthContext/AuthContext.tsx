import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  clearLocalDatabase,
  getLastSyncTimestamp,
  syncWithCloud,
} from '../../services/sync.service.ts';
import { AuthContext, type AuthUser } from './AuthContext.ts';

const MIN_AUTO_SYNC_INTERVAL_MS = 30_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(getLastSyncTimestamp);
  const [syncError, setSyncError] = useState<string | null>(null);

  const syncingRef = useRef(false);
  const lastAttemptRef = useRef(0);

  const syncNow = useCallback(async () => {
    if (syncingRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    syncingRef.current = true;
    lastAttemptRef.current = Date.now();
    setSyncing(true);
    setSyncError(null);
    try {
      const serverTime = await syncWithCloud();
      setLastSyncedAt(serverTime);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetch('/api/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          user: AuthUser | null;
          providers?: { google?: boolean };
        };
      })
      .then((data) => {
        if (!active || !data) return;
        setUser(data.user ?? null);
        setGoogleEnabled(Boolean(data.providers?.google));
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
        // Offline or API unavailable: app continues cleanly in local-only mode
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [syncNow]);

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
      setUser(json.user);
      await syncNow();
    },
    [syncNow],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !json.user) {
        throw new Error(json.error || 'Unable to create account.');
      }
      setUser(json.user);
      await syncNow();
    },
    [syncNow],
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
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      googleEnabled,
      syncing,
      lastSyncedAt,
      syncError,
      login,
      register,
      logout,
      syncNow,
    }),
    [user, loading, googleEnabled, syncing, lastSyncedAt, syncError, login, register, logout, syncNow],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
