import { authedFetch } from "@/lib/authed-fetch";
import { openProtectedFile } from "@/lib/open-protected-file";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CreditCard, Plus, CheckCircle, Clock, XCircle } from "lucide-react";
import { toast } from "sonner";

interface PayoutMethod { id: number; method: string; accountName: string | null; accountNumber: string; isPrimary: boolean; }
interface Payout { id: number; amount: string; currency: string; status: string; requestedAt: string; approvedAt: string | null; paidAt: string | null; note: string | null; proofPath: string | null; payoutMethodId: number | null; }

const STATUS_COLOR: Record<string, string> = {
  requested: "bg-yellow-100 text-yellow-800",
  approved: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  paid: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-700",
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  paid: <CheckCircle className="h-4 w-4 text-green-600" />,
  rejected: <XCircle className="h-4 w-4 text-red-600" />,
};

export default function AgentPayouts() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string>("");
  const [note, setNote] = useState("");

  const { data, isLoading } = useQuery<{ payouts: Payout[]; methods: PayoutMethod[] }>({
    queryKey: ["agent-payouts"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/payouts");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const r = await authedFetch("/api/agent/payouts/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutMethodId: selectedMethod ? parseInt(selectedMethod) : undefined, note: note || undefined }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Request failed");
      return body;
    },
    onSuccess: () => {
      toast.success("Codsigaaga waa la helay! Payout request submitted.");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["agent-payouts"] });
      qc.invalidateQueries({ queryKey: ["agent-earnings"] });
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const { payouts = [], methods = [] } = data ?? {};

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Bil so="Lacag-bixinta" en="Payouts" size="2xl" />
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" /><Bil so="Codso lacag-bixin" en="Request Payout" size="sm" className="flex-row gap-1" /></Button>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : payouts.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <CreditCard className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Wali lacag-bixin la codsanin</p>
          <p className="text-sm">No payout requests yet.</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {payouts.map(p => (
            <Card key={p.id}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="flex-shrink-0">{STATUS_ICON[p.status] ?? <Clock className="h-4 w-4 text-muted-foreground" />}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-lg">${parseFloat(p.amount).toFixed(2)}</span>
                    <span className="text-sm text-muted-foreground">{p.currency}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${STATUS_COLOR[p.status] ?? "bg-gray-100"}`}>{p.status}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Codsigii: {new Date(p.requestedAt).toLocaleDateString()}</p>
                  {p.paidAt && <p className="text-xs text-green-600">La bixiyay: {new Date(p.paidAt).toLocaleDateString()}</p>}
                  {p.note && <p className="text-xs text-muted-foreground italic mt-0.5">"{p.note}"</p>}
                </div>
                {p.proofPath && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                    onClick={async () => {
                      const ok = await openProtectedFile(`/api/storage/objects/${p.proofPath}`);
                      if (!ok) toast.error("Could not open proof — please try again.");
                    }}
                  >
                    Caddaynta — Proof
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Request dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle><Bil so="Codso Lacag-bixin" en="Request Payout" size="lg" /></DialogTitle>
            <DialogDescription>Codsigaagu waxaa la soo gudbinayaa maamulka si loo ansixiyo. Your payout request will be reviewed by the admin.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {methods.length > 0 && (
              <div className="space-y-1.5">
                <Label><Bil so="Habka lacag-bixinta" en="Payout Method" size="sm" /></Label>
                <Select value={selectedMethod} onValueChange={setSelectedMethod}>
                  <SelectTrigger><SelectValue placeholder="Dooro habka — Choose method" /></SelectTrigger>
                  <SelectContent>
                    {methods.map(m => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.method.toUpperCase()} — {m.accountNumber} {m.isPrimary ? "(Primary)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label><Bil so="Faallo (ikhtiyaari)" en="Note (optional)" size="sm" /></Label>
              <Textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Macluumaad dheeraad ah…" rows={2} />
            </div>
            {methods.length === 0 && (
              <Alert><AlertDescription className="text-xs">Habka lacag-bixinta wali lama dejiyin. Xiriir maamulka. No payout method configured yet — contact admin.</AlertDescription></Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Ka noqo</Button>
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
              {mutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Waa la gudbinayaa…</> : "Dir codsiga — Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
