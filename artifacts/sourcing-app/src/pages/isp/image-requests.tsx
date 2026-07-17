import { useState, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Loader2, ImageIcon, Send, Lock, CheckCircle2, XCircle, X, Globe,
} from "lucide-react";
import { authedFetch } from "@/lib/authed-fetch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

type IRStatus = "new" | "reviewing" | "assigned" | "price_being_checked" | "waiting_for_customer" | "approved" | "closed";

interface IRFile { id: number; objectPath: string; uploadedBy: string; }
interface IRMessage { id: number; senderRole: string; content: string; isInternal: boolean; createdAt: string; }
interface ImageRequest {
  id: number; ref: string; customerName: string; phoneNumber: string; city: string;
  quantity?: number; description?: string; status: IRStatus;
  foundProduct?: boolean; finalPrice?: string; availability?: string; leadTime?: string;
  internalNotes?: string; files: IRFile[]; messages?: IRMessage[]; createdAt: string;
}

const STATUS_LABELS: Record<IRStatus, string> = {
  new: "New", reviewing: "Reviewing", assigned: "Assigned",
  price_being_checked: "Price Being Checked", waiting_for_customer: "Waiting for Customer",
  approved: "Approved", closed: "Closed",
};

function StatusBadge({ status }: { status: IRStatus }) {
  return <Badge variant="outline" className="text-xs">{STATUS_LABELS[status] ?? status}</Badge>;
}

// ─── Detail panel ─────────────────────────────────────────────────────────────

function DetailPanel({ request, onClose }: { request: ImageRequest; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: detail } = useQuery<ImageRequest>({
    queryKey: ["isp-ir-detail", request.id],
    queryFn: () => authedFetch(`/api/isp/image-requests/${request.id}`).then(r => r.json()),
  });

  const d = detail ?? request;

  const [foundProduct, setFoundProduct] = useState<string>(
    d.foundProduct === true ? "true" : d.foundProduct === false ? "false" : ""
  );
  const [finalPrice, setFinalPrice] = useState(d.finalPrice ?? "");
  const [availability, setAvailability] = useState(d.availability ?? "");
  const [leadTime, setLeadTime] = useState(d.leadTime ?? "");
  const [ispNotes, setIspNotes] = useState(d.internalNotes ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (detail) {
      setFoundProduct(detail.foundProduct === true ? "true" : detail.foundProduct === false ? "false" : "");
      setFinalPrice(detail.finalPrice ?? "");
      setAvailability(detail.availability ?? "");
      setLeadTime(detail.leadTime ?? "");
      setIspNotes(detail.internalNotes ?? "");
    }
  }, [detail]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [d.messages]);

  async function saveSourcing() {
    setIsSaving(true);
    try {
      await authedFetch(`/api/isp/image-requests/${request.id}/sourcing`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foundProduct: foundProduct === "true" ? true : foundProduct === "false" ? false : undefined,
          finalPrice: finalPrice || undefined,
          availability: availability || undefined,
          leadTime: leadTime || undefined,
          internalNotes: ispNotes || undefined,
        }),
      });
      toast.success("Sourcing details saved");
      qc.invalidateQueries({ queryKey: ["isp-ir-detail", request.id] });
      qc.invalidateQueries({ queryKey: ["isp-image-requests"] });
    } catch { toast.error("Failed to save"); }
    finally { setIsSaving(false); }
  }

  async function sendMessage() {
    if (!message.trim()) return;
    setIsSendingMsg(true);
    try {
      await authedFetch(`/api/isp/image-requests/${request.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message.trim(), isInternal }),
      });
      setMessage("");
      qc.invalidateQueries({ queryKey: ["isp-ir-detail", request.id] });
    } catch { toast.error("Failed to send"); }
    finally { setIsSendingMsg(false); }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between p-5 border-b">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-mono font-bold text-sm text-violet-700">{d.ref}</span>
            <StatusBadge status={d.status} />
          </div>
          <p className="font-semibold text-sm">{d.customerName}</p>
          <p className="text-xs text-muted-foreground">{d.phoneNumber} · {d.city}</p>
          {d.quantity && <p className="text-xs text-muted-foreground">Qty: {d.quantity}</p>}
        </div>
        <Button variant="ghost" size="icon" className="-mt-1 shrink-0" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-5">

        {/* Customer images */}
        {d.files?.filter(f => f.uploadedBy === "customer").length > 0 && (
          <div>
            <Label className="text-xs font-semibold text-muted-foreground mb-2 block">Customer Images</Label>
            <div className="grid grid-cols-3 gap-2">
              {d.files.filter(f => f.uploadedBy === "customer").map(f => (
                <a key={f.id} href={`${import.meta.env.BASE_URL}api/storage/objects/${f.objectPath.replace(/^\/objects\//, "")}`} target="_blank" rel="noreferrer">
                  <div className="aspect-square rounded-lg overflow-hidden border bg-muted">
                    <img
                      src={`${import.meta.env.BASE_URL}api/storage/objects/${f.objectPath.replace(/^\/objects\//, "")}`}
                      className="w-full h-full object-cover"
                      alt=""
                    />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {d.description && (
          <div className="bg-muted/40 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-0.5">Description</p>
            <p className="text-sm">{d.description}</p>
          </div>
        )}

        {/* Sourcing form */}
        <Card className="border-violet-200">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm text-violet-700">Sourcing Details</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Found", value: "true" },
                { label: "Not Found", value: "false" },
                { label: "Pending", value: "" },
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFoundProduct(opt.value)}
                  className={`text-xs py-2 rounded-lg border font-semibold transition-colors ${foundProduct === opt.value
                    ? opt.value === "true" ? "bg-emerald-100 border-emerald-400 text-emerald-700"
                      : opt.value === "false" ? "bg-red-100 border-red-400 text-red-700"
                      : "bg-muted border-muted-foreground/30 text-muted-foreground"
                    : "border-border text-muted-foreground hover:bg-muted"}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div>
              <Label className="text-xs mb-1 block">Final Price (shown to customer)</Label>
              <Input value={finalPrice} onChange={e => setFinalPrice(e.target.value)} className="h-8 text-sm" placeholder="e.g. $45 or $40–$50" />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Availability (shown to customer)</Label>
              <Input value={availability} onChange={e => setAvailability(e.target.value)} className="h-8 text-sm" placeholder="e.g. In stock" />
            </div>
            <div>
              <Label className="text-xs mb-1 block">Lead Time (shown to customer)</Label>
              <Input value={leadTime} onChange={e => setLeadTime(e.target.value)} className="h-8 text-sm" placeholder="e.g. 2–3 weeks" />
            </div>
            <div>
              <Label className="text-xs mb-1 block flex items-center gap-1"><Lock className="h-3 w-3 text-amber-500" /> Internal Notes (admin only)</Label>
              <Textarea value={ispNotes} onChange={e => setIspNotes(e.target.value)} className="text-sm resize-none h-16" placeholder="Supplier details, costs…" />
            </div>
            <Button size="sm" className="w-full bg-violet-600 hover:bg-violet-700 text-white" onClick={saveSourcing} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Sourcing Details
            </Button>
          </CardContent>
        </Card>

        {/* Messages */}
        <div>
          <Label className="text-xs font-semibold text-muted-foreground mb-2 block">Messages to Customer</Label>
          <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
            {(d.messages ?? []).filter(m => !m.isInternal).length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">No messages yet.</p>
            )}
            {(d.messages ?? []).filter(m => !m.isInternal).map(msg => (
              <div key={msg.id} className="bg-muted rounded-lg px-3 py-2 text-sm">
                <p className="text-[10px] text-muted-foreground mb-1 capitalize">{msg.senderRole} · {format(new Date(msg.createdAt), "HH:mm")}</p>
                {msg.content}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="flex gap-2">
            <Textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="text-sm resize-none h-16"
              placeholder="Message the customer…"
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            />
            <Button size="icon" className="shrink-0 self-end" disabled={!message.trim() || isSendingMsg} onClick={sendMessage}>
              {isSendingMsg ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function IspImageRequests() {
  const { user } = useAuth();
  const [selected, setSelected] = useState<ImageRequest | null>(null);

  const { data: requests = [], isLoading } = useQuery<ImageRequest[]>({
    queryKey: ["isp-image-requests"],
    queryFn: () => authedFetch("/api/isp/image-requests").then(r => r.json()),
    enabled: !!user,
    refetchInterval: 30_000,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Image Requests</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          {requests.length} assigned · Source products, add pricing and communicate with customers.
        </p>
      </div>

      <div className={`grid ${selected ? "lg:grid-cols-2" : "grid-cols-1"} gap-5 items-start`}>
        <div className="space-y-3">
          {isLoading && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
          {!isLoading && requests.length === 0 && (
            <div className="flex flex-col items-center py-20 text-center">
              <Globe className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground font-medium">No image requests assigned</p>
              <p className="text-xs text-muted-foreground mt-1">Admin will assign requests to you.</p>
            </div>
          )}
          {requests.map(r => (
            <Card
              key={r.id}
              className={`cursor-pointer transition-all hover:shadow-md ${selected?.id === r.id ? "ring-2 ring-violet-400" : ""}`}
              onClick={() => setSelected(r)}
            >
              <CardContent className="p-4 flex items-start gap-3">
                {r.files.length > 0 ? (
                  <div className="h-14 w-14 shrink-0 rounded-lg overflow-hidden border bg-muted">
                    <img
                      src={`${import.meta.env.BASE_URL}api/storage/objects/${r.files[0].objectPath.replace(/^\/objects\//, "")}`}
                      className="w-full h-full object-cover" alt=""
                    />
                  </div>
                ) : (
                  <div className="h-14 w-14 shrink-0 rounded-lg bg-muted flex items-center justify-center">
                    <ImageIcon className="h-5 w-5 text-muted-foreground/40" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="font-mono text-xs font-bold text-violet-700">{r.ref}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="font-semibold text-sm">{r.customerName} · {r.city}</p>
                  {r.quantity && <p className="text-xs text-muted-foreground">Qty: {r.quantity}</p>}
                  {r.description && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{r.description}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">{format(new Date(r.createdAt), "MMM d")}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        {selected && (
          <div className="sticky top-20">
            <Card className="overflow-hidden max-h-[calc(100vh-8rem)] flex flex-col">
              <DetailPanel request={selected} onClose={() => setSelected(null)} />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
