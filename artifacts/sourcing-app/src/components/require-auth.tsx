import { Clock } from "lucide-react";
import { Link, Redirect, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { getPostLoginPath } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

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
 * - If agent=true, shows a holding message for agent_pending users; redirects non-agents.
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

  // Admin guard.
  if (admin && user.role !== "admin") {
    return <Redirect to={getPostLoginPath(user.role)} />;
  }

  // Agent guard — pending applicants see an informative holding message instead
  // of a silent redirect so they know their application is in review.
  if (agent) {
    if (user.role === "agent_pending") {
      return <AgentPendingMessage />;
    }
    if (!AGENT_ROLES.has(user.role ?? "")) {
      return <Redirect to={getPostLoginPath(user.role)} />;
    }
  }

  // ISP guard.
  if (isp && !ISP_ROLES.has(user.role ?? "")) {
    return <Redirect to={getPostLoginPath(user.role)} />;
  }

  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Holding page shown to agent_pending users who navigate to /agent/* routes.
// ---------------------------------------------------------------------------
function AgentPendingMessage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4 py-16">
      <div className="flex items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30 h-20 w-20">
        <Clock className="h-10 w-10 text-amber-600 dark:text-amber-400" />
      </div>
      <div className="space-y-2 max-w-md">
        <h2 className="text-2xl font-bold tracking-tight">
          Codsigaagu Waa La Eegayaa
        </h2>
        <p className="text-sm text-muted-foreground">Application Under Review</p>
        <p className="text-muted-foreground mt-3 leading-relaxed">
          Codsigaagu waa la xaqiijinaayaa. Marka la ansixiyo, waxaad heli doontaa
          email oo xaqiijinaysa oo aad gali karto xarunta wakiilka.
        </p>
        <p className="text-sm text-muted-foreground">
          Your application is being reviewed by our team. You'll receive an email
          once it's approved and you can access the agent portal.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Button asChild variant="outline">
          <Link href="/become-agent">Fiiri Xaaladda Codsiga — View Application Status</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/dashboard">Ku laabo Guriga — Go to Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
