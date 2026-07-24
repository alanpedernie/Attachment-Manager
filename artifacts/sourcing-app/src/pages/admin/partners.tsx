import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft, ShieldAlert, Plus, Pencil, Trash2,
  Loader2, CheckCircle2, MapPin, Phone, Clock, ToggleLeft, ToggleRight,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

interface LocalPartner {
  id: number;
  slug: string;
  name: string;
  nameSo?: string | null;
  tagline?: string | null;
  taglineSo?: string | null;
  description?: string | null;
  descriptionSo?: string | null;
  address?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  openingHours?: string | null;
  logoPath?: string | null;
  imagePaths?: string | null;
  category?: string | null;
  isFeatured?: boolean;
  isActive: boolean;
}

const EMPTY_FORM = {
  slug: "", name: "", nameSo: "", tagline: "", taglineSo: "",
  description: "", descriptionSo: "", address: "", phone: "", whatsapp: "",
  openingHours: "", category: "", isFeatured: false,
};

function partnerToForm(p: LocalPartner) {
  return {
    slug: p.slug ?? "",
    name: p.name ?? "",
    nameSo: p.nameSo ?? "",
    tagline: p.tagline ?? "",
    taglineSo: p.taglineSo ?? "",
    description: p.description ?? "",
    descriptionSo: p.descriptionSo ?? "",
    address: p.address ?? "",
    phone: p.phone ?? "",
    whatsapp: p.whatsapp ?? "",
    openingHours: p.openingHours ?? "",
    category: p.category ?? "",
    isFeatured: p.isFeatured ?? false,
  };
}

export default function AdminPartners() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<LocalPartner | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const f = (patch: Partial<typeof EMPTY_FORM>) => setForm(p => ({ ...p, ...patch }));

  const { data, isLoading } = useQuery<{ partners: LocalPartner[] }>({
    queryKey: ["admin-partners"],
    queryFn: async () => {
      const res = await authedFetch("/api/admin/partners");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: user?.role === "admin",
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        const res = await authedFetch(`/api/admin/partners/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) throw new Error((await res.json()).error);
      } else {
        const res = await authedFetch("/api/admin/partners", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) throw new Error((await res.json()).error);
      }
    },
    onSuccess: () => {
      toast.success(editing ? "Partner updated" : "Partner created");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["local-partners"] });
      setDialogOpen(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const res = await authedFetch(`/api/admin/partners/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-partners"] }),
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await authedFetch(`/api/admin/partners/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      toast.success("Partner deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["local-partners"] });
    },
    onError: (e: any) => toast.error(e.message || "Failed"),
  });

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized</div>;
  }

  const partners = data?.partners ?? [];

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }
  function openEdit(p: LocalPartner) {
    setEditing(p);
    setForm(partnerToForm(p));
    setDialogOpen(true);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Admin Banner */}
      <div className="bg-red-700 text-white px-4 py-3 rounded-xl flex items-center gap-3 shadow-lg">
        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-sm">ADMIN — LOCAL PARTNERS</p>
          <p className="text-red-200 text-xs">Manage local business partner pages shown on /partners</p>
        </div>
        <Link href="/admin">
          <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 gap-1">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Button>
        </Link>
      </div>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Saaxiibada Gudaha — Local Partners</h1>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" /> Add Partner
        </Button>
      </div>

      {isLoading ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">Loading…</CardContent></Card>
      ) : partners.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">No partners yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {partners.map((p) => (
            <Card key={p.id} className={p.isActive ? "" : "opacity-60"}>
              <CardHeader className="pb-2 pt-4 px-5 flex flex-row items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    {p.isFeatured && <Badge variant="default" className="bg-amber-500">⭐ Featured</Badge>}
                    <Badge variant={p.isActive ? "default" : "secondary"}>
                      {p.isActive ? "Active" : "Hidden"}
                    </Badge>
                    {p.category && <Badge variant="outline" className="text-xs">{p.category}</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">/partners/{p.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" className="gap-1" onClick={() => openEdit(p)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1"
                    onClick={() => toggleMutation.mutate({ id: p.id, isActive: !p.isActive })}
                    disabled={toggleMutation.isPending}
                  >
                    {p.isActive ? <ToggleRight className="h-4 w-4 text-emerald-600" /> : <ToggleLeft className="h-4 w-4" />}
                    {p.isActive ? "Hide" : "Show"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm(`Delete ${p.name}?`)) deleteMutation.mutate(p.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-4">
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  {p.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{p.address}</span>}
                  {p.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{p.phone}</span>}
                  {p.openingHours && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{p.openingHours}</span>}
                </div>
                {p.tagline && <p className="text-sm mt-1 text-muted-foreground">{p.tagline}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit: ${editing.name}` : "Add Local Partner"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Name (English)</Label>
                <Input value={form.name} onChange={e => f({ name: e.target.value })} placeholder="Partner Name" />
              </div>
              <div className="space-y-1">
                <Label>Magaca (Somali)</Label>
                <Input value={form.nameSo} onChange={e => f({ nameSo: e.target.value })} placeholder="Magaca Saaxiibka" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>URL Slug</Label>
              <Input value={form.slug} onChange={e => f({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} placeholder="my-partner-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Tagline (EN)</Label>
                <Input value={form.tagline} onChange={e => f({ tagline: e.target.value })} placeholder="Short tagline" />
              </div>
              <div className="space-y-1">
                <Label>Tagline (SO)</Label>
                <Input value={form.taglineSo} onChange={e => f({ taglineSo: e.target.value })} placeholder="Xarfaha gaagaaban" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Description (English)</Label>
              <Textarea rows={3} value={form.description} onChange={e => f({ description: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Faahfaahin (Somali)</Label>
              <Textarea rows={3} value={form.descriptionSo} onChange={e => f({ descriptionSo: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <Input value={form.category} onChange={e => f({ category: e.target.value })} placeholder="bridal / cafe / shop" />
              </div>
              <div className="space-y-1">
                <Label>Address</Label>
                <Input value={form.address} onChange={e => f({ address: e.target.value })} placeholder="Hargeisa, Somaliland" />
              </div>
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={e => f({ phone: e.target.value })} placeholder="+252..." />
              </div>
              <div className="space-y-1">
                <Label>WhatsApp Number</Label>
                <Input value={form.whatsapp} onChange={e => f({ whatsapp: e.target.value })} placeholder="+252..." />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Opening Hours</Label>
              <Input value={form.openingHours} onChange={e => f({ openingHours: e.target.value })} placeholder="Mon–Sat: 8am–8pm" />
            </div>
            <div className="flex items-center gap-2 p-3 rounded-lg border border-amber-200 bg-amber-50/50">
              <input
                type="checkbox"
                id="featured"
                checked={form.isFeatured}
                onChange={(e) => f({ isFeatured: e.target.checked })}
                className="h-4 w-4 rounded"
              />
              <Label htmlFor="featured" className="cursor-pointer flex-1 font-medium text-sm">Featured Partner</Label>
              <span className="text-xs text-muted-foreground">Show on homepage</span>
            </div>
            <Button
              className="w-full"
              disabled={!form.name.trim() || !form.slug.trim() || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</>
                : <><CheckCircle2 className="h-4 w-4 mr-2" />{editing ? "Save Changes" : "Create Partner"}</>}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
