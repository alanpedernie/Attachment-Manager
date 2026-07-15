import { authedFetch } from "@/lib/authed-fetch";
import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Bil } from "@/components/bil";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface Customer { id: string; email: string | null; firstName: string | null; lastName: string | null; }

const PLATFORMS = ["Alibaba", "AliExpress", "SHEIN", "Amazon", "Temu", "Other"];
const MARKETS = ["China", "Dubai", "Turkey", "Other"];

export default function NewAssistedOrder() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState({ platform: "", productName: "", quantity: "1", color: "", size: "", model: "", customerNotes: "", sourcingMarket: "" });
  const [error, setError] = useState<string | null>(null);

  const { data: searchData, isLoading: searching } = useQuery<{ customers: Customer[] }>({
    queryKey: ["agent-customer-search", search],
    queryFn: async () => {
      const r = await authedFetch(`/api/agent/customers/search?q=${encodeURIComponent(search)}`);
      if (!r.ok) throw new Error("Search failed");
      return r.json();
    },
    enabled: search.length >= 2,
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedCustomer) throw new Error("Select a customer first");
      if (!form.platform) throw new Error("Select a platform");
      const r = await authedFetch("/api/agent/orders/assisted", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: selectedCustomer.id, ...form, quantity: parseInt(form.quantity) || 1 }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Failed to create order");
      return body;
    },
    onSuccess: (data) => {
      toast.success("Dalabku waa la sameeyay! Order created.");
      setLocation(`/orders/${data.order.id}`);
    },
    onError: (err) => {
      setError((err as Error).message);
      toast.error((err as Error).message);
    },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <Bil so="Dalab Cusub Caawimo Ah" en="New Assisted Order" size="2xl" />
      <p className="text-sm text-muted-foreground">Macmiilkaaga u samee dalab. Create an order on behalf of your customer.</p>

      {error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>}

      {/* Step 1: Select customer */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <span className="flex h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs items-center justify-center font-bold">1</span>
            <Bil so="Dooro macmiil" en="Select a Customer" size="sm" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {selectedCustomer ? (
            <div className="flex items-center justify-between bg-primary/5 rounded-lg p-3 border border-primary/20">
              <div>
                <p className="font-medium text-sm">{selectedCustomer.firstName ? `${selectedCustomer.firstName} ${selectedCustomer.lastName ?? ""}`.trim() : selectedCustomer.email}</p>
                {selectedCustomer.firstName && <p className="text-xs text-muted-foreground">{selectedCustomer.email}</p>}
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <Button size="sm" variant="ghost" onClick={() => setSelectedCustomer(null)}>Beddel — Change</Button>
              </div>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Raadi macmiil — email ama magac..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              {searching && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Waa la raadiyaa…</div>}
              {searchData?.customers && searchData.customers.length > 0 && (
                <div className="border rounded-lg divide-y">
                  {searchData.customers.map(c => (
                    <button key={c.id} type="button" onClick={() => { setSelectedCustomer(c); setSearch(""); }}
                      className="w-full text-left px-3 py-2 hover:bg-muted/50 transition-colors">
                      <p className="text-sm font-medium">{c.firstName ? `${c.firstName} ${c.lastName ?? ""}`.trim() : c.email}</p>
                      {c.firstName && <p className="text-xs text-muted-foreground">{c.email}</p>}
                    </button>
                  ))}
                </div>
              )}
              {search.length >= 2 && !searching && searchData?.customers.length === 0 && (
                <p className="text-xs text-muted-foreground">Macmiil lama helin. No matching customer found.</p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Step 2: Order details */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <span className="flex h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs items-center justify-center font-bold">2</span>
            <Bil so="Faahfaahinta dalabka" en="Order Details" size="sm" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label><Bil so="Goobta iibsiga" en="Platform" size="sm" /></Label>
              <Select value={form.platform} onValueChange={v => setForm(f => ({ ...f, platform: v }))}>
                <SelectTrigger><SelectValue placeholder="Dooro…" /></SelectTrigger>
                <SelectContent>{PLATFORMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label><Bil so="Suuqa iibsiga" en="Sourcing Market" size="sm" /></Label>
              <Select value={form.sourcingMarket} onValueChange={v => setForm(f => ({ ...f, sourcingMarket: v }))}>
                <SelectTrigger><SelectValue placeholder="Dooro…" /></SelectTrigger>
                <SelectContent>{MARKETS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label><Bil so="Magaca alaabta" en="Product Name" size="sm" /></Label>
              <Input value={form.productName} onChange={e => setForm(f => ({ ...f, productName: e.target.value }))} placeholder="e.g. Blue Running Shoes" />
            </div>
            <div className="space-y-1.5">
              <Label><Bil so="Tirada" en="Quantity" size="sm" /></Label>
              <Input type="number" min="1" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label><Bil so="Midabka" en="Color" size="sm" /></Label>
              <Input value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} placeholder="Midabka" />
            </div>
            <div className="space-y-1.5">
              <Label><Bil so="Cabbirka" en="Size" size="sm" /></Label>
              <Input value={form.size} onChange={e => setForm(f => ({ ...f, size: e.target.value }))} placeholder="Cabbirka" />
            </div>
            <div className="space-y-1.5">
              <Label><Bil so="Nooca / Qaabka" en="Model / Variant" size="sm" /></Label>
              <Input value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} placeholder="Model" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label><Bil so="Xusuusinta dheeraadka" en="Customer Notes" size="sm" /></Label>
              <Textarea value={form.customerNotes} onChange={e => setForm(f => ({ ...f, customerNotes: e.target.value }))} placeholder="Faahfaahin dheeraad ah…" rows={3} />
            </div>
          </div>

          {selectedCustomer && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">
              <Badge variant="outline" className="text-[10px]">Caawimo — Assisted</Badge>
              Dalabkan waxaa lagu sameynayaa macmiilka: <span className="font-medium">{selectedCustomer.email}</span>
            </div>
          )}

          <Button className="w-full" disabled={mutation.isPending || !selectedCustomer || !form.platform} onClick={() => mutation.mutate()}>
            {mutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Waa la samaynayaa…</> : <Bil so="Dir dalabka" en="Submit Order" size="sm" className="flex-row gap-1" />}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
