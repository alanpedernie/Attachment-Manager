import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { motion } from "framer-motion";
import { Bil } from "@/components/bil";
import { AgentBadge } from "@/components/agent-badge";
import { ApplicationProgress } from "@/components/application-progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, CheckCircle, XCircle, MessageSquare, Users, UserCheck,
  ChevronRight, Info, Phone, Globe, FileText, ChevronDown, ChevronUp,
  Star, ShoppingBag, DollarSign, ExternalLink, Home, MapPin, Download,
} from "lucide-react";
import { toast } from "sonner";
import { authedFetch } from "@/lib/authed-fetch";

interface Application {
  id: number;
  userId: string | null;
  fullName: string;
  city: string | null;
  district: string | null;
  mobileNumber: string | null;
  zaadNumber: string | null;
  edarahabNumber: string | null;
  whyAgent: string | null;
  experience: string | null;
  languagesSpoken: string[] | null;
  idDocumentPath: string | null;
  adminNotes: string | null;
  status: string;
  applicationStage: string;
  createdAt: string;
  email: string | null;
  // International fields
  agentLocationType: string | null;
  countryCode: string | null;
  countryName: string | null;
  phoneE164: string | null;
  whatsappE164: string | null;
  serviceAreas: string[] | null;
  preferredPayoutMethod: string | null;
  connectionToSomaliland: string | null;
  payoutCountry: string | null;
  payoutAccountHolder: string | null;
}

interface AgentProfile {
  id: number;
  userId: string | null;
  agentId: string;
  referralCode: string;
  status: string;
  fullName: string | null;
  city: string | null;
  approvedAt: string | null;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: string | null;
  rating: string;
  badge: string;
  customerCount: number;
  orderCount: number;
  earnedCommission: string;
}

const APP_STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  more_info_required: "bg-orange-100 text-orange-800 border-orange-200",
  approved: "bg-green-100 text-green-800 border-green-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
};

const AGENT_STATUS_COLOR: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  suspended: "bg-red-100 text-red-800",
  inactive: "bg-gray-100 text-gray-700",
};

const APPLICATION_STAGES = [
  { value: "submitted",             label: "Submitted — La Gudbiyay" },
  { value: "under_review",          label: "Under Review — La Eegayaa" },
  { value: "identity_verification", label: "Identity Verification — Xaqiijinta Aqoonsiga" },
  { value: "interview",             label: "Interview — Wareysiga (optional)" },
  { value: "approved",              label: "Approved — La Ansixiyay" },
  { value: "active",                label: "Active — Firfircoon" },
];

function AppCard({
  app,
  onApprove,
  onReject,
  onMoreInfo,
  onStageChange,
  approving,
}: {
  app: Application;
  onApprove: () => void;
  onReject: () => void;
  onMoreInfo: () => void;
  onStageChange: (stage: string) => void;
  approving: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  // Track whether we've already auto-advanced this card to under_review
  const [autoAdvanced, setAutoAdvanced] = useState(false);
  const isPending = app.status === "pending" || app.status === "more_info_required";

  function handleExpand() {
    const willExpand = !expanded;
    setExpanded(willExpand);
    // Auto-advance to "Under Review" the first time admin opens a submitted application
    if (willExpand && !autoAdvanced && isPending && app.applicationStage === "submitted") {
      setAutoAdvanced(true);
      onStageChange("under_review");
    }
  }

  return (
    <Card className="hover:shadow-md transition-shadow border-border/60">
      <CardContent className="p-0">
        {/* Header row */}
        <div className="p-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-base">{app.fullName}</p>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${APP_STATUS_COLOR[app.status] ?? "bg-gray-100"}`}>
                {app.status.replace(/_/g, " ")}
              </span>
              {app.agentLocationType === "diaspora" ? (
                <span className="text-[10px] px-2 py-0.5 rounded-full border bg-purple-100 text-purple-800 border-purple-200 flex items-center gap-1">
                  <Globe className="h-2.5 w-2.5" />Diaspora
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded-full border bg-primary/10 text-primary border-primary/20 flex items-center gap-1">
                  <Home className="h-2.5 w-2.5" />Local
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{app.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
              {(app.phoneE164 || app.mobileNumber) && (
                <span className="flex items-center gap-1 font-mono">
                  <Phone className="h-3 w-3" />{app.phoneE164 ?? app.mobileNumber}
                </span>
              )}
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {app.agentLocationType === "diaspora" && app.countryName
                  ? `${app.countryName}${app.city ? `, ${app.city}` : ""}`
                  : `${app.city ?? "—"}${app.district ? `, ${app.district}` : ""}`
                }
              </span>
              <span>· {new Date(app.createdAt).toLocaleDateString()}</span>
            </div>
            {app.whyAgent && (
              <p className="text-xs text-muted-foreground mt-1.5 italic line-clamp-2">
                "{app.whyAgent}"
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 items-end shrink-0">
            {isPending && (
              <div className="flex gap-2 flex-wrap justify-end">
                <Button size="sm" onClick={onApprove} disabled={approving}>
                  {approving ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3 mr-1" />}
                  Ansaxi — Approve
                </Button>
                <Button size="sm" variant="outline" onClick={onMoreInfo}>
                  <Info className="h-3 w-3 mr-1" />More Info
                </Button>
                <Button size="sm" variant="destructive" onClick={onReject}>
                  <XCircle className="h-3 w-3 mr-1" />Diid — Reject
                </Button>
              </div>
            )}
            <button
              type="button"
              onClick={handleExpand}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {expanded ? "Dhimid" : "Faahfaahin — Details"}
            </button>
          </div>
        </div>

        {/* Expanded */}
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t bg-muted/20 px-4 pb-4 pt-3 space-y-4"
          >
            {/* Progress tracker */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Marxaladda Codsiga — Application Stage
              </p>
              <ApplicationProgress stage={app.applicationStage} status={app.status} />
              {isPending && (
                <div className="flex items-center gap-2 mt-3">
                  <Select
                    value={app.applicationStage}
                    onValueChange={onStageChange}
                  >
                    <SelectTrigger className="h-8 text-xs w-auto min-w-[220px]">
                      <SelectValue placeholder="Set stage..." />
                    </SelectTrigger>
                    <SelectContent>
                      {APPLICATION_STAGES.map(s => (
                        <SelectItem key={s.value} value={s.value} className="text-xs">
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">← update applicant's progress view</span>
                </div>
              )}
            </div>

            {/* Fields grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {app.zaadNumber && (
                <div>
                  <p className="text-xs text-muted-foreground font-medium">ZAAD Number</p>
                  <p className="font-mono">{app.zaadNumber}</p>
                </div>
              )}
              {app.edarahabNumber && (
                <div>
                  <p className="text-xs text-muted-foreground font-medium">E-Dahab Number</p>
                  <p className="font-mono">{app.edarahabNumber}</p>
                </div>
              )}
              {app.languagesSpoken && app.languagesSpoken.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <Globe className="h-3 w-3" /> Languages
                  </p>
                  <p>{app.languagesSpoken.join(", ")}</p>
                </div>
              )}
              {app.idDocumentPath && (
                <div>
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                    <FileText className="h-3 w-3" /> National ID
                  </p>
                  <button
                    type="button"
                    className="text-primary text-xs flex items-center gap-1 hover:underline"
                    onClick={async () => {
                      try {
                        const r = await authedFetch(`/api/storage/objects${app.idDocumentPath}`);
                        if (!r.ok) { toast.error("Could not load document"); return; }
                        const blob = await r.blob();
                        const url = URL.createObjectURL(blob);
                        window.open(url, "_blank");
                        setTimeout(() => URL.revokeObjectURL(url), 60_000);
                      } catch {
                        toast.error("Failed to open document");
                      }
                    }}
                  >
                    <Download className="h-3 w-3" /> View Document
                  </button>
                </div>
              )}
            </div>
            {app.experience && (
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-1">Khibradda hore — Previous Experience</p>
                <p className="text-sm bg-background rounded-lg p-3 border">{app.experience}</p>
              </div>
            )}
            {app.whyAgent && (
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-1">Maxaad uga rabtaa — Why they want to join</p>
                <p className="text-sm bg-background rounded-lg p-3 border">{app.whyAgent}</p>
              </div>
            )}
            {app.agentLocationType === "diaspora" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-t pt-3">
                {app.serviceAreas && app.serviceAreas.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Service Areas (Somaliland)</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {app.serviceAreas.map(a => (
                        <span key={a} className="text-xs bg-muted px-1.5 py-0.5 rounded">{a}</span>
                      ))}
                    </div>
                  </div>
                )}
                {app.preferredPayoutMethod && (
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Payout Method</p>
                    <p>{app.preferredPayoutMethod}</p>
                  </div>
                )}
                {app.payoutCountry && (
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Payout Country</p>
                    <p>{app.payoutCountry}</p>
                  </div>
                )}
                {app.payoutAccountHolder && (
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Account Holder</p>
                    <p>{app.payoutAccountHolder}</p>
                  </div>
                )}
                {app.connectionToSomaliland && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground font-medium mb-1">Connection to Somaliland</p>
                    <p className="text-sm bg-background rounded-lg p-3 border">{app.connectionToSomaliland}</p>
                  </div>
                )}
              </div>
            )}
            {app.adminNotes && (
              <div>
                <p className="text-xs text-muted-foreground font-medium mb-1">Admin Notes</p>
                <p className="text-sm bg-amber-50 text-amber-800 rounded-lg p-3 border border-amber-200">{app.adminNotes}</p>
              </div>
            )}
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

interface ApprovedAgentInfo {
  agentId: string;
  fullName: string | null;
  email: string | null;
  mobileNumber: string | null;
  phoneE164: string | null;
  city: string | null;
  status: string;
  alreadyApproved?: boolean;
}

export default function AdminAgents() {
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [moreInfoOpen, setMoreInfoOpen] = useState(false);
  const [targetApp, setTargetApp] = useState<Application | null>(null);
  const [reason, setReason] = useState("");
  const [approvedAgent, setApprovedAgent] = useState<ApprovedAgentInfo | null>(null);

  const { data, isLoading } = useQuery<{ applications: Application[]; profiles: AgentProfile[] }>({
    queryKey: ["admin-agents"],
    queryFn: async () => {
      const r = await authedFetch("/api/admin/agents");
      if (!r.ok) throw new Error("Failed to load");
      return r.json() as Promise<{ applications: Application[]; profiles: AgentProfile[] }>;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: number) => {
      const r = await authedFetch(`/api/admin/agents/applications/${id}/approve`, { method: "POST" });
      const body = await r.json() as { error?: string; profile?: ApprovedAgentInfo; alreadyApproved?: boolean };
      if (!r.ok) throw new Error(body.error ?? "Approve failed");
      return body;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["admin-agents"] });
      if (data.profile) {
        setApprovedAgent({ ...data.profile, alreadyApproved: data.alreadyApproved });
      } else {
        toast.success("Wakiilka waa la ansixiyay! Agent approved.");
      }
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason: r }: { id: number; reason: string }) => {
      const res = await authedFetch(`/api/admin/agents/applications/${id}/reject`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: r }),
      });
      const body = await res.json() as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Reject failed");
      return body;
    },
    onSuccess: () => { toast.success("Codsiga waa la diiday!"); setRejectOpen(false); setReason(""); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  const moreInfoMutation = useMutation({
    mutationFn: async ({ id, note }: { id: number; note: string }) => {
      const r = await authedFetch(`/api/admin/agents/applications/${id}/more-info`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note }),
      });
      const body = await r.json() as { error?: string };
      if (!r.ok) throw new Error(body.error ?? "Request failed");
      return body;
    },
    onSuccess: () => { toast.success("Codsiga macluumaad waa la diray!"); setMoreInfoOpen(false); setReason(""); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  const stageMutation = useMutation({
    mutationFn: async ({ id, stage }: { id: number; stage: string }) => {
      const r = await authedFetch(`/api/admin/agents/applications/${id}/stage`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stage }),
      });
      const body = await r.json() as { error?: string };
      if (!r.ok) throw new Error(body.error ?? "Stage update failed");
      return body;
    },
    onSuccess: () => { toast.success("Stage updated."); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  const { applications = [], profiles = [] } = data ?? {};
  const pendingApps = applications.filter(a => a.status === "pending" || a.status === "more_info_required");

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Bil so="Codsiyada Wakiillada" en="Agent Applications" size="2xl" />
        {pendingApps.length > 0 && (
          <Badge className="bg-amber-500 text-white animate-pulse">
            {pendingApps.length} codsiyad sugayaa — pending
          </Badge>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Tabs defaultValue={pendingApps.length > 0 ? "applications" : "agents"}>
          <TabsList>
            <TabsTrigger value="applications" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Codsiyada — Applications
              {pendingApps.length > 0 && (
                <span className="ml-1 bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {pendingApps.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="agents" className="gap-2">
              <UserCheck className="h-4 w-4" />
              Wakiillada — Agents
              <span className="ml-1 text-muted-foreground text-xs">({profiles.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* ── Applications tab ── */}
          <TabsContent value="applications" className="space-y-3 mt-4">
            {applications.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p>Wali codsi ma jiro. No applications yet.</p>
                </CardContent>
              </Card>
            )}
            {applications.map(app => (
              <AppCard
                key={app.id}
                app={app}
                approving={approveMutation.isPending}
                onApprove={() => approveMutation.mutate(app.id)}
                onReject={() => { setTargetApp(app); setReason(""); setRejectOpen(true); }}
                onMoreInfo={() => { setTargetApp(app); setReason(""); setMoreInfoOpen(true); }}
                onStageChange={(stage) => stageMutation.mutate({ id: app.id, stage })}
              />
            ))}
          </TabsContent>

          {/* ── Agents tab ── */}
          <TabsContent value="agents" className="space-y-3 mt-4">
            {profiles.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p>Wali wakiil la ansixin. No approved agents yet.</p>
                </CardContent>
              </Card>
            )}
            {profiles.map(p => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Link href={`/admin/agents/${p.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer border-border/60">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                        {(p.fullName ?? p.firstName ?? p.email ?? "?")[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-sm text-primary">{p.agentId}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${AGENT_STATUS_COLOR[p.status] ?? "bg-gray-100"}`}>
                            {p.status}
                          </span>
                          {p.role === "senior_agent" && (
                            <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Senior</span>
                          )}
                          <AgentBadge badge={p.badge ?? "new_agent"} size="sm" />
                        </div>
                        <p className="text-sm font-medium">{p.fullName ?? (p.firstName ? `${p.firstName} ${p.lastName ?? ""}`.trim() : p.email)}</p>
                        {p.fullName && p.email && <p className="text-xs text-muted-foreground">{p.email}</p>}
                        {p.city && <p className="text-xs text-muted-foreground">{p.city}</p>}
                      </div>

                      <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground shrink-0">
                        <div className="text-center">
                          <Users className="h-3 w-3 mx-auto mb-0.5" />
                          <p className="font-bold text-foreground">{p.customerCount}</p>
                          <p>macaamiil</p>
                        </div>
                        <div className="text-center">
                          <ShoppingBag className="h-3 w-3 mx-auto mb-0.5" />
                          <p className="font-bold text-foreground">{p.orderCount}</p>
                          <p>dalab</p>
                        </div>
                        <div className="text-center">
                          <DollarSign className="h-3 w-3 mx-auto mb-0.5" />
                          <p className="font-bold text-foreground">${parseFloat(p.earnedCommission).toFixed(2)}</p>
                          <p>gunno</p>
                        </div>
                        {parseFloat(p.rating) > 0 && (
                          <div className="text-center">
                            <Star className="h-3 w-3 mx-auto mb-0.5" />
                            <p className="font-bold text-foreground">{parseFloat(p.rating).toFixed(1)}</p>
                            <p>qiime</p>
                          </div>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </TabsContent>
        </Tabs>
      )}

      {/* Reject dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle><Bil so="Diid codsiga" en="Reject Application" size="lg" /></DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">Applicant: <strong>{targetApp?.fullName}</strong></p>
            <div className="space-y-1.5">
              <Label><Bil so="Sababta diidmada" en="Reason for rejection" size="sm" /></Label>
              <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Sababta diidmada — Reason..." rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Ka noqo</Button>
            <Button variant="destructive" disabled={rejectMutation.isPending} onClick={() => targetApp && rejectMutation.mutate({ id: targetApp.id, reason })}>
              {rejectMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Diid — Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* More info dialog */}
      <Dialog open={moreInfoOpen} onOpenChange={setMoreInfoOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle><Bil so="Macluumaad dheeraad ah" en="Request More Information" size="lg" /></DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">Applicant: <strong>{targetApp?.fullName}</strong></p>
            <div className="space-y-1.5">
              <Label><Bil so="Macluumaadka loo baahan yahay" en="What information is needed?" size="sm" /></Label>
              <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Macluumaadka la rabo…" rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoreInfoOpen(false)}>Ka noqo</Button>
            <Button disabled={moreInfoMutation.isPending} onClick={() => targetApp && moreInfoMutation.mutate({ id: targetApp.id, note: reason })}>
              {moreInfoMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Dir — Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Approval confirmation dialog ── */}
      <Dialog open={!!approvedAgent} onOpenChange={(open) => { if (!open) setApprovedAgent(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-5 w-5" />
              {approvedAgent?.alreadyApproved
                ? "Agent Already Approved"
                : "Agent approved and activated successfully"}
            </DialogTitle>
          </DialogHeader>

          {approvedAgent && (
            <div className="space-y-4 py-2">
              {/* Agent summary card */}
              <div className="rounded-xl border bg-green-50 border-green-200 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-green-200 flex items-center justify-center text-green-800 font-bold text-sm">
                    {(approvedAgent.fullName ?? approvedAgent.email ?? "?")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-base">{approvedAgent.fullName ?? "—"}</p>
                    <p className="text-xs font-mono text-muted-foreground">{approvedAgent.agentId}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Email</p>
                    <p className="break-all">{approvedAgent.email ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Phone</p>
                    <p className="font-mono">{approvedAgent.phoneE164 ?? approvedAgent.mobileNumber ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Role</p>
                    <p className="text-green-700 font-medium">Somaliland Agent</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">Status</p>
                    <span className="inline-flex items-center gap-1 text-green-700 font-medium">
                      <span className="h-2 w-2 rounded-full bg-green-500 inline-block" />
                      Active
                    </span>
                  </div>
                  {approvedAgent.city && (
                    <div>
                      <p className="text-xs text-muted-foreground font-medium">City</p>
                      <p>{approvedAgent.city}</p>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                This agent can now log in to the Agent Dashboard and will appear in the agent assignment dropdown on orders.
              </p>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setApprovedAgent(null)} className="sm:flex-1">
              Close
            </Button>
            <Button
              className="sm:flex-1"
              onClick={() => { setApprovedAgent(null); setLocation("/admin/orders"); }}
            >
              <ShoppingBag className="h-4 w-4 mr-2" />
              Assign Agent to Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
