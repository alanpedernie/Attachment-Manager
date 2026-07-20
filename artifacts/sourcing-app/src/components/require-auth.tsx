import { Loader2 } from "lucide-react";
import { Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { getPostLoginPath } from "@/contexts/auth-context";

interface RequireAuthProps {
  children: React.ReactNode;
  /** Enforce role === "admin" */
  admin?: boolean;
  /** Enforce agent/senior_agent/staff role */
  agent?: boolean;
  /** Enforce international_sourcing_partner role */
  isp?: boolean;
}

const AGENT_ROLES = new Set(["agent", "senior_agent", "staff", "admin"]);
const ISP_ROLES = new Set(["international_sourcing_partner", "admin"]);

/**
 * Wraps a route that requires authentication.
 * - Shows a centered spinner while auth state is loading.
 * - Redirects unauthenticated users to /login?next=<current path>.
 * - If admin=true, redirects non-admins to their role home.
 * - If agent=true, redirects non-agents to their role home.
 * - If isp=true, redirects non-ISPs to their role home.
 */
export function RequireAuth({ children, admin = false, agent = false, isp = false }: RequireAuthProps) {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not logged in — preserve intended destination for post-login redirect.
  if (!user) {
    const next = encodeURIComponent(location);
    return <Redirect to={`/login?next=${next}`} />;
  }

  // Wrong role — redirect to the user's correct home rather than a dead end.
  const rolePath = getPostLoginPath(user.role);
  if (admin && user.role !== "admin") return <Redirect to={rolePath} />;
  if (agent && !AGENT_ROLES.has(user.role ?? "")) return <Redirect to={rolePath} />;
  if (isp && !ISP_ROLES.has(user.role ?? "")) return <Redirect to={rolePath} />;

  return <>{children}</>;
}
