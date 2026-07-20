import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { authedFetch } from "@/lib/authed-fetch";
import { openProtectedFile } from "@/lib/open-protected-file";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, Plus, Package, ChevronDown, ChevronUp, ExternalLink,
  DollarSign, AlertTriangle, CheckCircle, Clock, Ban,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

interface SupplierSettlement {
  id: number;
  supplierName: string;
  orderIds: number[] | null;
  productAmountDue: string;
  currency: string;
  paymentMethod: string | null;
  alibabaOrderNumber: string | null;
  alipayRecipient: string | null;
  tradeAssuranceRef: string | null;
  mastercardTransactionRef: string | null;
  paymentProofPath: string | null;
  paidAmount: string;
  remainingBalance: string | null;
  paymentDate: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
}

const STATUS_META: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  not_due:                  { color: "bg-gray-100 text-gray-700",   icon: <Clock className="h-3 w-3" />,        label: "Not Due" },
  awaiting_customer_payment: { color: "bg-blue-100 text-blue-800",  icon: <Clock className="h-3 w-3" />,        label: "Awaiting Payment" },
  ready_to_pay:             { color: "bg-amber-100 text-amber-800", icon: <DollarSign className="h-3 w-3" />,   label: "Ready to Pay" },
  partially_paid:           { color: "bg-orange-100 text-orange-800", icon: <AlertTriangle className="h-3 w-3" />, label: "Partially Paid" },
  paid:                     { color: "bg-green-100 text-green-800", icon: <CheckCircle className="h-3 w-3" />,  label: "Paid" },
  disputed:                 { color: "bg-red-100 text-red-800",     icon: <AlertTriangle className="h-3 w-3" />, label: "Disputed" },
  refunded:                 { color: "bg-purple-100 text-purple-800", icon: <Ban className="h-3 w-3" />,        label: "Refunded" },
};

const PAYMENT_METHODS = [
  { value: "alibaba", label: "Alibaba Trade Assurance" },
  { value: "alipay", label: "Alipay" },
  { value: "mastercard", label: "Mastercard" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
];

const ALL_STATUSES = Object.entries(STATUS_META).map(([value, meta]) => ({ value, label: meta.label }));

function SettlementCard({ s, onUpdate }: { s: SupplierSettlement; onUpdate: (id: number, data: any) => void }) {
  const [expanded, setExpanded] = useState(false);
  const meta = STATUS_META[s.status] ?? STATUS_META.awaiting_customer_payment;
  const due = parseFloat(s.productAmountDue);
  const paid = parseFloat(s.paidAmount ?? "0");
  const remaining = parseFloat(s.remainingBalance ?? String(due - paid));
  const pctPaid = due > 0 ? Math.min(100, (paid / due) * 100) : 0;

  return (
    <Card className="border-border/60 hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        <div className="p-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold">{s.supplierName}</p>
              <span className={`text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 font-medium ${meta.color}`}>
                {meta.icon}{meta.label}
              </span>
            </div>
            {s.alibabaOrderNumber && (
              <p className="text-xs text-muted-foreground font-mono">Alibaba #{s.alibabaOrderNumber}</p>
            )}
            {s.orderIds && s.orderIds.length > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Orders: {s.orderIds.map(id => `#${String(id).padStart(5, "0")}`).join(", ")}
              </p>
            )}
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Amount Due</span>
                <span className="font-bold">${due.toFixed(2)} {s.currency}</span>
              </div>
              {paid > 0 && (
                <>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pctPaid}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-600">Paid: ${paid.toFixed(2)}</span>
                    <span className="text-muted-foreground">Remaining: ${remaining.toFixed(2)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2 items-end shrink-0">
            <div className="flex gap-1.5">
              {s.status !== "paid" && (
                <Select value={s.status} onValueChange={val => onUpdate(s.id, { status: val })}>
                  <SelectTrigger className="h-7 text-xs w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_STATUSES.map(st => (
                      <SelectItem key={st.value} value={st.value} className="text-xs">{st.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(v => !v)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {expanded ? "Dhimid" : "Faahfaahin"}
            </button>
          </div>
        </div>

        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="border-t bg-muted/20 px-4 pb-4 pt-3 space-y-3"
          >
            <div className="grid grid-cols-2 gap-3 text-sm">
              {s.paymentMethod && <div><p className="text-xs text-muted-foreground">Payment Method</p><p>{s.paymentMethod}</p></div>}
              {s.alipayRecipient && <div><p className="text-xs text-muted-foreground">Alipay Recipient</p><p className="font-mono">{s.alipayRecipient}</p></div>}
              {s.tradeAssuranceRef && <div><p className="text-xs text-muted-foreground">Trade Assurance Ref</p><p className="font-mono">{s.tradeAssuranceRef}</p></div>}
              {s.mastercardTransactionRef && <div><p className="text-xs text-muted-foreground">Mastercard Ref</p><p className="font-mono">{s.mastercardTransactionRef}</p></div>}
              {s.paymentDate && <div><p className="text-xs text-muted-foreground">Payment Date</p><p>{new Date(s.paymentDate).toLocaleDateString()}</p></div>}
            </div>
            {s.paymentProofPath && (
              <div>
                <button
                  type="button"
                  className="text-xs text-primary flex items-center gap-1 hover:underline"
                  onClick={async () => {
                    const ok = await openProtectedFile(`/api/storage/objects${s.paymentProofPath}`);
                    if (!ok) toast.error("Could not open payment proof — please try again.");
                  }}
                >
                  <ExternalLink className="h-3 w-3" />View Payment Proof
                </button>
              </div>
            )}
            {s.notes && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Notes</p>
                <p className="text-sm bg-background rounded p-2 border">{s.notes}</p>
              </div>
            )}
            {/* Quick paid amount update */}
            <div className="flex items-center gap-2 flex-wrap">
              <Label className="text-xs">Mark paid amount:</Label>
              <Input
                type="number"
                step="0.01"
                defaultValue={paid}
                className="h-7 w-24 text-xs"
                id={`paid-${s.id}`}
              />
              <Button size="sm" className="h-7 text-xs" onClick={() => {
                const el = document.getElementById(`paid-${s.id}`) as HTMLInputElement;
                const newPaid = parseFloat(el.value);
                if (isNaN(newPaid)) return;
                onUpdate(s.id, {
                  paidAmount: newPaid,
                  status: newPaid >= due ? "paid" : newPaid > 0 ? "partially_paid" : s.status,
                });
              }}>
                Update
              </Button>
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

export default function SupplierSettlements() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    supplierName: "", productAmountDue: "", currency: "USD",
    paymentMethod: "", alibabaOrderNumber: "", alipayRecipient: "",
    tradeAssuranceRef: "", mastercardTransactionRef: "", paidAmount: "0",
    status: "awaiting_customer_payment", notes: "",
  });

  const { data, isLoading } = useQuery<{ settlements: SupplierSettlement[] }>({
    queryKey: ["admin-supplier-settlements"],
    queryFn: async () => {
      const r = await authedFetch("/api/admin/supplier-settlements");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: typeof form) => {
      const r = await authedFetch("/api/admin/supplier-settlements", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Create failed");
      return j;
    },
    onSuccess: () => {
      toast.success("Settlement created!");
      setCreateOpen(false);
      setForm({ supplierName: "", productAmountDue: "", currency: "USD", paymentMethod: "", alibabaOrderNumber: "", alipayRecipient: "", tradeAssuranceRef: "", mastercardTransactionRef: "", paidAmount: "0", status: "awaiting_customer_payment", notes: "" });
      qc.invalidateQueries({ queryKey: ["admin-supplier-settlements"] });
      qc.invalidateQueries({ queryKey: ["admin-money-center"] });
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const r = await authedFetch(`/api/admin/supplier-settlements/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Update failed");
      return j;
    },
    onSuccess: () => {
      toast.success("Updated!");
      qc.invalidateQueries({ queryKey: ["admin-supplier-settlements"] });
      qc.invalidateQueries({ queryKey: ["admin-money-center"] });
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const settlements = data?.settlements ?? [];
  const outstanding = settlements.filter(s => s.status !== "paid" && s.status !== "refunded");
  const paid = settlements.filter(s => s.status === "paid");

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Bil so="Bixinta Alaabada" en="Supplier Settlements" size="2xl" />
          <p className="text-sm text-muted-foreground">Track payments to product suppliers. Reserved funds are never platform profit.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/money-center">
            <Button variant="outline" size="sm">← Money Center</Button>
          </Link>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" />New Settlement
          </Button>
        </div>
      </div>

      {/* Outstanding stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Settlements", value: settlements.length, unit: "" },
          { label: "Outstanding", value: outstanding.length, unit: "" },
          { label: "Total Due (outstanding)", value: `$${outstanding.reduce((s, r) => s + parseFloat(r.productAmountDue), 0).toFixed(2)}`, unit: "" },
          { label: "Total Paid (all time)", value: `$${paid.reduce((s, r) => s + parseFloat(r.paidAmount ?? "0"), 0).toFixed(2)}`, unit: "" },
        ].map(({ label, value }) => (
          <Card key={label} className="border-border/60">
            <CardContent className="p-3">
              <p className="text-lg font-bold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : settlements.length === 0 ? (
        <Card className="border-border/60">
          <CardContent className="py-12 text-center text-muted-foreground">
            <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p>No supplier settlements yet.</p>
            <Button size="sm" className="mt-3" onClick={() => setCreateOpen(true)}><Plus className="h-3.5 w-3.5 mr-1" />Create First Settlement</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {outstanding.length > 0 && (
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Outstanding</p>
          )}
          {outstanding.map(s => (
            <SettlementCard
              key={s.id} s={s}
              onUpdate={(id, d) => updateMutation.mutate({ id, data: d })}
            />
          ))}
          {paid.length > 0 && (
            <>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mt-4">Paid</p>
              {paid.map(s => (
                <SettlementCard
                  key={s.id} s={s}
                  onUpdate={(id, d) => updateMutation.mutate({ id, data: d })}
                />
              ))}
            </>
          )}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle><Bil so="Settlement cusub" en="New Supplier Settlement" size="lg" /></DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Supplier Name *</Label>
                <Input placeholder="e.g. Guangzhou Supplier Co." value={form.supplierName} onChange={e => setForm(f => ({ ...f, supplierName: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Amount Due (USD) *</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={form.productAmountDue} onChange={e => setForm(f => ({ ...f, productAmountDue: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Paid So Far</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={form.paidAmount} onChange={e => setForm(f => ({ ...f, paidAmount: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Payment Method</Label>
                <Select value={form.paymentMethod} onValueChange={v => setForm(f => ({ ...f, paymentMethod: v }))}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map(m => <SelectItem key={m.value} value={m.value} className="text-xs">{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ALL_STATUSES.map(s => <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Alibaba Order #</Label>
                <Input placeholder="ALI-XXXX" value={form.alibabaOrderNumber} onChange={e => setForm(f => ({ ...f, alibabaOrderNumber: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Alipay Recipient</Label>
                <Input placeholder="Phone or account" value={form.alipayRecipient} onChange={e => setForm(f => ({ ...f, alipayRecipient: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Trade Assurance Ref</Label>
                <Input value={form.tradeAssuranceRef} onChange={e => setForm(f => ({ ...f, tradeAssuranceRef: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Mastercard Ref</Label>
                <Input value={form.mastercardTransactionRef} onChange={e => setForm(f => ({ ...f, mastercardTransactionRef: e.target.value }))} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Notes</Label>
                <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              disabled={createMutation.isPending || !form.supplierName || !form.productAmountDue}
              onClick={() => createMutation.mutate(form)}
            >
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Settlement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
