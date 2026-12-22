'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { api } from '@/lib/api';
import type { Profile } from '@/lib/types';

type Auth = {
  ready: boolean;
  userId: string | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<Auth>({ ready: false, userId: null, profile: null, refreshProfile: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const backend = api();
    const apply = async (id: string | null) => {
      setUserId(id);
      setProfile(id ? await backend.getProfile(id) : null);
      setReady(true);
    };
    backend.getUserId().then(apply);
    return backend.onAuthChange(apply);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (userId) setProfile(await api().getProfile(userId));
  }, [userId]);

  return <AuthContext.Provider value={{ ready, userId, profile, refreshProfile }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
