import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { supabase } from '@/lib/supabase';
import { setAuthTokenGetter } from '@workspace/api-client-react';
import type { AuthUser } from '@workspace/api-client-react';

export type { AuthUser };

// Wire Supabase token into every React Query / generated API request — runs once
// at module evaluation time, before any component mounts.
setAuthTokenGetter(async () => {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
});

async function fetchProfile(token: string): Promise<AuthUser | null> {
  try {
    const res = await fetch('/api/auth/user', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { user: AuthUser | null };
    return json.user ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Role-based routing helper — exported so login/register pages can use it.
// ---------------------------------------------------------------------------
export function getPostLoginPath(role?: string | null): string {
  if (role === 'admin') return '/admin';
  if (['agent', 'senior_agent', 'staff'].includes(role ?? '')) return '/agent';
  if (role === 'international_sourcing_partner') return '/isp';
  // Pending applicants land on the become-agent page which shows their status.
  if (role === 'agent_pending') return '/become-agent';
  return '/dashboard';
}

// ---------------------------------------------------------------------------
// Context shape
// ---------------------------------------------------------------------------
export interface AuthState {
  user: AuthUser | null;
  /** True until the initial session check + profile fetch have completed. */
  isLoading: boolean;
  isAuthenticated: boolean;
  /** Signs in and returns the full profile so callers can redirect by role. */
  login: (email: string, password: string) => Promise<AuthUser>;
  /** Creates account + signs in. Returns the profile so callers can redirect. */
  register: (
    email: string,
    password: string,
    extras?: { firstName?: string; phone?: string },
  ) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Start true — protected routes must not redirect until this resolves.
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // Tracks whether onAuthStateChange already resolved the initial session so
    // we don't fire a redundant fetchProfile from getSession().
    let initialResolved = false;

    // React to every auth state change (INITIAL_SESSION, SIGNED_IN,
    // SIGNED_OUT, TOKEN_REFRESHED, USER_UPDATED, etc.).
    // onAuthStateChange fires INITIAL_SESSION synchronously on subscribe,
    // covering the hydration case without a separate getSession() call.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (cancelled) return;
      initialResolved = true;
      if (session?.access_token) {
        const profile = await fetchProfile(session.access_token);
        if (!cancelled) setUser(profile);
      } else {
        if (!cancelled) setUser(null);
      }
      if (!cancelled) setIsLoading(false);
    });

    // Fallback: if onAuthStateChange did not fire synchronously (e.g. network
    // event loop oddity), getSession() ensures we still resolve isLoading.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled || initialResolved) return;
      if (data.session?.access_token) {
        const profile = await fetchProfile(data.session.access_token);
        if (!cancelled) setUser(profile);
      }
      if (!cancelled) setIsLoading(false);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  // -------------------------------------------------------------------------
  // login — returns the user profile so callers can redirect by role
  // -------------------------------------------------------------------------
  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      // Supabase returns "Email not confirmed" for unconfirmed accounts.
      // Give the user an actionable message pointing to password reset,
      // which also serves as an email verification step.
      if (
        error.message.toLowerCase().includes('not confirmed') ||
        error.message.toLowerCase().includes('email confirmation')
      ) {
        throw new Error(
          'Your email address has not been confirmed. Use "Forgot password?" to send a reset link — clicking it will also verify your account.',
        );
      }
      throw new Error(error.message);
    }
    if (!data.session) {
      throw new Error(
        'Sign-in succeeded but no session was created. ' +
          'Your email address may not be confirmed yet — use "Forgot password?" to verify.',
      );
    }
    // Populate the context before returning so RequireAuth sees a valid user.
    const profile = await fetchProfile(data.session.access_token);
    if (!profile) {
      throw new Error(
        'Signed in but could not load your profile. Please try again.',
      );
    }
    setUser(profile);
    setIsLoading(false);
    return profile;
  }, []);

  const register = useCallback(async (
    email: string,
    password: string,
    extras?: { firstName?: string; phone?: string },
  ): Promise<AuthUser> => {
    // Create the user server-side (Admin API, email pre-confirmed, no rate limit).
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, ...extras }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({})) as { error?: string };
      const msg = body.error ?? 'Registration failed. Please try again.';
      // Make duplicate-email errors obvious
      if (res.status === 409) {
        throw new Error('An account with this email already exists. Please sign in instead.');
      }
      throw new Error(msg);
    }

    // User is confirmed — sign in immediately so the caller can redirect.
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) throw new Error(signInError.message);
    if (!data.session) throw new Error('Account created but sign-in failed. Please log in manually.');

    const profile = await fetchProfile(data.session.access_token);
    if (!profile) throw new Error('Account created but profile could not be loaded. Please log in.');
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hook — throws if called outside AuthProvider
// ---------------------------------------------------------------------------
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
