import { Loader2 } from "lucide-react";
import { Redirect } from "wouter";
import { useAuth } from "@/hooks/useAuth";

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
 * - Redirects unauthenticated users to /login.
 * - If admin=true, redirects non-admins to /orders.
 * - If agent=true, redirects non-agents to /orders.
 * - If isp=true, redirects non-ISPs to /orders.
 */
export function RequireAuth({ children, admin = false, agent = false, isp = false }: RequireAuthProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Redirect to="/login" />;
  if (admin && user.role !== "admin") return <Redirect to="/orders" />;
  if (agent && !AGENT_ROLES.has(user.role ?? "")) return <Redirect to="/orders" />;
  if (isp && !ISP_ROLES.has(user.role ?? "")) return <Redirect to="/orders" />;

  return <>{children}</>;
}
