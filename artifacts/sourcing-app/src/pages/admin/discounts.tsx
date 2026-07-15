import { useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Tag, Copy, Pencil, Trash2, Plus, Loader2,
  TicketPercent, TrendingUp, DollarSign, Zap,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

// ─── Types ────────────────────────────────────────────────────────────────────

type DiscountCode = {
  id: number;
  code: string;
  name: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  scope: "order" | "category" | "product";
  scopeCategories: string[] | null;
  promotionType: string;
  minOrderAmount: number | null;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
};

type DiscountAnalytic = {
  codeId: number;
  totalUses: number;
  totalSaved: number;
};

// ─── Constants ───────────────────────────────────────────────────────────────

const PROMO_COLORS: Record<string, string> = {
  general:      "bg-gray-100 text-gray-700",
  flash_sale:   "bg-red-100 text-red-700",
  weekend_deal: "bg-orange-100 text-orange-700",
  ramadan:      "bg-green-100 text-green-700",
  eid:          "bg-purple-100 text-purple-700",
  black_friday: "bg-gray-900 text-white",
  new_customer: "bg-blue-100 text-blue-700",
  freeship:     "bg-cyan-100 text-cyan-700",
};

const PROMO_LABELS: Record<string, string> = {
  general:      "General",
  flash_sale:   "Flash Sale",
  weekend_deal: "Weekend Deal",
  ramadan:      "Ramadan",
  eid:          "Eid",
  black_friday: "Black Friday",
  new_customer: "New Customer",
  freeship:     "Free Shipping",
};

const ALL_CATEGORIES = [
  "Electronics",
  "Clothing & Apparel",
  "Home & Kitchen",
  "Beauty & Personal Care",
  "Toys & Games",
  "Sports & Outdoors",
  "Automotive",
  "Books & Stationery",
  "Food & Grocery",
  "Industrial & Tools",
  "Health & Wellness",
];

const SCOPE_LABELS: Record<string, string> = {
  order: "Entire Order",
  category: "Category",
  product: "Product",
};

// ─── Blank form ───────────────────────────────────────────────────────────────

type FormState = {
  code: string;
  name: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  scope: "order" | "category" | "product";
  scopeCategories: string[];
  promotionType: string;
  minOrderAmount: string;
  maxUses: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
};

const BLANK_FORM: FormState = {
  code: "",
  name: "",
  discountType: "percentage",
  discountValue: "",
  scope: "order",
  scopeCategories: [],
  promotionType: "general",
  minOrderAmount: "",
  maxUses: "",
  isActive: true,
  startDate: "",
  endDate: "",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isExpired(c: DiscountCode): boolean {
  if (!c.isActive) return true;
  if (c.endDate && new Date(c.endDate) < new Date()) return true;
  return false;
}

function isActiveCode(c: DiscountCode): boolean {
  if (!c.isActive) return false;
  if (c.endDate && new Date(c.endDate) < new Date()) return false;
  return true;
}

function formatDiscount(c: DiscountCode): string {
  if (c.discountType === "percentage") return `${c.discountValue}%`;
  return `$${c.discountValue.toFixed(2)}`;
}

function formatDateRange(c: DiscountCode): string {
  if (!c.startDate && !c.endDate) return "No expiry";
  const parts: string[] = [];
  if (c.startDate) parts.push(format(new Date(c.startDate), "MMM d, yyyy"));
  else parts.push("—");
  if (c.endDate) parts.push(format(new Date(c.endDate), "MMM d, yyyy"));
  else parts.push("∞");
  return parts.join(" → ");
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function AdminDiscounts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<DiscountCode | null>(null);
  const [form, setForm] = useState<FormState>(BLANK_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // ── Queries ──
  const { data: codesData, isLoading: codesLoading } = useQuery({
    queryKey: ["admin", "discount-codes"],
    enabled: user?.role === "admin",
    queryFn: async () => {
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/admin/discount-codes`);
      if (!res.ok) throw new Error("Failed to load codes");
      return res.json() as Promise<{ codes: DiscountCode[] }>;
    },
  });

  const { data: analyticsData } = useQuery({
    queryKey: ["admin", "discount-analytics"],
    enabled: user?.role === "admin",
    queryFn: async () => {
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/admin/discount-analytics`);
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json() as Promise<{ usage: DiscountAnalytic[] }>;
    },
  });

  const codes = codesData?.codes ?? [];
  const analytics = analyticsData?.usage ?? [];

  // ── Derived stats ──
  const totalActive = codes.filter(isActiveCode).length;
  const totalUses = codes.reduce((s, c) => s + c.usedCount, 0);
  const totalSaved = analytics.reduce((s, a) => s + (a.totalSaved ?? 0), 0);
  const mostUsed = [...analytics].sort((a, b) => b.totalUses - a.totalUses)[0];
  const mostUsedCode = mostUsed
    ? codes.find((c) => c.id === mostUsed.codeId)
    : null;

  // ── Filtered tabs ──
  const activeCodes = codes.filter(isActiveCode);
  const expiredCodes = codes.filter(isExpired);

  // ── Handlers ──
  function openCreate() {
    setEditTarget(null);
    setForm(BLANK_FORM);
    setDialogOpen(true);
  }

  function openEdit(c: DiscountCode) {
    setEditTarget(c);
    setForm({
      code: c.code,
      name: c.name,
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      scope: c.scope,
      scopeCategories: c.scopeCategories ?? [],
      promotionType: c.promotionType,
      minOrderAmount: c.minOrderAmount != null ? String(c.minOrderAmount) : "",
      maxUses: c.maxUses != null ? String(c.maxUses) : "",
      isActive: c.isActive,
      startDate: c.startDate ? c.startDate.slice(0, 10) : "",
      endDate: c.endDate ? c.endDate.slice(0, 10) : "",
    });
    setDialogOpen(true);
  }

  async function handleSubmit() {
    if (!form.code.trim() || !form.name.trim() || !form.discountValue) {
      toast.error("Fadlan buuxi goobaha loo baahdo.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        discountType: form.discountType,
        discountValue: parseFloat(form.discountValue),
        scope: form.scope,
        scopeCategories: form.scope === "category" ? form.scopeCategories : null,
        promotionType: form.promotionType,
        minOrderAmount: form.minOrderAmount ? parseFloat(form.minOrderAmount) : null,
        maxUses: form.maxUses ? parseInt(form.maxUses, 10) : null,
        isActive: form.isActive,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
      };

      if (editTarget) {
        const res = await authedFetch(
          `${import.meta.env.BASE_URL}api/admin/discount-codes/${editTarget.id}`,
          { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
        );
        if (!res.ok) {
          const err = await res.json().catch(() => ({})) as { error?: string };
          throw new Error(err.error ?? "Update failed");
        }
        toast.success("Koodu waa la cusbooneysiiyay! / Code updated!");
      } else {
        const res = await authedFetch(
          `${import.meta.env.BASE_URL}api/admin/discount-codes`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
        );
        if (!res.ok) {
          const err = await res.json().catch(() => ({})) as { error?: string };
          throw new Error(err.error ?? "Create failed");
        }
        toast.success("Koodu waa la abuuray! / Code created!");
      }
      queryClient.invalidateQueries({ queryKey: ["admin", "discount-codes"] });
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message ?? "Wax khalad ah ayaa dhacay.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Ma hubtaa inaad tirtirto koodkan? / Delete this code?")) return;
    setDeletingId(id);
    try {
      const res = await authedFetch(
        `${import.meta.env.BASE_URL}api/admin/discount-codes/${id}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Koodu waa la tirtiray! / Code deleted!");
      queryClient.invalidateQueries({ queryKey: ["admin", "discount-codes"] });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleToggleActive(c: DiscountCode) {
    setTogglingId(c.id);
    try {
      const res = await authedFetch(
        `${import.meta.env.BASE_URL}api/admin/discount-codes/${c.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !c.isActive }),
        }
      );
      if (!res.ok) throw new Error("Update failed");
      queryClient.invalidateQueries({ queryKey: ["admin", "discount-codes"] });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setTogglingId(null);
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    toast.success("Copied!");
  }

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Tag className="h-7 w-7 text-primary" />
            Koodadka Dhimista
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Discount Codes Management</p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Kood Cusub / New Code
        </Button>
      </div>

      {/* Stat cards */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.08 } }, hidden: {} }}
      >
        {[
          {
            titleSo: "Koodad Firfircoon",
            titleEn: "Total Active Codes",
            value: codesLoading ? null : totalActive.toLocaleString(),
            icon: TicketPercent,
            color: "text-green-700 bg-green-100",
          },
          {
            titleSo: "Isticmaalka Guud",
            titleEn: "Total Uses",
            value: codesLoading ? null : totalUses.toLocaleString(),
            icon: TrendingUp,
            color: "text-blue-700 bg-blue-100",
          },
          {
            titleSo: "Kayd-lacag Guud",
            titleEn: "Total Savings Given",
            value: codesLoading ? null : `$${totalSaved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            icon: DollarSign,
            color: "text-amber-700 bg-amber-100",
          },
          {
            titleSo: "Ugu Badan Isticmaal",
            titleEn: "Most Used Code",
            value: mostUsedCode ? mostUsedCode.code : "—",
            icon: Zap,
            color: "text-purple-700 bg-purple-100",
          },
        ].map((stat) => (
          <motion.div
            key={stat.titleEn}
            variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
          >
            <Card className="border-border shadow-sm h-full">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <p className="text-sm font-semibold">{stat.titleSo}</p>
                  <p className="text-xs text-muted-foreground">{stat.titleEn}</p>
                </div>
                <div className={`p-2 rounded-lg shrink-0 ${stat.color}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                {stat.value === null ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  <div className="text-2xl font-bold font-mono">{stat.value}</div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Tabs */}
      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">
            <span className="font-semibold">Firfircoon</span>
            <span className="ml-1 text-xs text-muted-foreground">/ Active</span>
          </TabsTrigger>
          <TabsTrigger value="all">
            <span className="font-semibold">Dhammaan</span>
            <span className="ml-1 text-xs text-muted-foreground">/ All</span>
          </TabsTrigger>
          <TabsTrigger value="expired">
            <span className="font-semibold">La dhammeeyay</span>
            <span className="ml-1 text-xs text-muted-foreground">/ Expired</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          <CodesTable
            codes={activeCodes}
            analytics={analytics}
            loading={codesLoading}
            onEdit={openEdit}
            onDelete={handleDelete}
            onToggle={handleToggleActive}
            onCopy={copyCode}
            deletingId={deletingId}
            togglingId={togglingId}
          />
        </TabsContent>
        <TabsContent value="all" className="mt-4">
          <CodesTable
            codes={codes}
            analytics={analytics}
            loading={codesLoading}
            onEdit={openEdit}
            onDelete={handleDelete}
            onToggle={handleToggleActive}
            onCopy={copyCode}
            deletingId={deletingId}
            togglingId={togglingId}
          />
        </TabsContent>
        <TabsContent value="expired" className="mt-4">
          <CodesTable
            codes={expiredCodes}
            analytics={analytics}
            loading={codesLoading}
            onEdit={openEdit}
            onDelete={handleDelete}
            onToggle={handleToggleActive}
            onCopy={copyCode}
            deletingId={deletingId}
            togglingId={togglingId}
          />
        </TabsContent>
      </Tabs>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editTarget ? "Wax ka beddel Koodka / Edit Code" : "Kood Cusub / New Discount Code"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Code + Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Koodka *</span>
                  <span className="block text-xs text-muted-foreground">Code (no spaces)</span>
                </Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, code: e.target.value.toUpperCase().replace(/\s/g, "") }))
                  }
                  placeholder="SAVE20"
                  className="font-mono"
                  disabled={!!editTarget}
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Magaca *</span>
                  <span className="block text-xs text-muted-foreground">Name / Description</span>
                </Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Summer Sale 20%"
                />
              </div>
            </div>

            <Separator />

            {/* Discount type + value */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Nooca Dhimista *</span>
                  <span className="block text-xs text-muted-foreground">Discount Type</span>
                </Label>
                <Select
                  value={form.discountType}
                  onValueChange={(v) => setForm((f) => ({ ...f, discountType: v as FormState["discountType"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Boqolkiiba / Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Qiimo go'an / Fixed Amount ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Qiimaha Dhimista *</span>
                  <span className="block text-xs text-muted-foreground">
                    Discount Value {form.discountType === "percentage" ? "(%)" : "($)"}
                  </span>
                </Label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    value={form.discountValue}
                    onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
                    placeholder={form.discountType === "percentage" ? "10" : "5.00"}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">
                    {form.discountType === "percentage" ? "%" : "$"}
                  </span>
                </div>
              </div>
            </div>

            {/* Scope */}
            <div className="space-y-1.5">
              <Label>
                <span className="font-semibold">Goobta Isticmaalka</span>
                <span className="block text-xs text-muted-foreground">Scope</span>
              </Label>
              <Select
                value={form.scope}
                onValueChange={(v) => setForm((f) => ({ ...f, scope: v as FormState["scope"] }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="order">Dalabka oo dhan / Entire Order</SelectItem>
                  <SelectItem value="category">Qaybta / Category</SelectItem>
                  <SelectItem value="product">Badeecadda / Product</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Category checkboxes */}
            {form.scope === "category" && (
              <div className="space-y-2 border rounded-lg p-3 bg-muted/30">
                <p className="text-sm font-semibold">
                  Dooro Qaybaha <span className="text-xs font-normal text-muted-foreground">/ Select Categories</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ALL_CATEGORIES.map((cat) => (
                    <label key={cat} className="flex items-center gap-2 cursor-pointer text-sm">
                      <Checkbox
                        checked={form.scopeCategories.includes(cat)}
                        onCheckedChange={(checked) => {
                          setForm((f) => ({
                            ...f,
                            scopeCategories: checked
                              ? [...f.scopeCategories, cat]
                              : f.scopeCategories.filter((c) => c !== cat),
                          }));
                        }}
                      />
                      {cat}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Promotion type */}
            <div className="space-y-1.5">
              <Label>
                <span className="font-semibold">Nooca Xaaladda</span>
                <span className="block text-xs text-muted-foreground">Promotion Type</span>
              </Label>
              <Select
                value={form.promotionType}
                onValueChange={(v) => setForm((f) => ({ ...f, promotionType: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROMO_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Min order + max uses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Dalabka ugu Yar</span>
                  <span className="block text-xs text-muted-foreground">Min Order Amount ($, optional)</span>
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={form.minOrderAmount}
                  onChange={(e) => setForm((f) => ({ ...f, minOrderAmount: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Xadka Isticmaalka</span>
                  <span className="block text-xs text-muted-foreground">Max Uses (optional — blank = Unlimited)</span>
                </Label>
                <Input
                  type="number"
                  min={1}
                  value={form.maxUses}
                  onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Taariikhda Bilowga</span>
                  <span className="block text-xs text-muted-foreground">Start Date (optional)</span>
                </Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Taariikhda Dhammaadka</span>
                  <span className="block text-xs text-muted-foreground">End Date (optional)</span>
                </Label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </div>
            </div>

            {/* isActive */}
            <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/30">
              <div>
                <p className="font-semibold text-sm">Shid / Active</p>
                <p className="text-xs text-muted-foreground">Enable this discount code</p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>
              Jooji / Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={submitting} className="gap-2">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {editTarget ? "Keydi / Save" : "Abuur / Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Codes Table ─────────────────────────────────────────────────────────────

type CodesTableProps = {
  codes: DiscountCode[];
  analytics: DiscountAnalytic[];
  loading: boolean;
  onEdit: (c: DiscountCode) => void;
  onDelete: (id: number) => void;
  onToggle: (c: DiscountCode) => void;
  onCopy: (code: string) => void;
  deletingId: number | null;
  togglingId: number | null;
};

function CodesTable({
  codes,
  analytics,
  loading,
  onEdit,
  onDelete,
  onToggle,
  onCopy,
  deletingId,
  togglingId,
}: CodesTableProps) {
  if (loading) {
    return (
      <Card>
        <CardContent className="p-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-md" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (codes.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-muted-foreground">
          Kood ma jiro / No codes found.
        </CardContent>
      </Card>
    );
  }

  const analyticsMap = new Map(analytics.map((a) => [a.codeId, a]));

  return (
    <Card className="shadow-sm">
      {/* Mobile: card stack */}
      <div className="md:hidden space-y-3 p-4">
        {codes.map((c) => {
          const active = isActiveCode(c);
          const exp = isExpired(c);
          return (
            <div key={c.id} className="border rounded-lg p-3 space-y-2 bg-card">
              <div className="flex items-start justify-between gap-2">
                <button
                  className="font-mono font-bold text-sm tracking-wider hover:text-primary transition-colors"
                  onClick={() => onCopy(c.code)}
                  title="Copy code"
                >
                  {c.code} <Copy className="inline h-3 w-3 ml-0.5 opacity-60" />
                </button>
                <Badge
                  className={`text-xs ${
                    active
                      ? "bg-green-100 text-green-800"
                      : exp
                      ? "bg-red-100 text-red-800"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {active ? "Active" : exp ? "Expired" : "Inactive"}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">{c.name}</div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="font-semibold text-foreground">{formatDiscount(c)}</span>
                <span>·</span>
                <span>{SCOPE_LABELS[c.scope]}</span>
                <span>·</span>
                <span>
                  {c.usedCount.toLocaleString()} / {c.maxUses != null ? c.maxUses.toLocaleString() : "∞"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={c.isActive}
                  onCheckedChange={() => onToggle(c)}
                  disabled={togglingId === c.id}
                />
                <Button variant="ghost" size="icon" onClick={() => onEdit(c)} className="h-8 w-8">
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(c.id)}
                  disabled={deletingId === c.id}
                  className="h-8 w-8 text-destructive hover:text-destructive"
                >
                  {deletingId === c.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="pl-5">
                <span className="font-semibold">Koodka</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Code</span>
              </TableHead>
              <TableHead>
                <span className="font-semibold">Magaca</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Name</span>
              </TableHead>
              <TableHead>
                <span className="font-semibold">Dhimis</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Discount</span>
              </TableHead>
              <TableHead>
                <span className="font-semibold">Goobta</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Scope</span>
              </TableHead>
              <TableHead>
                <span className="font-semibold">Isticmaal</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Uses</span>
              </TableHead>
              <TableHead>
                <span className="font-semibold">Muddo</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Validity</span>
              </TableHead>
              <TableHead>
                <span className="font-semibold">Xaaladda</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Status</span>
              </TableHead>
              <TableHead className="text-right pr-5">
                <span className="font-semibold">Ficilada</span>
                <span className="block text-[10px] text-muted-foreground font-normal">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {codes.map((c) => {
              const active = isActiveCode(c);
              const exp = isExpired(c);
              return (
                <TableRow key={c.id} className="hover:bg-muted/50">
                  {/* Code */}
                  <TableCell className="pl-5">
                    <button
                      className="font-mono font-bold text-sm tracking-wider hover:text-primary transition-colors flex items-center gap-1.5 group"
                      onClick={() => onCopy(c.code)}
                      title="Click to copy"
                    >
                      {c.code}
                      <Copy className="h-3 w-3 opacity-0 group-hover:opacity-60 transition-opacity" />
                    </button>
                  </TableCell>

                  {/* Name + promo badge */}
                  <TableCell>
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-tight">{c.name}</p>
                      <span
                        className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                          PROMO_COLORS[c.promotionType] ?? "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {PROMO_LABELS[c.promotionType] ?? c.promotionType}
                      </span>
                    </div>
                  </TableCell>

                  {/* Discount */}
                  <TableCell>
                    <span className="font-semibold text-sm">{formatDiscount(c)}</span>
                    {c.minOrderAmount != null && (
                      <span className="block text-[11px] text-muted-foreground">
                        min ${c.minOrderAmount}
                      </span>
                    )}
                  </TableCell>

                  {/* Scope */}
                  <TableCell className="text-sm">{SCOPE_LABELS[c.scope]}</TableCell>

                  {/* Uses */}
                  <TableCell>
                    <span className="text-sm font-medium">{c.usedCount.toLocaleString()}</span>
                    <span className="text-muted-foreground text-sm">
                      {" / "}
                      {c.maxUses != null ? c.maxUses.toLocaleString() : "∞"}
                    </span>
                  </TableCell>

                  {/* Validity */}
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateRange(c)}
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge
                        className={`text-xs ${
                          active
                            ? "bg-green-100 text-green-800"
                            : exp
                            ? "bg-red-100 text-red-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {active ? "Active" : exp ? "Expired" : "Inactive"}
                      </Badge>
                      <Switch
                        checked={c.isActive}
                        onCheckedChange={() => onToggle(c)}
                        disabled={togglingId === c.id}
                      />
                    </div>
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right pr-5">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEdit(c)}
                        className="h-8 w-8"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(c.id)}
                        disabled={deletingId === c.id}
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title="Delete"
                      >
                        {deletingId === c.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
