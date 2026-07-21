import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type UserRole = 'customer' | 'agent' | 'admin' | 'staff' | 'international_sourcing_partner';

interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
}

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  token: string | null;
  isLoading: boolean;
  isAgent: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, firstName: string) => Promise<void>;
  logout: () => Promise<void>;
  lang: 'en' | 'so';
  setLang: (lang: 'en' | 'so') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LANG_KEY = '@dalbo/lang';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lang, setLangState] = useState<'en' | 'so'>('en');

  const token = session?.access_token ?? null;

  // Fetch profile (role) from our API
  const fetchProfile = useCallback(async (accessToken: string) => {
    try {
      const domain = process.env['EXPO_PUBLIC_DOMAIN'] ?? '';
      const res = await fetch(`https://${domain}/api/auth/user`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const data = await res.json() as { user: AuthUser | null };
        if (data.user) {
          setUser(data.user);
        }
      }
    } catch {
      // silently ignore
    }
  }, []);

  useEffect(() => {
    // Load saved lang preference
    AsyncStorage.getItem(LANG_KEY).then((v) => {
      if (v === 'en' || v === 'so') setLangState(v);
    });

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s?.access_token) {
        fetchProfile(s.access_token).finally(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    // Listen for changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.access_token) {
        fetchProfile(s.access_token);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw new Error(error.message);
  }, []);

  const register = useCallback(async (email: string, password: string, firstName: string) => {
    const domain = process.env['EXPO_PUBLIC_DOMAIN'] ?? '';
    const res = await fetch(`https://${domain}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password, firstName }),
    });
    const data = await res.json() as { error?: string };
    if (!res.ok) throw new Error(data.error ?? 'Registration failed');

    // Auto-login after registration
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw new Error(error.message);
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  }, []);

  const setLang = useCallback((l: 'en' | 'so') => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    session,
    token,
    isLoading,
    isAgent: user?.role === 'agent',
    isAdmin: user?.role === 'admin' || user?.role === 'staff',
    login,
    register,
    logout,
    lang,
    setLang,
  }), [user, session, token, isLoading, login, register, logout, lang, setLang]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
