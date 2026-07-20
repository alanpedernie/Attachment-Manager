import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { authedFetch } from "@/lib/authed-fetch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Mail, RefreshCw, ArrowLeft, ShieldAlert, Send, CheckCircle2, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { toast } from "sonner";

interface EmailFailure {
  id: number;
  orderId: number | null;
  recipientEmail: string;
  subject: string;
  errorMessage: string;
  context: string | null;
  createdAt: string;
}

interface EmailFailuresResponse {
  failures: EmailFailure[];
  total: number;
}

const CONTEXT_LABELS: Record<string, string> = {
  order_submitted: "Order submitted",
  quote_ready: "Quote ready",
  order_status_ordered: "Status: Ordered",
  order_status_supplier_preparing: "Status: Supplier preparing",
  order_status_inspection: "Status: Inspection",
  order_status_shipped: "Status: Shipped",
  order_status_in_transit: "Status: In transit",
  order_status_arrived: "Status: Arrived",
  order_status_customs: "Status: Customs",
  order_status_out_for_delivery: "Status: Out for delivery",
  order_status_delivered: "Status: Delivered",
};

export default function AdminEmailFailures() {
  const { user } = useAuth();
  const [resending, setResending] = useState<Set<number>>(new Set());
  const [resent, setResent] = useState<Set<number>>(new Set());

  const handleResend = async (failure: EmailFailure) => {
    setResending((s) => new Set(s).add(failure.id));
    try {
      const res = await authedFetch(`/api/admin/email-failures/${failure.id}/resend`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      toast.success(`Re-sent to ${failure.recipientEmail}`);
      setResent((s) => new Set(s).add(failure.id));
    } catch (e: any) {
      toast.error(e?.message || "Failed to re-send");
    } finally {
      setResending((prev) => { const n = new Set(prev); n.delete(failure.id); return n; });
    }
  };

  const { data, isLoading, refetch, isFetching } = useQuery<EmailFailuresResponse>({
    queryKey: ["admin-email-failures"],
    queryFn: async () => {
      const res = await authedFetch("/api/admin/email-failures?limit=100");
      if (!res.ok) throw new Error("Failed to load email failures");
      return res.json();
    },
    enabled: user?.role === "admin",
  });

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized access</div>;
  }

  const failures = data?.failures ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* ADMIN BANNER */}
      <div className="bg-red-700 text-white px-4 py-3 rounded-xl flex items-center gap-3 shadow-lg">
        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-sm">ADMIN — EMAIL FAILURES LOG</p>
          <p className="text-red-200 text-xs">Emails that failed to send. Orders and applications are unaffected by these failures.</p>
        </div>
        <Link href="/admin">
          <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 gap-1">
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Button>
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            Email Failures
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {isLoading ? "Loading…" : `${failures.length} failure${failures.length !== 1 ? "s" : ""} logged`}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1.5"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <RefreshCw className="h-8 w-8 mx-auto mb-3 animate-spin opacity-40" />
            Loading failures…
          </CardContent>
        </Card>
      ) : failures.length === 0 ? (
        <Card>
          <CardContent className="py-20 text-center">
            <Mail className="h-12 w-12 mx-auto mb-3 text-emerald-500 opacity-60" />
            <p className="font-semibold text-lg">No email failures</p>
            <p className="text-muted-foreground text-sm mt-1">All emails have been sent successfully.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {failures.map((failure) => (
            <Card key={failure.id} className="border-red-200 dark:border-red-800">
              <CardHeader className="pb-3 pt-4 px-5 bg-red-50/50 dark:bg-red-950/10 border-b flex flex-row items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {failure.context && (
                      <Badge variant="outline" className="text-[10px] border-red-300 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/20">
                        {CONTEXT_LABELS[failure.context] ?? failure.context}
                      </Badge>
                    )}
                    {failure.orderId && (
                      <Link href={`/admin/orders/${failure.orderId}`}>
                        <Badge variant="secondary" className="text-[10px] cursor-pointer hover:bg-secondary/80">
                          Order #{String(failure.orderId).padStart(5, "0")}
                        </Badge>
                      </Link>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(failure.createdAt), "MMM d, yyyy 'at' HH:mm")}
                    </span>
                  </div>
                  <CardTitle className="text-sm font-semibold text-foreground truncate">
                    {failure.subject}
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    To: <span className="font-mono">{failure.recipientEmail}</span>
                  </CardDescription>
                </div>
                <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              </CardHeader>
              <CardContent className="px-5 pt-3 pb-4">
                <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wide">Error</p>
                <pre className="text-xs bg-muted/50 rounded-md p-3 border text-destructive font-mono whitespace-pre-wrap break-all leading-relaxed">
                  {failure.errorMessage}
                </pre>
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    variant={resent.has(failure.id) ? "default" : "outline"}
                    className={`gap-1.5 ${resent.has(failure.id) ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}`}
                    disabled={resending.has(failure.id)}
                    onClick={() => handleResend(failure)}
                  >
                    {resending.has(failure.id)
                      ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      : resent.has(failure.id)
                      ? <CheckCircle2 className="h-3.5 w-3.5" />
                      : <Send className="h-3.5 w-3.5" />}
                    {resent.has(failure.id) ? "Resent!" : "Resend"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {failures.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Showing up to 100 most recent failures. Orders and applications linked to these failures were not affected.
        </p>
      )}
    </div>
  );
}
