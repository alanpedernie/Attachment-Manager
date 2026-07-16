/**
 * Admin: Business Requests — Dalbo iyo Faa'iido
 *
 * Simple list view of all "Start Your Dream Business" submissions.
 * Allows admin to update status and add internal notes.
 */

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { authedFetch } from "@/lib/authed-fetch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { Loader2, ChevronDown, ChevronUp, Store } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ── types ───────────────────────────────────────────────────────────────────

type BusinessRequest = {
  id: number;
  customerId: string;
  businessType: string;
  budgetUsd: string;
  description: string;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
};

type AdminResponse = {
  requests: BusinessRequest[];
  total: number;
};

// ── label helpers ────────────────────────────────────────────────────────────

const BUSINESS_LABELS: Record<string, string> = {
  grocery_shop:  "Dukaan Raashiin / Grocery Shop",
  restaurant:    "Makhaayadda / Restaurant",
  cafe:          "Kafeedhka / Cafe",
  clothing_shop: "Dukaan Dharka / Clothing Shop",
  beauty_salon:  "Beauty Salon",
  barber:        "Xiriidhka / Barber",
  electronics:   "Elektarooniks / Electronics",
  farm:          "Beer / Farm",
  livestock:     "Xoolaha / Livestock",
  other:         "Kale / Other",
};

const STATUS_COLORS: Record<string, string> = {
  pending:    "bg-yellow-100 text-yellow-800 border-yellow-200",
  reviewing:  "bg-blue-100 text-blue-800 border-blue-200",
  contacted:  "bg-purple-100 text-purple-800 border-purple-200",
  closed:     "bg-gray-100 text-gray-600 border-gray-200",
};

// ── row component ─────────────────────────────────────────────────────────

function RequestRow({ req }: { req: BusinessRequest }) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState(req.status);
  const [notes, setNotes] = useState(req.adminNotes ?? "");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async (data: { status?: string; adminNotes?: string }) => {
      const res = await authedFetch(`/api/admin/business-requests/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Update failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-business-requests"] });
      toast({ title: "Saved", description: "Request updated." });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Could not save changes." });
    },
  });

  return (
    <Card className="overflow-hidden">
      {/* Summary row */}
      <button
        type="button"
        className="w-full text-left"
        onClick={() => setExpanded((e) => !e)}
      >
        <CardContent className="py-4 px-5 flex items-center gap-4">
          <div className="shrink-0 h-9 w-9 rounded-lg bg-[hsl(221,60%,22%)] flex items-center justify-center">
            <Store className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm">
                {BUSINESS_LABELS[req.businessType] ?? req.businessType}
              </span>
              <Badge className={`text-xs border ${STATUS_COLORS[req.status] ?? "bg-muted"}`}>
                {req.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              ${Number(req.budgetUsd).toLocaleString()} USD ·{" "}
              {format(new Date(req.createdAt), "d MMM yyyy")} ·{" "}
              <span className="font-mono text-[10px]">{req.customerId.slice(0, 8)}…</span>
            </p>
          </div>
          <div className="shrink-0 text-muted-foreground">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </CardContent>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t px-5 py-4 space-y-4 bg-muted/20">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Faahfaahin — Description
            </p>
            <p className="text-sm whitespace-pre-wrap">{req.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Xaaladda — Status
              </p>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="reviewing">Reviewing</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Xusuusin Gudaha — Admin Notes
            </p>
            <Textarea
              rows={3}
              placeholder="Internal notes only — not visible to the customer."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="resize-none text-sm"
            />
          </div>

          <Button
            size="sm"
            disabled={updateMutation.isPending}
            onClick={() => updateMutation.mutate({ status, adminNotes: notes })}
          >
            {updateMutation.isPending && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
            Keydi — Save
          </Button>
        </div>
      )}
    </Card>
  );
}

// ── main page ────────────────────────────────────────────────────────────────

export default function AdminBusinessRequests() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<AdminResponse>({
    queryKey: ["admin-business-requests"],
    queryFn: async () => {
      const res = await authedFetch("/api/admin/business-requests");
      if (!res.ok) throw new Error("Failed to load");
      return res.json();
    },
    enabled: user?.role === "admin",
  });

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized</div>;
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Codsiyada Ganacsiga
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Business Requests — Start Your Dream Business submissions
        </p>
      </div>

      {isLoading && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {!isLoading && (!data?.requests || data.requests.length === 0) && (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <Store className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="font-semibold">Ma jiraan codsiyad weli.</p>
            <p className="text-sm mt-1">No business requests yet.</p>
          </CardContent>
        </Card>
      )}

      {data && data.requests.length > 0 && (
        <>
          <p className="text-sm text-muted-foreground mb-4">
            {data.total} {data.total === 1 ? "request" : "requests"} total
          </p>
          <div className="space-y-3">
            {data.requests.map((req) => (
              <RequestRow key={req.id} req={req} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
