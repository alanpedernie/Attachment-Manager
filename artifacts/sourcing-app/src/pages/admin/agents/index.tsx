import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState } from "react";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle, XCircle, MessageSquare, Users, UserCheck, ChevronRight, Info } from "lucide-react";
import { toast } from "sonner";

interface Application {
  id: number; userId: string | null; fullName: string; city: string | null;
  status: string; createdAt: string; email: string | null;
}
interface AgentProfile {
  id: number; userId: string | null; agentId: string; referralCode: string; status: string;
  city: string | null; approvedAt: string | null; email: string | null;
  firstName: string | null; lastName: string | null; role: string | null;
  customerCount: number; orderCount: number; earnedCommission: string;
}

const APP_STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  more_info_required: "bg-orange-100 text-orange-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

const AGENT_STATUS_COLOR: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  suspended: "bg-red-100 text-red-800",
  inactive: "bg-gray-100 text-gray-700",
};

export default function AdminAgents() {
  const qc = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [moreInfoOpen, setMoreInfoOpen] = useState(false);
  const [targetApp, setTargetApp] = useState<Application | null>(null);
  const [reason, setReason] = useState("");

  const { data, isLoading } = useQuery<{ applications: Application[]; profiles: AgentProfile[] }>({
    queryKey: ["admin-agents"],
    queryFn: async () => {
      const r = await fetch("/api/admin/agents");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: number) => {
      const r = await fetch(`/api/admin/agents/applications/${id}/approve`, { method: "POST" });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Approve failed");
      return body;
    },
    onSuccess: () => { toast.success("Wakiilka waa la ansixiyay! Agent approved."); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason: r }: { id: number; reason: string }) => {
      const res = await fetch(`/api/admin/agents/applications/${id}/reject`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: r }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Reject failed");
      return body;
    },
    onSuccess: () => { toast.success("Codsiga waa la diiday!"); setRejectOpen(false); setReason(""); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  const moreInfoMutation = useMutation({
    mutationFn: async ({ id, note }: { id: number; note: string }) => {
      const r = await fetch(`/api/admin/agents/applications/${id}/more-info`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Request failed");
      return body;
    },
    onSuccess: () => { toast.success("Codsiga macluumaad waa la diray!"); setMoreInfoOpen(false); setReason(""); qc.invalidateQueries({ queryKey: ["admin-agents"] }); },
    onError: (err) => toast.error((err as Error).message),
  });

  const { applications = [], profiles = [] } = data ?? {};
  const pendingApps = applications.filter(a => a.status === "pending" || a.status === "more_info_required");

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Bil so="Wakiillada" en="Agents" size="2xl" />
        {pendingApps.length > 0 && (
          <Badge className="bg-amber-500 text-white animate-pulse">{pendingApps.length} codsiyad sugayaa — pending</Badge>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <Tabs defaultValue={pendingApps.length > 0 ? "applications" : "agents"}>
          <TabsList>
            <TabsTrigger value="applications" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Codsiyada — Applications
              {pendingApps.length > 0 && <span className="ml-1 bg-destructive text-destructive-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingApps.length}</span>}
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
              <Card><CardContent className="py-12 text-center text-muted-foreground">
                <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p>Wali codsi ma jiro. No applications yet.</p>
              </CardContent></Card>
            )}
            {applications.map(app => (
              <Card key={app.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold">{app.fullName}</p>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${APP_STATUS_COLOR[app.status] ?? "bg-gray-100"}`}>{app.status.replace(/_/g, " ")}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{app.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {app.city ?? "—"} · {new Date(app.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {(app.status === "pending" || app.status === "more_info_required") && (
                      <div className="flex gap-2 flex-wrap">
                        <Button size="sm" onClick={() => approveMutation.mutate(app.id)} disabled={approveMutation.isPending}>
                          <CheckCircle className="h-3 w-3 mr-1" />Ansaxi — Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => { setTargetApp(app); setReason(""); setMoreInfoOpen(true); }}>
                          <Info className="h-3 w-3 mr-1" />Wax badan — More Info
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => { setTargetApp(app); setReason(""); setRejectOpen(true); }}>
                          <XCircle className="h-3 w-3 mr-1" />Diid — Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* ── Agents tab ── */}
          <TabsContent value="agents" className="space-y-3 mt-4">
            {profiles.length === 0 && (
              <Card><CardContent className="py-12 text-center text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p>Wali wakiil la ansixin. No approved agents yet.</p>
              </CardContent></Card>
            )}
            {profiles.map(p => (
              <Link key={p.id} href={`/admin/agents/${p.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-sm text-primary">{p.agentId}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${AGENT_STATUS_COLOR[p.status] ?? "bg-gray-100"}`}>{p.status}</span>
                        {p.role === "senior_agent" && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Senior</span>}
                      </div>
                      <p className="text-sm">{p.firstName ? `${p.firstName} ${p.lastName ?? ""}`.trim() : p.email}</p>
                      {p.firstName && <p className="text-xs text-muted-foreground">{p.email}</p>}
                    </div>
                    <div className="text-right text-xs text-muted-foreground space-y-0.5 shrink-0">
                      <p>{p.customerCount} macaamiil</p>
                      <p>{p.orderCount} dalab</p>
                      <p className="font-medium text-foreground">${parseFloat(p.earnedCommission).toFixed(2)} gunno</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </CardContent>
                </Card>
              </Link>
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
    </div>
  );
}
