import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, Loader2, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { authedFetch } from "@/lib/authed-fetch";

const BASE = import.meta.env.BASE_URL;

const COLOR_PRESETS = [
  { hex: "#FF6B35", label: "Orange" },
  { hex: "#16a34a", label: "Green" },
  { hex: "#2563eb", label: "Blue" },
  { hex: "#9333ea", label: "Purple" },
  { hex: "#dc2626", label: "Red" },
  { hex: "#d97706", label: "Amber" },
];

interface Banner {
  id: string;
  title: string;
  titleSo?: string | null;
  subtitle?: string | null;
  subtitleSo?: string | null;
  emoji?: string | null;
  badgeColor?: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  displayOrder?: number;
}

type FormData = {
  title: string;
  titleSo: string;
  subtitle: string;
  subtitleSo: string;
  emoji: string;
  badgeColor: string;
  ctaText: string;
  ctaUrl: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
  displayOrder: string;
};

const DEFAULT_FORM: FormData = {
  title: "", titleSo: "", subtitle: "", subtitleSo: "",
  emoji: "🔥", badgeColor: "#d97706",
  ctaText: "", ctaUrl: "",
  isActive: true, startDate: "", endDate: "", displayOrder: "0",
};

function bannerToForm(b: Banner): FormData {
  return {
    title: b.title ?? "",
    titleSo: b.titleSo ?? "",
    subtitle: b.subtitle ?? "",
    subtitleSo: b.subtitleSo ?? "",
    emoji: b.emoji ?? "🔥",
    badgeColor: b.badgeColor ?? "#d97706",
    ctaText: b.ctaText ?? "",
    ctaUrl: b.ctaUrl ?? "",
    isActive: b.isActive ?? true,
    startDate: b.startDate ? b.startDate.slice(0, 10) : "",
    endDate: b.endDate ? b.endDate.slice(0, 10) : "",
    displayOrder: b.displayOrder != null ? String(b.displayOrder) : "0",
  };
}

function formToPayload(f: FormData) {
  return {
    title: f.title,
    titleSo: f.titleSo || null,
    subtitle: f.subtitle || null,
    subtitleSo: f.subtitleSo || null,
    emoji: f.emoji || null,
    badgeColor: f.badgeColor || null,
    ctaText: f.ctaText || null,
    ctaUrl: f.ctaUrl || null,
    isActive: f.isActive,
    startDate: f.startDate || null,
    endDate: f.endDate || null,
    displayOrder: Number(f.displayOrder) || 0,
  };
}

// ─── Banner Chip Preview ─────────────────────────────────────────────────────
function BannerChipPreview({ form }: { form: FormData }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Muuqaalka / Preview</p>
      <div className="flex items-start gap-3 p-3 bg-black rounded-xl">
        <div
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white text-xs font-semibold whitespace-nowrap"
          style={{ backgroundColor: form.badgeColor || "#d97706" }}
        >
          {form.emoji && <span>{form.emoji}</span>}
          <span>{form.title || "Banner Title"}</span>
        </div>
      </div>
      {/* Full banner preview */}
      {(form.title || form.subtitle) && (
        <div
          className="rounded-xl p-4 text-white"
          style={{ backgroundColor: form.badgeColor || "#d97706" }}
        >
          <div className="flex items-center gap-2">
            {form.emoji && <span className="text-2xl">{form.emoji}</span>}
            <div>
              <p className="font-bold text-base leading-tight">{form.title || "Title"}</p>
              {form.titleSo && <p className="text-sm opacity-90">{form.titleSo}</p>}
              {form.subtitle && <p className="text-xs opacity-75 mt-0.5">{form.subtitle}</p>}
            </div>
          </div>
          {form.ctaText && (
            <div className="mt-2">
              <span className="text-xs bg-white/20 rounded-full px-3 py-1">{form.ctaText}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Create/Edit Dialog ──────────────────────────────────────────────────────
function BannerDialog({
  open, onClose, editBanner, onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editBanner: Banner | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormData>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) setForm(editBanner ? bannerToForm(editBanner) : DEFAULT_FORM);
  }, [open, editBanner]);

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) { toast.error("Cinwaanka buuxi / Fill in the title"); return; }
    setSaving(true);
    try {
      const url = editBanner
        ? `${BASE}api/admin/banners/${editBanner.id}`
        : `${BASE}api/admin/banners`;
      const method = editBanner ? "PATCH" : "POST";
      const res = await authedFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToPayload(form)),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to save");
      }
      toast.success(editBanner ? "Banner la cusboonaysiiyay / Banner updated" : "Banner cusub la abuuray / Banner created");
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
      onSaved();
    } catch (e: any) {
      toast.error(e.message ?? "Error saving banner");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editBanner ? "Banner Wax ka beddel / Edit Banner" : "Banner Cusub / New Banner"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Live preview */}
          <BannerChipPreview form={form} />

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Cinwaanka / Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Flash Sale!"
                required
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Cinwaanka Soomaali / Somali Title</Label>
              <Input value={form.titleSo} onChange={(e) => set("titleSo", e.target.value)} placeholder="Soomaaliga ah…" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Faahfaahinta / Subtitle</Label>
              <Input value={form.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="Short subtitle…" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Faahfaahinta Soomaali / Somali Subtitle</Label>
              <Input value={form.subtitleSo} onChange={(e) => set("subtitleSo", e.target.value)} placeholder="Soomaaliga…" />
            </div>
          </div>

          {/* Emoji */}
          <div className="space-y-1">
            <Label>Emoji</Label>
            <Input
              value={form.emoji}
              onChange={(e) => set("emoji", e.target.value)}
              placeholder="🔥"
              className="w-24 text-2xl text-center"
              maxLength={4}
            />
          </div>

          {/* Color picker */}
          <div className="space-y-2">
            <Label>Midabka / Badge Color</Label>
            <div className="flex items-center gap-2 flex-wrap">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => set("badgeColor", c.hex)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${form.badgeColor === c.hex ? "border-black scale-110 shadow-md" : "border-transparent"}`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.badgeColor}
                  onChange={(e) => set("badgeColor", e.target.value)}
                  className="w-8 h-8 rounded-full border-2 border-gray-200 cursor-pointer bg-transparent"
                  title="Custom color"
                />
                <Input
                  value={form.badgeColor}
                  onChange={(e) => set("badgeColor", e.target.value)}
                  placeholder="#d97706"
                  className="w-28 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>CTA Text</Label>
              <Input value={form.ctaText} onChange={(e) => set("ctaText", e.target.value)} placeholder="Shop Now" />
            </div>
            <div className="space-y-1">
              <Label>CTA URL</Label>
              <Input value={form.ctaUrl} onChange={(e) => set("ctaUrl", e.target.value)} placeholder="/gallery?category=…" />
            </div>
          </div>

          {/* Active */}
          <div className="flex items-center gap-3">
            <Switch id="isActive" checked={form.isActive} onCheckedChange={(c) => set("isActive", c)} />
            <label htmlFor="isActive" className="text-sm font-medium">
              {form.isActive ? "✅ Firfircoon / Active" : "⏸ Joojisan / Inactive"}
            </label>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Bilowga / Start Date</Label>
              <Input type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Dhamaadka / End Date</Label>
              <Input type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
            </div>
          </div>

          {/* Display order */}
          <div className="space-y-1 max-w-xs">
            <Label>Nidaamka / Display Order</Label>
            <Input type="number" value={form.displayOrder} onChange={(e) => set("displayOrder", e.target.value)} placeholder="0" />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-full">
              Jooji / Cancel
            </Button>
            <Button type="submit" className="bg-black hover:bg-gray-900 text-white rounded-full" disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editBanner ? "Kaydi / Save" : "Abuur / Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Banner Card ─────────────────────────────────────────────────────────────
function BannerCard({
  banner,
  onEdit,
  onDelete,
  onToggleActive,
}: {
  banner: Banner;
  onEdit: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
}) {
  const isExpired = banner.endDate && new Date(banner.endDate) < new Date();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="border rounded-xl overflow-hidden flex"
    >
      {/* Preview strip */}
      <div
        className="flex-shrink-0 w-28 sm:w-36 flex flex-col items-center justify-center gap-2 p-3"
        style={{ backgroundColor: banner.badgeColor || "#d97706" }}
      >
        {banner.emoji && <span className="text-3xl leading-none">{banner.emoji}</span>}
        <p className="text-white text-xs font-bold text-center leading-tight">{banner.title}</p>
        {banner.subtitle && <p className="text-white/80 text-[10px] text-center">{banner.subtitle}</p>}
      </div>

      {/* Info */}
      <div className="flex-1 p-3 space-y-2 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-sm truncate">{banner.title}</p>
              {banner.titleSo && <p className="text-xs text-muted-foreground">{banner.titleSo}</p>}
              {isExpired && (
                <span className="text-xs bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">Dhammaaday / Expired</span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
              {banner.startDate && <span>📅 {banner.startDate.slice(0, 10)}</span>}
              {banner.endDate && <span>→ {banner.endDate.slice(0, 10)}</span>}
              <span>Order: {banner.displayOrder ?? 0}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Switch
              checked={banner.isActive}
              onCheckedChange={onToggleActive}
              className="scale-90"
            />
          </div>
        </div>

        {banner.ctaText && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs bg-gray-100 rounded-full px-2 py-0.5">{banner.ctaText}</span>
            {banner.ctaUrl && (
              <span className="text-xs text-muted-foreground truncate max-w-[120px]">{banner.ctaUrl}</span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Button variant="outline" size="sm" className="rounded-full h-7 text-xs gap-1" onClick={onEdit}>
            <Pencil className="w-3 h-3" /> Wax ka beddel
          </Button>
          <Button variant="ghost" size="sm" className="rounded-full h-7 text-xs text-red-500 hover:text-red-700 gap-1" onClick={onDelete}>
            <Trash2 className="w-3 h-3" /> Tirtir
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function AdminBanners() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editBanner, setEditBanner] = useState<Banner | null>(null);

  const { data: banners = [], isLoading } = useQuery<Banner[]>({
    queryKey: ["admin-banners"],
    queryFn: async () => {
      const res = await authedFetch(`${BASE}api/admin/banners`);
      if (!res.ok) throw new Error("Failed to load banners");
      const json = await res.json();
      return json.banners ?? json ?? [];
    },
    staleTime: 30 * 1000,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await authedFetch(`${BASE}api/admin/banners/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      toast.success("Banner la tirtiray / Banner deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
    },
    onError: () => toast.error("Khalad / Error deleting"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await authedFetch(`${BASE}api/admin/banners/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-banners"] }),
    onError: () => toast.error("Khalad / Error"),
  });

  const handleNew = () => { setEditBanner(null); setDialogOpen(true); };
  const handleEdit = (b: Banner) => { setEditBanner(b); setDialogOpen(true); };
  const handleClose = () => { setDialogOpen(false); setEditBanner(null); };

  const sorted = [...banners].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Xayeysiisyada</h1>
          <p className="text-sm text-muted-foreground">Promo Banners</p>
        </div>
        <Button onClick={handleNew} className="bg-black hover:bg-gray-900 text-white rounded-full gap-2">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Banner Cusub / New Banner</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="border rounded-xl h-24 animate-pulse bg-gray-100" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-24 gap-4 text-center"
        >
          <Megaphone className="w-14 h-14 text-gray-200" />
          <div>
            <p className="font-bold text-lg text-gray-700">Xayeysiis ma jiro</p>
            <p className="text-sm text-muted-foreground">No banners yet</p>
          </div>
          <Button onClick={handleNew} className="bg-black text-white rounded-full gap-2">
            <Plus className="w-4 h-4" /> Bannar Cusub / New Banner
          </Button>
        </motion.div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {sorted.map((b) => (
              <BannerCard
                key={b.id}
                banner={b}
                onEdit={() => handleEdit(b)}
                onDelete={() => deleteMutation.mutate(b.id)}
                onToggleActive={() => toggleActiveMutation.mutate({ id: b.id, isActive: !b.isActive })}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <BannerDialog
        open={dialogOpen}
        onClose={handleClose}
        editBanner={editBanner}
        onSaved={handleClose}
      />
    </div>
  );
}
