import { createContext, useContext } from 'react';

export interface AuthUser {
  userId: string;
  email: string;
  name: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  dateOfBirth: string;
  gender: string;
}

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  syncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  syncNow: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
