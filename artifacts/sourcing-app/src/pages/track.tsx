import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Loader2, Phone, UserCheck, MessageCircle, CheckCircle2,
  XCircle, Clock, AlertCircle, ArrowRight, Package,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TrackMessage {
  id: number;
  senderRole: string;
  content: string;
  createdAt: string;
}

interface TrackData {
  ref: string;
  status: string;
  customerName: string;
  foundProduct: boolean | null;
  finalPrice: string | null;
  availability: string | null;
  leadTime: string | null;
  ispFiles: { id: number; objectPath: string }[];
  messages: TrackMessage[];
  agent: { name: string | null; phone: string | null } | null;
  createdAt: string;
}

// ─── Status display ───────────────────────────────────────────────────────────

const STATUS_MAP: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  // Order statuses
  pending_review:         { label: "Under Review",         color: "bg-amber-100 text-amber-700 border-amber-200",   icon: Clock },
  info_requested:         { label: "Waiting for You",      color: "bg-orange-100 text-orange-700 border-orange-200", icon: MessageCircle },
  quoted:                 { label: "Quotation Ready",      color: "bg-sky-100 text-sky-700 border-sky-200",         icon: Clock },
  accepted:               { label: "Accepted",             color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  payment_submitted:      { label: "Payment Submitted",    color: "bg-violet-100 text-violet-700 border-violet-200", icon: Clock },
  payment_verified:       { label: "Payment Confirmed",    color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  ordered:                { label: "Order Placed",         color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  supplier_preparing:     { label: "Being Sourced",        color: "bg-teal-100 text-teal-700 border-teal-200",       icon: Clock },
  inspection:             { label: "Quality Check",        color: "bg-violet-100 text-violet-700 border-violet-200", icon: Clock },
  shipped:                { label: "Shipped",              color: "bg-sky-100 text-sky-700 border-sky-200",          icon: Clock },
  in_transit:             { label: "In Transit",           color: "bg-sky-100 text-sky-700 border-sky-200",          icon: Clock },
  arrived:                { label: "Arrived in Hargeisa",  color: "bg-indigo-100 text-indigo-700 border-indigo-200", icon: CheckCircle2 },
  customs:                { label: "Customs Clearance",    color: "bg-orange-100 text-orange-700 border-orange-200", icon: Clock },
  out_for_delivery:       { label: "Out for Delivery",     color: "bg-amber-100 text-amber-700 border-amber-200",    icon: ArrowRight },
  delivered:              { label: "Delivered ✓",          color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  refunded:               { label: "Refunded",             color: "bg-slate-100 text-slate-600 border-slate-200",    icon: ArrowRight },
  cancelled:              { label: "Closed",               color: "bg-muted text-muted-foreground",                  icon: XCircle },
  rejected:               { label: "Not Available",        color: "bg-muted text-muted-foreground",                  icon: XCircle },
  // Legacy image request statuses (for migrated records displayed by old refs)
  new:                    { label: "Received",             color: "bg-blue-100 text-blue-700 border-blue-200",     icon: Clock },
  reviewing:              { label: "Under Review",         color: "bg-amber-100 text-amber-700 border-amber-200",  icon: Clock },
  assigned:               { label: "Agent Assigned",       color: "bg-violet-100 text-violet-700 border-violet-200", icon: UserCheck },
  price_being_checked:    { label: "Price Being Checked",  color: "bg-sky-100 text-sky-700 border-sky-200",        icon: Clock },
  waiting_for_customer:   { label: "Waiting for You",      color: "bg-orange-100 text-orange-700 border-orange-200", icon: MessageCircle },
  approved:               { label: "Approved",             color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  closed:                 { label: "Closed",               color: "bg-muted text-muted-foreground",                icon: XCircle },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_MAP[status] ?? { label: status, color: "bg-muted text-muted-foreground", icon: Clock };
  const Icon = s.icon;
  return (
    <Badge variant="outline" className={`text-xs font-semibold gap-1 ${s.color}`}>
      <Icon className="h-3 w-3" />
      {s.label}
    </Badge>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function TrackRequest() {
  const { ref } = useParams<{ ref: string }>();
  const upperRef = (ref ?? "").toUpperCase();
  const { user } = useAuth();

  const { data, isLoading, isError } = useQuery<TrackData>({
    queryKey: ["track-request", upperRef],
    queryFn: async () => {
      const r = await fetch(`${import.meta.env.BASE_URL}api/orders/track/${upperRef}`);
      if (!r.ok) throw new Error("Request not found");
      return r.json();
    },
    enabled: !!upperRef,
    staleTime: 30_000,
  });

  // ── Loading ──────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Not found ─────────────────────────────────────────────────────────────
  if (isError || !data) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <AlertCircle className="h-12 w-12 text-destructive/60 mx-auto mb-4" />
        <h1 className="text-xl font-bold mb-2">Request not found</h1>
        <p className="text-muted-foreground text-sm mb-6">
          We couldn't find a request for <span className="font-mono font-bold">{upperRef}</span>.
          Double-check your reference code.
        </p>
        <Button asChild variant="outline">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    );
  }

  const hasSourcingResult = data.finalPrice || data.availability || data.leadTime || data.foundProduct !== null;

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-16">

      {/* Header */}
      <div>
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
          Image Request
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold font-mono">{data.ref}</h1>
          <StatusBadge status={data.status} />
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          Submitted by {data.customerName} · {format(new Date(data.createdAt), "MMM d, yyyy")}
        </p>
      </div>

      {/* Update notice for guest */}
      {!user && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-4">
            <p className="font-semibold text-sm text-amber-900 mb-1">
              Your request has been updated.
            </p>
            <p className="text-xs text-amber-700 mb-3">
              Create a free Dalbo account to receive updates directly in the app and reply to your sourcing team.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button asChild size="sm" className="gap-1">
                <Link href="/register">
                  Create free account <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ISP product photos — served via a public endpoint (no auth needed here) */}
      {data.ispFiles.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Product Photos from Our Team
          </p>
          <div className="grid grid-cols-3 gap-2">
            {data.ispFiles.map((f) => {
              const src = `${import.meta.env.BASE_URL}api/orders/track/${data.ref}/isp-files/${f.id}`;
              return (
                <a key={f.id} href={src} target="_blank" rel="noreferrer">
                  <div className="aspect-square rounded-lg overflow-hidden border bg-muted hover:opacity-90 transition-opacity">
                    <img src={src} alt="Product" className="w-full h-full object-cover" />
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      )}

      {/* Sourcing result */}
      {hasSourcingResult && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="p-4 space-y-2">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">Sourcing Result</p>
            {data.foundProduct !== null && (
              <div className="flex items-center gap-2 text-sm">
                {data.foundProduct
                  ? <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  : <XCircle className="h-4 w-4 text-destructive shrink-0" />}
                <span className="font-medium">{data.foundProduct ? "Product Found" : "Product Not Found"}</span>
              </div>
            )}
            {data.finalPrice && (
              <div className="flex items-center gap-2 text-sm">
                <Package className="h-4 w-4 text-muted-foreground shrink-0" />
                <span><span className="text-muted-foreground">Price:</span> <strong>{data.finalPrice}</strong></span>
              </div>
            )}
            {data.availability && (
              <p className="text-sm"><span className="text-muted-foreground">Availability:</span> {data.availability}</p>
            )}
            {data.leadTime && (
              <p className="text-sm"><span className="text-muted-foreground">Lead Time:</span> {data.leadTime}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Conversation timeline */}
      {data.messages.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Updates
          </p>
          <div className="space-y-3">
            {data.messages.map((msg) => {
              const isAdmin = msg.senderRole === "admin" || msg.senderRole === "isp";
              return (
                <div key={msg.id} className={`flex ${isAdmin ? "justify-start" : "justify-end"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    isAdmin
                      ? "bg-muted text-foreground rounded-tl-sm"
                      : "bg-primary text-primary-foreground rounded-tr-sm"
                  }`}>
                    <p className="text-[10px] opacity-60 mb-0.5 font-medium capitalize">
                      {isAdmin ? "Dalbo Team" : "You"}
                    </p>
                    {msg.content}
                    <p className="text-[10px] opacity-50 mt-1 text-right">
                      {format(new Date(msg.createdAt), "MMM d, HH:mm")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agent contact */}
      {data.agent && (
        <Card className="border-violet-200 bg-violet-50/40">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-violet-100 flex items-center justify-center shrink-0">
                <UserCheck className="h-5 w-5 text-violet-600" />
              </div>
              <div>
                <p className="text-xs text-violet-600 font-medium">Your Assigned Agent</p>
                <p className="font-semibold text-sm">{data.agent.name || "Dalbo Agent"}</p>
                {data.agent.phone && (
                  <p className="text-xs text-muted-foreground">{data.agent.phone}</p>
                )}
              </div>
            </div>
            {data.agent.phone && (
              <a href={`tel:${data.agent.phone}`}>
                <Button size="sm" variant="outline" className="gap-1.5 border-violet-300 text-violet-700">
                  <Phone className="h-3.5 w-3.5" />
                  Call Agent
                </Button>
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {/* No agent + no account: show general contact note */}
      {!data.agent && !user && (
        <p className="text-xs text-center text-muted-foreground">
          No agent has been assigned yet. Create an account to get notified when one is.
        </p>
      )}

    </div>
  );
}
