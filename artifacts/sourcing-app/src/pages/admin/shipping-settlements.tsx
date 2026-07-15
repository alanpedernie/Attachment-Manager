import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { authedFetch } from "@/lib/authed-fetch";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2, Plus, Truck, ChevronDown, ChevronUp, Calculator,
  CheckCircle, AlertTriangle, ArrowUpRight, ArrowDownRight,
  Package, BarChart3, Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

interface Consolidation {
  id: number;
  consolidationRef: string;
  shippingPartner: string | null;
  warehouse: string | null;
  route: string | null;
  shipmentId: string | null;
  totalWeight: string | null;
  chargeableWeight: string | null;
  ratePerKg: string | null;
  additionalCharges: string | null;
  invoiceTotal: string | null;
  currency: string;
  allocationMethod: string;
  totalShippingCollected: string | null;
  shippingDifference: string | null;
  surplusPolicy: string | null;
  shortfallPolicy: string | null;
  paymentStatus: string;
  settlementStatus: string;
  transactionRef: string | null;
  notes: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
}

const SETTLEMENT_STATUS: Record<string, { color: string; label: string }> = {
  draft:      { color: "bg-gray-100 text-gray-700",   label: "Draft" },
  calculated: { color: "bg-blue-100 text-blue-800",   label: "Calculated" },
  approved:   { color: "bg-green-100 text-green-800", label: "Approved" },
  paid:       { color: "bg-emerald-100 text-emerald-800", label: "Paid" },
};

const ALLOCATION_METHODS = [
  { value: "chargeable_weight", label: "Chargeable Weight (default)" },
  { value: "actual_weight",     label: "Actual Package Weight" },
  { value: "equal_split",       label: "Equal Split" },
  { value: "fixed_amount",      label: "Fixed Amount per Order" },
  { value: "manual",            label: "Manual Allocation" },
];

const SURPLUS_POLICIES = [
  { value: "reserve_buffer",    label: "Keep as shipping reserve buffer" },
  { value: "customer_credit",   label: "Apply as customer credit" },
  { value: "next_shipment",     label: "Apply to next shipment" },
  { value: "shipping_margin",   label: "Recognize as transparent shipping margin" },
  { value: "manual",            label: "Manual decision" },
];

const SHORTFALL_POLICIES = [
  { value: "use_buffer",        label: "Use shipping reserve buffer" },
  { value: "request_customer",  label: "Request additional payment from customers" },
  { value: "platform_covers",   label: "Platform covers shortfall" },
  { value: "agent_covers",      label: "Agent covers agreed amount" },
  { value: "manual",            label: "Manual adjustment" },
];

function ConsolidationCard({ c, onRefresh }: { c: Consolidation; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [addOrdersOpen, setAddOrdersOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [surplusPolicy, setSurplusPolicy] = useState(c.surplusPolicy ?? "");
  const [shortfallPolicy, setShortfallPolicy] = useState(c.shortfallPolicy ?? "");
  const [ordersInput, setOrdersInput] = useState("");

  const diff = parseFloat(c.shippingDifference ?? "0");
  const isSurplus = diff > 0;
  const isShortfall = diff < 0;
  const statusMeta = SETTLEMENT_STATUS[c.settlementStatus] ?? SETTLEMENT_STATUS.draft;

  async function calculate() {
    setCalculating(true);
    try {
      const r = await authedFetch(`/api/admin/shipping-consolidations/${c.id}/calculate`, { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Calculate failed");
      toast.success(`Calculated: difference is $${Math.abs(j.shippingDifference).toFixed(2)} ${j.surplusOrShortfall}`);
      onRefresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setCalculating(false);
    }
  }

  async function approve() {
    if (isSurplus && !surplusPolicy) {
      toast.error("Please select a surplus policy first");
      return;
    }
    if (isShortfall && !shortfallPolicy) {
      toast.error("Please select a shortfall policy first");
      return;
    }
    setApproving(true);
    try {
      const r = await authedFetch(`/api/admin/shipping-consolidations/${c.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surplusPolicy: surplusPolicy || undefined, shortfallPolicy: shortfallPolicy || undefined }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Approve failed");
      toast.success("Settlement approved!");
      setApproveOpen(false);
      onRefresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setApproving(false);
    }
  }

  async function addOrders() {
    const ids = ordersInput.split(",").map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    if (!ids.length) { toast.error("Enter at least one valid order ID"); return; }
    try {
      const r = await authedFetch(`/api/admin/shipping-consolidations/${c.id}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders: ids.map(orderId => ({ orderId })) }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Failed");
      toast.success(`Added ${ids.length} orders`);
      setAddOrdersOpen(false);
      setOrdersInput("");
      onRefresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <Card className="border-border/60 hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        <div className="p-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-bold text-primary">{c.consolidationRef}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${statusMeta.color}`}>{statusMeta.label}</span>
              {c.route && <span className="text-xs text-muted-foreground">{c.route}</span>}
            </div>
            {c.shippingPartner && <p className="text-sm text-muted-foreground">{c.shippingPartner}</p>}
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              {c.invoiceTotal && (
                <span className="flex items-center gap-1">Invoice: <strong>${parseFloat(c.invoiceTotal).toFixed(2)}</strong></span>
              )}
              {c.totalShippingCollected && (
                <span className="flex items-center gap-1">Collected: <strong>${parseFloat(c.totalShippingCollected).toFixed(2)}</strong></span>
              )}
              {c.shippingDifference !== null && (
                <span className={`flex items-center gap-1 font-bold ${isSurplus ? "text-emerald-600" : isShortfall ? "text-destructive" : "text-muted-foreground"}`}>
                  {isSurplus ? <ArrowUpRight className="h-3 w-3" /> : isShortfall ? <ArrowDownRight className="h-3 w-3" /> : null}
                  {isSurplus ? "Surplus" : isShortfall ? "Shortfall" : "Exact"}: ${Math.abs(diff).toFixed(2)}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2 items-end shrink-0">
            <div className="flex gap-1.5 flex-wrap justify-end">
              {c.settlementStatus === "draft" && (
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setAddOrdersOpen(true)}>
                  <Plus className="h-3 w-3 mr-1" />Orders
                </Button>
              )}
              {c.invoiceTotal && c.settlementStatus !== "approved" && c.settlementStatus !== "paid" && (
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={calculate} disabled={calculating}>
                  {calculating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Calculator className="h-3 w-3 mr-1" />}
                  Calculate
                </Button>
              )}
              {c.settlementStatus === "calculated" && (
                <Button size="sm" className="h-7 text-xs" onClick={() => setApproveOpen(true)}>
                  <CheckCircle className="h-3 w-3 mr-1" />Approve
                </Button>
              )}
            </div>
            <button type="button" onClick={() => setExpanded(v => !v)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {c.warehouse && <div><p className="text-xs text-muted-foreground">Warehouse</p><p>{c.warehouse}</p></div>}
              {c.shipmentId && <div><p className="text-xs text-muted-foreground">Shipment / AWB</p><p className="font-mono">{c.shipmentId}</p></div>}
              {c.totalWeight && <div><p className="text-xs text-muted-foreground">Total Weight</p><p>{c.totalWeight} kg</p></div>}
              {c.chargeableWeight && <div><p className="text-xs text-muted-foreground">Chargeable Weight</p><p>{c.chargeableWeight} kg</p></div>}
              {c.ratePerKg && <div><p className="text-xs text-muted-foreground">Rate / kg</p><p>${c.ratePerKg}</p></div>}
              {c.additionalCharges && parseFloat(c.additionalCharges) > 0 && (
                <div><p className="text-xs text-muted-foreground">Additional Charges</p><p>${c.additionalCharges}</p></div>
              )}
              <div><p className="text-xs text-muted-foreground">Allocation Method</p><p className="capitalize">{c.allocationMethod.replace(/_/g, " ")}</p></div>
            </div>
            {c.surplusPolicy && (
              <div><p className="text-xs text-muted-foreground">Surplus Policy</p>
                <p className="text-sm bg-emerald-50 text-emerald-800 rounded px-2 py-1 border border-emerald-200 inline-block">
                  {SURPLUS_POLICIES.find(p => p.value === c.surplusPolicy)?.label ?? c.surplusPolicy}
                </p>
              </div>
            )}
            {c.shortfallPolicy && (
              <div><p className="text-xs text-muted-foreground">Shortfall Policy</p>
                <p className="text-sm bg-red-50 text-red-800 rounded px-2 py-1 border border-red-200 inline-block">
                  {SHORTFALL_POLICIES.find(p => p.value === c.shortfallPolicy)?.label ?? c.shortfallPolicy}
                </p>
              </div>
            )}
            {c.notes && <div><p className="text-xs text-muted-foreground">Notes</p><p className="text-sm">{c.notes}</p></div>}
            {c.approvedBy && <div><p className="text-xs text-muted-foreground">Approved at</p><p className="text-sm">{c.approvedAt ? new Date(c.approvedAt).toLocaleString() : "—"}</p></div>}
          </motion.div>
        )}
      </CardContent>

      {/* Add orders dialog */}
      <Dialog open={addOrdersOpen} onOpenChange={setAddOrdersOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Orders to {c.consolidationRef}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Order IDs (comma-separated)</Label>
              <Input placeholder="e.g. 1, 2, 5, 12" value={ordersInput} onChange={e => setOrdersInput(e.target.value)} />
              <p className="text-xs text-muted-foreground">Enter internal order IDs. You can also enter package weights after.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOrdersOpen(false)}>Cancel</Button>
            <Button onClick={addOrders}>Add Orders</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve settlement dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Approve Settlement — {c.consolidationRef}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {c.shippingDifference !== null && (
              <div className={`flex items-center gap-3 p-3 rounded-lg border ${isSurplus ? "bg-emerald-50 border-emerald-200" : isShortfall ? "bg-red-50 border-red-200" : "bg-muted"}`}>
                {isSurplus ? <ArrowUpRight className="h-5 w-5 text-emerald-600" /> : isShortfall ? <ArrowDownRight className="h-5 w-5 text-destructive" /> : null}
                <div>
                  <p className={`font-semibold ${isSurplus ? "text-emerald-700" : "text-destructive"}`}>
                    {isSurplus ? `$${diff.toFixed(2)} Surplus` : isShortfall ? `$${Math.abs(diff).toFixed(2)} Shortfall` : "Exact match"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Collected: ${parseFloat(c.totalShippingCollected ?? "0").toFixed(2)} · Invoice: ${parseFloat(c.invoiceTotal ?? "0").toFixed(2)}
                  </p>
                </div>
              </div>
            )}
            {(isSurplus || diff === 0) && (
              <div className="space-y-1">
                <Label className="text-xs">Surplus Policy {isSurplus ? "*" : "(optional)"}</Label>
                <Select value={surplusPolicy} onValueChange={setSurplusPolicy}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="How to handle surplus..." /></SelectTrigger>
                  <SelectContent>
                    {SURPLUS_POLICIES.map(p => <SelectItem key={p.value} value={p.value} className="text-xs">{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {isSurplus && (
                  <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                    ⚠️ Surplus cannot automatically become platform profit. You must explicitly choose and approve a policy.
                  </p>
                )}
              </div>
            )}
            {(isShortfall || diff === 0) && (
              <div className="space-y-1">
                <Label className="text-xs">Shortfall Policy {isShortfall ? "*" : "(optional)"}</Label>
                <Select value={shortfallPolicy} onValueChange={setShortfallPolicy}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="How to cover shortfall..." /></SelectTrigger>
                  <SelectContent>
                    {SHORTFALL_POLICIES.map(p => <SelectItem key={p.value} value={p.value} className="text-xs">{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {isShortfall && (
                  <p className="text-xs text-red-700 bg-red-50 p-2 rounded border border-red-200">
                    ⚠️ Shipment cannot be marked fully settled without recording how the shortfall was covered.
                  </p>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)}>Cancel</Button>
            <Button onClick={approve} disabled={approving}>
              {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1" />}
              Approve Settlement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function ShippingSettlements() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    shippingPartner: "", warehouse: "", route: "", shipmentId: "",
    allocationMethod: "chargeable_weight", currency: "USD", notes: "",
  });

  const { data, isLoading, refetch } = useQuery<{ consolidations: Consolidation[] }>({
    queryKey: ["admin-shipping-consolidations"],
    queryFn: async () => {
      const r = await authedFetch("/api/admin/shipping-consolidations");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (body: typeof form) => {
      const r = await authedFetch("/api/admin/shipping-consolidations", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Create failed");
      return j;
    },
    onSuccess: () => {
      toast.success("Shipping consolidation created!");
      setCreateOpen(false);
      setForm({ shippingPartner: "", warehouse: "", route: "", shipmentId: "", allocationMethod: "chargeable_weight", currency: "USD", notes: "" });
      qc.invalidateQueries({ queryKey: ["admin-shipping-consolidations"] });
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const consolidations = data?.consolidations ?? [];
  const active = consolidations.filter(c => c.settlementStatus !== "paid");
  const completed = consolidations.filter(c => c.settlementStatus === "paid");

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Bil so="Bixinta Raritaanka" en="Shipping Settlements" size="2xl" />
          <p className="text-sm text-muted-foreground">Manage consolidated shipments. Surplus and shortfall must be explicitly resolved before settlement is approved.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/money-center">
            <Button variant="outline" size="sm">← Money Center</Button>
          </Link>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-1" />New Consolidation
          </Button>
        </div>
      </div>

      <Alert className="border-amber-200 bg-amber-50">
        <Lock className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800 text-sm">
          Shipping surplus is NOT platform profit until admin explicitly records a policy and approves the transfer.
          A shortfall cannot be marked settled without recording how it was covered.
        </AlertDescription>
      </Alert>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Consolidations", value: consolidations.length },
          { label: "Active", value: active.length },
          { label: "Total Invoices (active)", value: `$${active.reduce((s, c) => s + parseFloat(c.invoiceTotal ?? "0"), 0).toFixed(2)}` },
          { label: "Total Collected (active)", value: `$${active.reduce((s, c) => s + parseFloat(c.totalShippingCollected ?? "0"), 0).toFixed(2)}` },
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
      ) : consolidations.length === 0 ? (
        <Card className="border-border/60">
          <CardContent className="py-12 text-center text-muted-foreground">
            <Truck className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p>No shipping consolidations yet.</p>
            <Button size="sm" className="mt-3" onClick={() => setCreateOpen(true)}><Plus className="h-3.5 w-3.5 mr-1" />Create First</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {active.length > 0 && <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Active</p>}
          {active.map(c => <ConsolidationCard key={c.id} c={c} onRefresh={() => refetch()} />)}
          {completed.length > 0 && <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mt-4">Completed</p>}
          {completed.map(c => <ConsolidationCard key={c.id} c={c} onRefresh={() => refetch()} />)}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Shipping Consolidation</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Shipping Partner</Label>
                <Input placeholder="e.g. DHL, FedEx, Sea freight partner" value={form.shippingPartner} onChange={e => setForm(f => ({ ...f, shippingPartner: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Warehouse</Label>
                <Input placeholder="e.g. Yiwu warehouse" value={form.warehouse} onChange={e => setForm(f => ({ ...f, warehouse: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Route</Label>
                <Input placeholder="e.g. China → Somaliland" value={form.route} onChange={e => setForm(f => ({ ...f, route: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Shipment / AWB ID</Label>
                <Input value={form.shipmentId} onChange={e => setForm(f => ({ ...f, shipmentId: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cost Allocation Method</Label>
                <Select value={form.allocationMethod} onValueChange={v => setForm(f => ({ ...f, allocationMethod: v }))}>
                  <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ALLOCATION_METHODS.map(m => <SelectItem key={m.value} value={m.value} className="text-xs">{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Notes</Label>
                <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button disabled={createMutation.isPending} onClick={() => createMutation.mutate(form)}>
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
