import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Loader2, ImageIcon, Search, Filter, Send, Lock, Eye, ChevronRight,
  CheckCircle2, XCircle, Clock, X, Users, Globe, Edit2, Check,
} from "lucide-react";
import { authedFetch } from "@/lib/authed-fetch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

type IRStatus = "new" | "reviewing" | "assigned" | "price_being_checked" | "waiting_for_customer" | "approved" | "closed";

interface IRFile {
  id: number;
  objectPath: string;
  uploadedBy: "customer" | "isp";
}

interface IRMessage {
  id: number;
  senderRole: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
}

interface ImageRequest {
  id: number;
  ref: string;
  customerName: string;
  phoneNumber: string;
  city: string;
  quantity?: number;
  description?: string;
  status: IRStatus;
  assignedAgentId?: number;
  assignedIspId?: string;
  internalNotes?: string;
  foundProduct?: boolean;
  finalPrice?: string;
  availability?: string;
  leadTime?: string;
  files: IRFile[];
  messages?: IRMessage[];
  createdAt: string;
}

interface IspUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
}

// ─── Status helpers ───────────────────────────────────────────────────────────

const STATUS_LABELS: Record<IRStatus, { label: string; color: string }> = {
  new:                    { label: "New",                   color: "bg-blue-100 text-blue-700 border-blue-200" },
  reviewing:              { label: "Reviewing",             color: "bg-amber-100 text-amber-700 border-amber-200" },
  assigned:               { label: "Assigned",              color: "bg-violet-100 text-violet-700 border-violet-200" },
  price_being_checked:    { label: "Price Being Checked",   color: "bg-sky-100 text-sky-700 border-sky-200" },
  waiting_for_customer:   { label: "Waiting for Customer",  color: "bg-orange-100 text-orange-700 border-orange-200" },
  approved:               { label: "Approved",              color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  closed:                 { label: "Closed",                color: "bg-muted text-muted-foreground border-muted" },
};

function StatusBadge({ status }: { status: IRStatus }) {
  const s = STATUS_LABELS[status] ?? { label: status, color: "bg-muted text-muted-foreground" };
  return <Badge variant="outline" className={`text-xs font-semibold ${s.color}`}>{s.label}</Badge>;
}

// ─── Image viewer ─────────────────────────────────────────────────────────────

function RequestImage({ objectPath, label }: { objectPath: string; label?: string }) {
  const src = `${import.meta.env.BASE_URL}api/storage/objects/${objectPath.replace(/^\/objects\//, "")}`;
  return (
    <a href={src} target="_blank" rel="noreferrer" className="block">
      <div className="relative aspect-square rounded-lg overflow-hidden border bg-muted hover:opacity-90 transition-opacity">
        <img src={src} alt={label ?? "Product image"} className="w-full h-full object-cover" />
        {label && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] px-1.5 py-0.5">
            {label}
          </div>
        )}
      </div>
    </a>
  );
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

function DetailPanel({
  request,
  ispUsers,
  onClose,
  onRefresh,
}: {
  request: ImageRequest;
  ispUsers: IspUser[];
  onClose: () => void;
  onRefresh: () => void;
}) {
  const qc = useQueryClient();
  const { data: detail, isLoading: detailLoading } = useQuery<ImageRequest>({
    queryKey: ["admin-ir-detail", request.id],
    queryFn: () => authedFetch(`/api/admin/image-requests/${request.id}`).then((r) => r.json()),
  });

  const [status, setStatus] = useState<IRStatus>(request.status);
  const [ispId, setIspId] = useState<string>(request.assignedIspId ?? "none");
  const [notes, setNotes] = useState(request.internalNotes ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [isInternal, setIsInternal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const d = detail ?? request;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [d.messages]);

  async function save() {
    setIsSaving(true);
    try {
      await authedFetch(`/api/admin/image-requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          assignedIspId: ispId === "none" ? null : ispId,
          internalNotes: notes,
        }),
      });
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["admin-image-requests"] });
      qc.invalidateQueries({ queryKey: ["admin-ir-detail", request.id] });
      onRefresh();
    } catch { toast.error("Failed to save"); }
    finally { setIsSaving(false); }
  }

  async function sendMessage() {
    if (!message.trim()) return;
    setIsSendingMsg(true);
    try {
      await authedFetch(`/api/admin/image-requests/${request.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message.trim(), isInternal }),
      });
      setMessage("");
      qc.invalidateQueries({ queryKey: ["admin-ir-detail", request.id] });
    } catch { toast.error("Failed to send"); }
    finally { setIsSendingMsg(false); }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-5 border-b">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-mono text-sm font-bold text-primary">{d.ref}</span>
            <StatusBadge status={d.status} />
          </div>
          <p className="text-sm font-semibold">{d.customerName}</p>
          <p className="text-xs text-muted-foreground">{d.phoneNumber} · {d.city}</p>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0 -mt-1" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">

        {/* Customer images */}
        {d.files && d.files.filter(f => f.uploadedBy === "customer").length > 0 && (
          <div>
            <Label className="text-xs font-semibold text-muted-foreground mb-2 block">Customer Images</Label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {d.files.filter(f => f.uploadedBy === "customer").map(f => (
                <RequestImage key={f.id} objectPath={f.objectPath} />
              ))}
            </div>
          </div>
        )}

        {/* Request details */}
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          {d.quantity && (
            <div className="bg-muted/40 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Quantity</p>
              <p className="font-semibold">{d.quantity}</p>
            </div>
          )}
          {d.description && (
            <div className="bg-muted/40 rounded-lg p-3 sm:col-span-2">
              <p className="text-xs text-muted-foreground mb-0.5">Description</p>
              <p className="text-sm">{d.description}</p>
            </div>
          )}
        </div>

        {/* ISP sourcing result */}
        {(d.foundProduct !== null && d.foundProduct !== undefined || d.finalPrice || d.availability || d.leadTime) && (
          <Card className="border-violet-200">
            <CardHeader className="pb-2 pt-3 px-4">
              <CardTitle className="text-sm text-violet-700">ISP Sourcing Result</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 text-sm space-y-1.5">
              {d.foundProduct !== null && d.foundProduct !== undefined && (
                <div className="flex items-center gap-2">
                  {d.foundProduct
                    ? <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    : <XCircle className="h-4 w-4 text-destructive" />}
                  <span className="font-medium">{d.foundProduct ? "Product Found" : "Product Not Found"}</span>
                </div>
              )}
              {d.finalPrice && <p><span className="text-muted-foreground">Price:</span> <strong>{d.finalPrice}</strong></p>}
              {d.availability && <p><span className="text-muted-foreground">Availability:</span> {d.availability}</p>}
              {d.leadTime && <p><span className="text-muted-foreground">Lead Time:</span> {d.leadTime}</p>}
            </CardContent>
          </Card>
        )}

        {/* ISP-uploaded images */}
        {d.files && d.files.filter(f => f.uploadedBy === "isp").length > 0 && (
          <div>
            <Label className="text-xs font-semibold text-muted-foreground mb-2 block">ISP Product Photos</Label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {d.files.filter(f => f.uploadedBy === "isp").map(f => (
                <RequestImage key={f.id} objectPath={f.objectPath} label="ISP" />
              ))}
            </div>
          </div>
        )}

        {/* Admin controls */}
        <Card className="border-red-100">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm text-red-700">Admin Controls</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            <div>
              <Label className="text-xs mb-1 block">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as IRStatus)}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(STATUS_LABELS) as IRStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>{STATUS_LABELS[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs mb-1 block">Assign ISP</Label>
              <Select value={ispId} onValueChange={setIspId}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="— None —" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {ispUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>
                      {[u.firstName, u.lastName].filter(Boolean).join(" ") || u.email || u.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs mb-1 block">Internal Notes (hidden from customer)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-sm resize-none h-20"
                placeholder="Admin notes…"
              />
            </div>
            <Button size="sm" className="w-full" onClick={save} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </CardContent>
        </Card>

        {/* Messages */}
        {detailLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : (
          <div>
            <Label className="text-xs font-semibold text-muted-foreground mb-2 block">Messages</Label>
            <div className="space-y-2 max-h-64 overflow-y-auto mb-3">
              {(d.messages ?? []).length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">No messages yet.</p>
              )}
              {(d.messages ?? []).map(msg => (
                <div key={msg.id} className={`rounded-lg px-3 py-2 text-sm ${msg.isInternal ? "bg-amber-50 border border-amber-200" : "bg-muted"}`}>
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
                    <span className="font-semibold capitalize">{msg.senderRole}</span>
                    {msg.isInternal && <Lock className="h-2.5 w-2.5 text-amber-600" />}
                    <span>· {format(new Date(msg.createdAt), "HH:mm")}</span>
                  </div>
                  {msg.content}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={() => setIsInternal(false)}
                  className={`px-2 py-1 rounded ${!isInternal ? "bg-primary text-white" : "bg-muted text-muted-foreground"}`}
                >
                  Public
                </button>
                <button
                  onClick={() => setIsInternal(true)}
                  className={`px-2 py-1 rounded flex items-center gap-1 ${isInternal ? "bg-amber-500 text-white" : "bg-muted text-muted-foreground"}`}
                >
                  <Lock className="h-2.5 w-2.5" /> Internal
                </button>
              </div>
              <div className="flex gap-2">
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="text-sm resize-none h-16"
                  placeholder="Send a message…"
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                />
                <Button size="icon" disabled={!message.trim() || isSendingMsg} onClick={sendMessage} className="shrink-0 self-end">
                  {isSendingMsg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AdminImageRequests() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selected, setSelected] = useState<ImageRequest | null>(null);

  const { data: requests = [], isLoading } = useQuery<ImageRequest[]>({
    queryKey: ["admin-image-requests"],
    queryFn: () => authedFetch("/api/admin/image-requests").then((r) => r.json()),
    enabled: user?.role === "admin",
    refetchInterval: 30_000,
  });

  const { data: ispUsers = [] } = useQuery<IspUser[]>({
    queryKey: ["admin-isp-users"],
    queryFn: () => authedFetch("/api/admin/isp-users").then((r) => r.json()),
    enabled: user?.role === "admin",
  });

  const filtered = requests.filter((r) => {
    const matchStatus = filterStatus === "all" || r.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q ||
      r.ref.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.phoneNumber.includes(q) ||
      r.city.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Image Product Requests</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {requests.length} total · {requests.filter(r => r.status === "new").length} new
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ref, name, phone…"
            className="pl-9 h-9"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-9 w-full sm:w-52">
            <Filter className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {(Object.keys(STATUS_LABELS) as IRStatus[]).map((s) => (
              <SelectItem key={s} value={s}>{STATUS_LABELS[s].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* List + Detail layout */}
      <div className={`grid ${selected ? "lg:grid-cols-2" : "grid-cols-1"} gap-5 items-start`}>
        {/* List */}
        <div className="space-y-3">
          {isLoading && (
            <div className="flex justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {!isLoading && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ImageIcon className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground font-medium">No image requests yet</p>
              <p className="text-xs text-muted-foreground mt-1">They'll appear here when customers submit them.</p>
            </div>
          )}
          {filtered.map((r) => (
            <Card
              key={r.id}
              className={`cursor-pointer transition-all hover:shadow-md ${selected?.id === r.id ? "ring-2 ring-primary" : ""}`}
              onClick={() => setSelected(r)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Thumbnail */}
                    {r.files.length > 0 ? (
                      <div className="h-14 w-14 shrink-0 rounded-lg overflow-hidden border bg-muted">
                        <img
                          src={`${import.meta.env.BASE_URL}api/storage/objects/${r.files[0].objectPath.replace(/^\/objects\//, "")}`}
                          className="w-full h-full object-cover"
                          alt=""
                        />
                      </div>
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-muted-foreground/40" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="font-mono text-xs font-bold text-primary">{r.ref}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="font-semibold text-sm truncate">{r.customerName}</p>
                      <p className="text-xs text-muted-foreground">{r.phoneNumber} · {r.city}</p>
                      {r.quantity && <p className="text-xs text-muted-foreground">Qty: {r.quantity}</p>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {format(new Date(r.createdAt), "MMM d")}
                    </span>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <ImageIcon className="h-3 w-3" />
                      {r.files.length}
                    </div>
                    {r.assignedIspId && (
                      <Globe className="h-3.5 w-3.5 text-violet-500" />
                    )}
                  </div>
                </div>
                {r.description && (
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-1">{r.description}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="sticky top-20">
            <Card className="overflow-hidden max-h-[calc(100vh-8rem)] flex flex-col">
              <DetailPanel
                request={selected}
                ispUsers={ispUsers}
                onClose={() => setSelected(null)}
                onRefresh={() => qc.invalidateQueries({ queryKey: ["admin-image-requests"] })}
              />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
