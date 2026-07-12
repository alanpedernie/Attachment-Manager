import { Loader2 } from "lucide-react";
import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface RequireAuthProps {
  children: React.ReactNode;
  /** If true, also enforces role === "admin" */
  admin?: boolean;
}

/**
 * Wraps a route that requires authentication.
 * - Shows a centered spinner while auth state is loading.
 * - Redirects unauthenticated users to /login.
 * - If admin=true, redirects non-admins to /orders.
 */
export function RequireAuth({ children, admin = false }: RequireAuthProps) {
  const { user, isLoading } = useAuth();

  // Never redirect while the initial session check is still in flight —
  // doing so would send a freshly-refreshed user back to /login.
  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (admin && user.role !== "admin") {
    return <Redirect to="/orders" />;
  }

  return <>{children}</>;
}
