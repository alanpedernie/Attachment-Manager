import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { authedFetch } from "@/lib/authed-fetch";
import { openProtectedFile } from "@/lib/open-protected-file";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, ArrowLeft, Users, ShoppingBag, DollarSign, FileText, Shield, TrendingUp, CheckCircle2, Settings, Star } from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

interface AgentDetailData {
  profile: {
    id: number; userId: string | null; agentId: string; referralCode: string; status: string;
    fullName: string | null; city: string | null; approvedAt: string | null;
    suspendedAt: string | null; suspensionReason: string | null;
    rating: string;
    email: string | null; firstName: string | null; lastName: string | null; role: string | null;
  };
  plan: { id: number; model: string; percentRate: string | null; fixedAmount: string | null; percentBase: string | null; minimumPayout: string; payoutSchedule: string; commissionTrigger: string } | null;
  agreements: Array<{ id: number; title: string; version: string; status: string; createdAt: string; acceptedAt: string | null; acceptedName: string | null }>;
  customers: Array<{ id: string; email: string | null; firstName: string | null; lastName: string | null; linkedAt: string }>;
  commissionRecords: Array<{ id: number; orderId: number | null; status: string; amount: string; model: string; calculationNote: string | null; createdAt: string }>;
  payouts: Array<{ id: number; amount: string; currency: string; status: string; requestedAt: string; paidAt: string | null; approvedBy: string | null; proofPath: string | null; commissionRecordIds: number[] | null }>;
  auditLogs: Array<{ id: number; actorId: string; action: string; targetType: string; note: string | null; createdAt: string; actorEmail: string | null }>;
  payoutMethods: Array<{ id: number; method: string; accountNumber: string; accountName: string | null; isPrimary: boolean }>;
  application?: {
    id: number; fullName: string; mobileNumber: string | null; zaadNumber: string | null;
    edarahabNumber: string | null; whatsappNumber: string | null; city: string | null;
    district: string | null; businessName: string | null; experience: string | null;
    whyAgent: string | null; languagesSpoken: string[] | null; productCategories: string[] | null;
    idDocumentPath: string | null; adminNotes: string | null; status: string; createdAt: string;
  };
}

const COMMISSION_MODELS = ["fixed_per_order", "percent_product", "percent_total", "fixed_per_item", "tiered", "hybrid", "category_based", "volume_bonus"];
const TRIGGERS = ["payment_confirmed", "order_completed", "quotation_accepted", "order_placed"];
const SCHEDULES = ["weekly", "biweekly", "monthly", "on_request"];

export default function AdminAgentDetail() {
  const [, params] = useRoute("/admin/agents/:id");
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const agentId = parseInt(params?.id ?? "", 10);

  // Commission plan dialog state
  const [planOpen, setPlanOpen] = useState(false);
  const [planForm, setPlanForm] = useState({ model: "percent_total", percentRate: "5", fixedAmount: "", percentBase: "product_cost", minimumPayout: "10", payoutSchedule: "monthly", commissionTrigger: "payment_confirmed" });

  // Agreement dialog state
  const [agreeOpen, setAgreeOpen] = useState(false);
  const [agreeForm, setAgreeForm] = useState({ title: "Agent Agreement", contentHtml: "", version: "1.0", territory: "Somaliland" });

  // Edit details dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ fullName: "", city: "", territory: "" });

  // Rating dialog
  const [ratingOpen, setRatingOpen] = useState(false);
  const [ratingValue, setRatingValue] = useState("0");

  // Suspend dialog
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");

  // Link customer dialog
  const [linkOpen, setLinkOpen] = useState(false);
  const [customerIdToLink, setCustomerIdToLink] = useState("");

  const { data, isLoading, error } = useQuery<AgentDetailData>({
    queryKey: ["admin-agent-detail", agentId],
    queryFn: async () => {
      const r = await authedFetch(`/api/admin/agents/${agentId}`);
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
    enabled: !isNaN(agentId),
  });

  function useAction(url: string, method = "POST", successMsg?: string) {
    return useMutation({
      mutationFn: async (body?: Record<string, unknown>) => {
        const r = await authedFetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
        const res = await r.json();
        if (!r.ok) throw new Error(res.error || "Action failed");
        return res;
      },
      onSuccess: () => { if (successMsg) toast.success(successMsg); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
      onError: (err) => toast.error((err as Error).message),
    });
  }

  const editDetailsMut = useMutation({
    mutationFn: async () => {
      const r = await authedFetch(`/api/admin/agents/${agentId}/details`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editForm.fullName || undefined,
          city: editForm.city || null,
          territory: editForm.territory || null,
        }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Faahfaahinta wakiilka waa la cusboonaysiiyay!"); setEditOpen(false); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });
  const suspendMut = useAction(`/api/admin/agents/${agentId}/suspend`, "POST", "Wakiilka waa la joojiyay!");
  const reactivateMut = useAction(`/api/admin/agents/${agentId}/reactivate`, "POST", "Wakiilka waa la soo celiyay!");
  const upgradeMut = useAction(`/api/admin/agents/${agentId}/upgrade`, "POST", "Wakiilka waa kor loo qaaday!");
  const setPlanMut = useMutation({
    mutationFn: async () => {
      const r = await authedFetch(`/api/admin/agents/${agentId}/commission-plan`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...planForm, percentRate: planForm.percentRate || null, fixedAmount: planForm.fixedAmount || null }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Qorshe gunno waa la dejiyay!"); setPlanOpen(false); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); },
    onError: (err) => toast.error((err as Error).message),
  });
  const createAgreeMut = useMutation({
    mutationFn: async () => {
      const r = await authedFetch(`/api/admin/agents/${agentId}/agreement`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(agreeForm),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Heshiis waa la sameeyay!"); setAgreeOpen(false); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); },
    onError: (err) => toast.error((err as Error).message),
  });
  const linkCustomerMut = useMutation({
    mutationFn: async () => {
      const r = await authedFetch(`/api/admin/agents/${agentId}/customers/link`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerId: customerIdToLink }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Macmiilka waa la xidhiidhiyay!"); setLinkOpen(false); setCustomerIdToLink(""); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); },
    onError: (err) => toast.error((err as Error).message),
  });
  const approvePayoutMut = useMutation({
    mutationFn: async (payoutId: number) => {
      const r = await authedFetch(`/api/admin/agents/${agentId}/payouts/${payoutId}/approve`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Lacag-bixinta waa la bixiyay!"); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); },
    onError: (err) => toast.error((err as Error).message),
  });
  const approveCommMut = useMutation({
    mutationFn: async (recordId: number) => {
      const r = await authedFetch(`/api/admin/agents/commission/approve/${recordId}`, { method: "POST" });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Gunno waa la ansixiyay!"); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); },
    onError: (err) => toast.error((err as Error).message),
  });
  const setRatingMut = useMutation({
    mutationFn: async () => {
      const r = await authedFetch(`/api/admin/agents/${agentId}/rating`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: parseFloat(ratingValue) }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed");
      return body;
    },
    onSuccess: () => { toast.success("Qiimeynta waa la cusboonaysiiyay!"); setRatingOpen(false); qc.invalidateQueries({ queryKey: ["admin-agent-detail", agentId] }); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (error || !data) return <div className="p-6 text-destructive">Failed to load agent.</div>;

  const p = data.profile;
  const plan = data.plan;
  const app = data.application;
  const displayName = p.fullName ?? (p.firstName ? `${p.firstName} ${p.lastName ?? ""}`.trim() : p.email);
  const statusColor: Record<string, string> = { active: "bg-green-100 text-green-800", suspended: "bg-red-100 text-red-800", inactive: "bg-gray-100 text-gray-700" };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/agents"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />Dib u noqo — Back</Button></Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono text-2xl font-bold text-primary">{p.agentId}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[p.status] ?? "bg-gray-100"}`}>{p.status}</span>
            {p.role === "senior_agent" && <Badge variant="secondary">Senior Agent</Badge>}
            {parseFloat(p.rating) > 0 && (
              <span className="flex items-center gap-1 text-xs text-amber-600 font-medium">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {parseFloat(p.rating).toFixed(1)}
              </span>
            )}
          </div>
          <p className="text-base font-medium mt-1">{displayName}</p>
          {p.fullName && p.email && <p className="text-sm text-muted-foreground">{p.email}</p>}
          <p className="text-xs text-muted-foreground">{p.city ?? "—"} · Approved: {p.approvedAt ? new Date(p.approvedAt).toLocaleDateString() : "—"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => { setEditForm({ fullName: p.fullName ?? "", city: p.city ?? "", territory: (p as unknown as { territory?: string }).territory ?? "" }); setEditOpen(true); }}>
            <Settings className="h-3 w-3 mr-1" /><Bil so="Wax ka beddel" en="Edit Details" size="sm" className="flex-row gap-1" />
          </Button>
          <Button size="sm" onClick={() => setPlanOpen(true)}><Settings className="h-3 w-3 mr-1" /><Bil so="Qorshe gunno" en="Commission Plan" size="sm" className="flex-row gap-1" /></Button>
          <Button size="sm" variant="outline" onClick={() => setAgreeOpen(true)}><FileText className="h-3 w-3 mr-1" /><Bil so="Samee heshiis" en="Create Agreement" size="sm" className="flex-row gap-1" /></Button>
          <Button size="sm" variant="outline" onClick={() => { setRatingValue(p.rating ?? "0"); setRatingOpen(true); }}>
            <Star className="h-3 w-3 mr-1" />Qiimeyn — Rate
          </Button>
          {p.status === "active" ? (
            <Button size="sm" variant="destructive" onClick={() => setSuspendOpen(true)}><Bil so="Jooji" en="Suspend" size="sm" className="flex-row gap-1" /></Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => reactivateMut.mutate(undefined)}>{reactivateMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Bil so="Soo celi" en="Reactivate" size="sm" className="flex-row gap-1" />}</Button>
          )}
          {p.role === "agent" && (
            <Button size="sm" variant="outline" onClick={() => upgradeMut.mutate(undefined)}>{upgradeMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Bil so="Kor u qaad" en="Upgrade" size="sm" className="flex-row gap-1" />}</Button>
          )}
        </div>
      </div>

      {/* Commission plan banner */}
      {!plan ? (
        <Alert><AlertDescription className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-sm">Qorshe gunno weli lama dejiyin. No commission plan set for this agent.</span>
          <Button size="sm" onClick={() => setPlanOpen(true)}><Bil so="Deji qorshe" en="Set Plan" size="sm" className="flex-row gap-1" /></Button>
        </AlertDescription></Alert>
      ) : (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Commission Plan</p>
              <p className="font-mono font-bold">{plan.model.replace(/_/g, " ").toUpperCase()}</p>
              <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                {plan.percentRate && <span>Rate: {plan.percentRate}%</span>}
                {plan.fixedAmount && <span>Fixed: ${plan.fixedAmount}</span>}
                <span>Trigger: {plan.commissionTrigger.replace(/_/g, " ")}</span>
                <span>Payout: {plan.payoutSchedule}</span>
                <span>Min: ${plan.minimumPayout}</span>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setPlanOpen(true)}><Settings className="h-3 w-3 mr-1" />Beddel — Update</Button>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="customers">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="customers"><Users className="h-3 w-3 mr-1" />Macaamiil ({data.customers.length})</TabsTrigger>
          <TabsTrigger value="commission"><TrendingUp className="h-3 w-3 mr-1" />Gunno ({data.commissionRecords.length})</TabsTrigger>
          <TabsTrigger value="payouts"><DollarSign className="h-3 w-3 mr-1" />Lacag-bixin ({data.payouts.length})</TabsTrigger>
          <TabsTrigger value="agreements"><FileText className="h-3 w-3 mr-1" />Heshiis ({data.agreements.length})</TabsTrigger>
          <TabsTrigger value="audit"><Shield className="h-3 w-3 mr-1" />Diiwan</TabsTrigger>
          {app && <TabsTrigger value="application"><FileText className="h-3 w-3 mr-1" />Codsiga — Application</TabsTrigger>}
        </TabsList>

        {/* Customers */}
        <TabsContent value="customers" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setLinkOpen(true)}><Users className="h-3 w-3 mr-1" />Xadhig macmiil — Link Customer</Button>
          </div>
          {data.customers.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Wali macmiil la xidhiidhiyo. No customers linked.</p> : (
            <div className="divide-y border rounded-lg overflow-hidden">
              {data.customers.map(c => (
                <div key={c.id} className="flex items-center justify-between px-4 py-3 bg-card">
                  <div>
                    <p className="text-sm font-medium">{c.firstName ? `${c.firstName} ${c.lastName ?? ""}`.trim() : c.email}</p>
                    {c.firstName && <p className="text-xs text-muted-foreground">{c.email}</p>}
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(c.linkedAt).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Commission records */}
        <TabsContent value="commission" className="mt-4 space-y-2">
          {data.commissionRecords.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Wali gunno la qaadan. No commission records.</p> : (
            data.commissionRecords.map(rec => (
              <div key={rec.id} className="flex items-start justify-between gap-4 p-3 rounded-lg border bg-card">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {rec.orderId && <Link href={`/admin/orders/${rec.orderId}`}><span className="font-mono text-sm text-primary hover:underline cursor-pointer">Order #{rec.orderId}</span></Link>}
                    <span className="text-[10px] font-mono bg-muted px-2 py-0.5 rounded">{rec.status.replace(/_/g, " ")}</span>
                  </div>
                  {rec.calculationNote && <p className="text-xs text-muted-foreground font-mono mt-0.5">{rec.calculationNote}</p>}
                </div>
                <div className="text-right shrink-0 flex items-center gap-2">
                  <p className="font-bold text-sm">${parseFloat(rec.amount).toFixed(4)}</p>
                  {rec.status === "earned" && (
                    <Button size="sm" variant="outline" className="text-[10px] h-6 px-2" onClick={() => approveCommMut.mutate(rec.id)}>
                      {approveCommMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Ansaxi — Approve"}
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* Payouts */}
        <TabsContent value="payouts" className="mt-4 space-y-2">
          {data.payouts.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Wali lacag-bixin la codsanin.</p> : (
            data.payouts.map(payout => (
              <div key={payout.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border bg-card">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-base">${parseFloat(payout.amount).toFixed(2)}</span>
                    <span className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{payout.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(payout.requestedAt).toLocaleString()}</p>
                  {payout.paidAt && <p className="text-xs text-green-600">Paid: {new Date(payout.paidAt).toLocaleDateString()}</p>}
                  {payout.commissionRecordIds?.length && <p className="text-xs text-muted-foreground">{payout.commissionRecordIds.length} commission records</p>}
                </div>
                {payout.status === "requested" && (
                  <Button size="sm" onClick={() => approvePayoutMut.mutate(payout.id)} disabled={approvePayoutMut.isPending}>
                    {approvePayoutMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <><CheckCircle2 className="h-3 w-3 mr-1" />Ansaxi — Approve</>}
                  </Button>
                )}
              </div>
            ))
          )}
        </TabsContent>

        {/* Agreements */}
        <TabsContent value="agreements" className="mt-4 space-y-2">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setAgreeOpen(true)}><FileText className="h-3 w-3 mr-1" />Samee heshiis — Create Agreement</Button>
          </div>
          {data.agreements.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Wali heshiis lama sameeyin.</p> : (
            data.agreements.map(a => (
              <div key={a.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                <div>
                  <p className="font-medium text-sm">{a.title} <span className="text-xs text-muted-foreground">v{a.version}</span></p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${a.status === "accepted" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>{a.status}</span>
                    {a.acceptedAt && <p className="text-xs text-muted-foreground">Accepted: {new Date(a.acceptedAt).toLocaleDateString()} by {a.acceptedName}</p>}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleDateString()}</p>
              </div>
            ))
          )}
        </TabsContent>

        {/* Audit log */}
        <TabsContent value="audit" className="mt-4">
          {data.auditLogs.length === 0 ? <p className="text-sm text-muted-foreground text-center py-8">Wali ficil la diiwan galin. No audit logs.</p> : (
            <div className="divide-y border rounded-lg overflow-hidden">
              {data.auditLogs.map(log => (
                <div key={log.id} className="flex items-start justify-between px-4 py-3 bg-card">
                  <div>
                    <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded mr-2">{log.action}</span>
                    <span className="text-xs text-muted-foreground">by {log.actorEmail ?? log.actorId.slice(0, 8)}</span>
                    {log.note && <p className="text-xs text-muted-foreground italic mt-0.5">"{log.note}"</p>}
                  </div>
                  <p className="text-xs text-muted-foreground shrink-0">{new Date(log.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Application tab */}
        {app && (
          <TabsContent value="application" className="mt-4">
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div><p className="text-xs text-muted-foreground font-medium">Magaca buuxa — Full Name</p><p className="font-medium">{app.fullName}</p></div>
                  {app.mobileNumber && <div><p className="text-xs text-muted-foreground font-medium">Telefoonka — Phone</p><p className="font-mono">{app.mobileNumber}</p></div>}
                  {app.zaadNumber && <div><p className="text-xs text-muted-foreground font-medium">ZAAD</p><p className="font-mono">{app.zaadNumber}</p></div>}
                  {app.edarahabNumber && <div><p className="text-xs text-muted-foreground font-medium">E-Dahab</p><p className="font-mono">{app.edarahabNumber}</p></div>}
                  {app.whatsappNumber && <div><p className="text-xs text-muted-foreground font-medium">WhatsApp</p><p className="font-mono">{app.whatsappNumber}</p></div>}
                  <div><p className="text-xs text-muted-foreground font-medium">Magaalada — City</p><p>{app.city ?? "—"}{app.district ? `, ${app.district}` : ""}</p></div>
                  {app.businessName && <div><p className="text-xs text-muted-foreground font-medium">Ganacsiga — Business</p><p>{app.businessName}</p></div>}
                  {app.languagesSpoken && app.languagesSpoken.length > 0 && (
                    <div><p className="text-xs text-muted-foreground font-medium">Luqadaha — Languages</p><p>{app.languagesSpoken.join(", ")}</p></div>
                  )}
                  {app.productCategories && app.productCategories.length > 0 && (
                    <div className="sm:col-span-2"><p className="text-xs text-muted-foreground font-medium">Noocyada — Categories</p><p>{app.productCategories.join(", ")}</p></div>
                  )}
                  <div><p className="text-xs text-muted-foreground font-medium">Xaaladda — Status</p><p className="capitalize">{app.status.replace(/_/g, " ")}</p></div>
                  <div><p className="text-xs text-muted-foreground font-medium">Taariikhdii — Applied</p><p>{new Date(app.createdAt).toLocaleDateString()}</p></div>
                </div>
                {app.experience && (
                  <div><p className="text-xs text-muted-foreground font-medium mb-1">Khibradda hore — Experience</p>
                    <p className="text-sm bg-muted/40 rounded-lg p-3">{app.experience}</p></div>
                )}
                {app.whyAgent && (
                  <div><p className="text-xs text-muted-foreground font-medium mb-1">Maxay uga rabaan — Why agent</p>
                    <p className="text-sm bg-muted/40 rounded-lg p-3">{app.whyAgent}</p></div>
                )}
                {app.idDocumentPath && (
                  <div><p className="text-xs text-muted-foreground font-medium mb-1">Kaadhka aqoonsiga — ID Document</p>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                      onClick={async () => {
                        const ok = await openProtectedFile(`/api/storage/objects${app.idDocumentPath}`);
                        if (!ok) toast.error("Could not open document — please try again.");
                      }}
                    >
                      <FileText className="h-4 w-4" /> View Document
                    </button>
                  </div>
                )}
                {app.adminNotes && (
                  <div><p className="text-xs text-muted-foreground font-medium mb-1">Admin Notes</p>
                    <p className="text-sm bg-amber-50 text-amber-800 rounded-lg p-3 border border-amber-200">{app.adminNotes}</p></div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Edit Details dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle><Bil so="Wax ka beddel Faahfaahinta" en="Edit Agent Details" size="lg" /></DialogTitle>
            <DialogDescription>Correct the agent's profile information. Changes are logged in the audit trail.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Full Name — Magaca buuxa</Label>
              <Input value={editForm.fullName} onChange={e => setEditForm(f => ({ ...f, fullName: e.target.value }))} placeholder="Full name" />
            </div>
            <div className="space-y-1.5">
              <Label>City — Magaalada</Label>
              <Input value={editForm.city} onChange={e => setEditForm(f => ({ ...f, city: e.target.value }))} placeholder="e.g. Hargeisa" />
            </div>
            <div className="space-y-1.5">
              <Label>Territory / Service Area</Label>
              <Input value={editForm.territory} onChange={e => setEditForm(f => ({ ...f, territory: e.target.value }))} placeholder="e.g. Hargeisa Central" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Ka noqo</Button>
            <Button disabled={editDetailsMut.isPending} onClick={() => editDetailsMut.mutate()}>
              {editDetailsMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Keydi — Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rating dialog */}
      <Dialog open={ratingOpen} onOpenChange={setRatingOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle><Bil so="Deji Qiimeynta" en="Set Agent Rating" size="lg" /></DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">Wakiil: <strong>{displayName}</strong></p>
            <div className="space-y-1.5">
              <Label><Bil so="Qiimeynta (0–5)" en="Rating (0–5)" size="sm" /></Label>
              <div className="flex items-center gap-3">
                <input
                  type="range" min="0" max="5" step="0.5"
                  value={ratingValue}
                  onChange={e => setRatingValue(e.target.value)}
                  className="flex-1"
                />
                <div className="flex items-center gap-1 w-16">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-lg">{parseFloat(ratingValue).toFixed(1)}</span>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRatingOpen(false)}>Ka noqo</Button>
            <Button disabled={setRatingMut.isPending} onClick={() => setRatingMut.mutate()}>
              {setRatingMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Keydi — Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Commission plan dialog */}
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle><Bil so="Deji Qorshe Gunno" en="Set Commission Plan" size="lg" /></DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Model</Label>
              <Select value={planForm.model} onValueChange={v => setPlanForm(f => ({ ...f, model: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COMMISSION_MODELS.map(m => <SelectItem key={m} value={m}>{m.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Percent Rate (%)</Label>
                <Input value={planForm.percentRate} onChange={e => setPlanForm(f => ({ ...f, percentRate: e.target.value }))} placeholder="e.g. 5" />
              </div>
              <div className="space-y-1.5">
                <Label>Fixed Amount ($)</Label>
                <Input value={planForm.fixedAmount} onChange={e => setPlanForm(f => ({ ...f, fixedAmount: e.target.value }))} placeholder="e.g. 2.50" />
              </div>
              <div className="space-y-1.5">
                <Label>Percent Base</Label>
                <Select value={planForm.percentBase} onValueChange={v => setPlanForm(f => ({ ...f, percentBase: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="product_cost">Product Cost</SelectItem>
                    <SelectItem value="total_order_value">Total Order Value</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Commission Trigger</Label>
                <Select value={planForm.commissionTrigger} onValueChange={v => setPlanForm(f => ({ ...f, commissionTrigger: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TRIGGERS.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Minimum Payout ($)</Label>
                <Input value={planForm.minimumPayout} onChange={e => setPlanForm(f => ({ ...f, minimumPayout: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Payout Schedule</Label>
                <Select value={planForm.payoutSchedule} onValueChange={v => setPlanForm(f => ({ ...f, payoutSchedule: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SCHEDULES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanOpen(false)}>Ka noqo</Button>
            <Button onClick={() => setPlanMut.mutate()} disabled={setPlanMut.isPending}>
              {setPlanMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Keydi — Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create agreement dialog */}
      <Dialog open={agreeOpen} onOpenChange={setAgreeOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle><Bil so="Samee Heshiis" en="Create Agreement" size="lg" /></DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input value={agreeForm.title} onChange={e => setAgreeForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Version</Label>
                <Input value={agreeForm.version} onChange={e => setAgreeForm(f => ({ ...f, version: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Territory</Label>
              <Input value={agreeForm.territory} onChange={e => setAgreeForm(f => ({ ...f, territory: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Content (HTML)</Label>
              <Textarea value={agreeForm.contentHtml} onChange={e => setAgreeForm(f => ({ ...f, contentHtml: e.target.value }))} placeholder="<p>Heshiiska qodobada...</p>" rows={6} className="font-mono text-xs" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAgreeOpen(false)}>Ka noqo</Button>
            <Button onClick={() => createAgreeMut.mutate()} disabled={createAgreeMut.isPending || !agreeForm.contentHtml.trim()}>
              {createAgreeMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Samee — Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend dialog */}
      <Dialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle><Bil so="Jooji Wakiilka" en="Suspend Agent" size="lg" /></DialogTitle><DialogDescription>Wakiilkaas wuu joogi doonaa inuu adeegga isticmaalo. The agent will be blocked from the service.</DialogDescription></DialogHeader>
          <div className="space-y-2 py-2">
            <Label><Bil so="Sababta joogsiga" en="Reason for suspension" size="sm" /></Label>
            <Textarea value={suspendReason} onChange={e => setSuspendReason(e.target.value)} placeholder="Sababta…" rows={3} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendOpen(false)}>Ka noqo</Button>
            <Button variant="destructive" disabled={suspendMut.isPending} onClick={() => { suspendMut.mutate({ reason: suspendReason }); setSuspendOpen(false); }}>
              Jooji — Suspend
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Link customer dialog */}
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle><Bil so="Xadhig Macmiil" en="Link Customer" size="lg" /></DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Label><Bil so="User ID macmiilka" en="Customer User ID (Supabase UUID)" size="sm" /></Label>
            <Input value={customerIdToLink} onChange={e => setCustomerIdToLink(e.target.value)} placeholder="xxxxxxxx-xxxx-..." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkOpen(false)}>Ka noqo</Button>
            <Button disabled={linkCustomerMut.isPending || !customerIdToLink.trim()} onClick={() => linkCustomerMut.mutate()}>
              {linkCustomerMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Xadhig — Link"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
