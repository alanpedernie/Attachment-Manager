// Auth state is now managed by a single React Context (AuthProvider in App.tsx).
// This file is kept as a re-export so all existing imports continue to work.
export { useAuth, type AuthUser, type AuthState } from '@/contexts/auth-context';
