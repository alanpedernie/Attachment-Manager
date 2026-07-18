import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Search, Eye, EyeOff, Star, Pin, Archive, Pencil,
  X, Upload, Image as ImageIcon, Loader2, ExternalLink, Zap,
} from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { authedFetch } from "@/lib/authed-fetch";

const BASE = import.meta.env.BASE_URL;

const CATEGORIES = [
  { slug: "all", so: "Dhammaan", en: "All" },
  { slug: "new_arrivals", so: "Cusub", en: "New Arrivals" },
  { slug: "popular", so: "Caan", en: "Popular" },
  { slug: "womens_fashion", so: "Xidho Dumar", en: "Women's Fashion" },
  { slug: "mens_fashion", so: "Xidho Rag", en: "Men's Fashion" },
  { slug: "shoes", so: "Kabo", en: "Shoes" },
  { slug: "bags", so: "Boogash", en: "Bags" },
  { slug: "electronics", so: "Elektiroonig", en: "Electronics" },
  { slug: "cosmetics", so: "Carfiyo", en: "Cosmetics" },
  { slug: "wedding", so: "Aroosyada", en: "Wedding" },
  { slug: "home_kitchen", so: "Guriga", en: "Home & Kitchen" },
  { slug: "wholesale", so: "Xoolo-ganacsiga", en: "Wholesale" },
];

const STATUSES = [
  { value: "available",   label: "Available",   color: "bg-green-100 text-green-800" },
  { value: "limited",     label: "Limited",     color: "bg-orange-100 text-orange-800" },
  { value: "popular",     label: "Popular",     color: "bg-amber-100 text-amber-800" },
  { value: "new_arrival", label: "New Arrival", color: "bg-blue-100 text-blue-800" },
  { value: "coming_soon", label: "Coming Soon", color: "bg-purple-100 text-purple-800" },
];

const ALL_TAGS = [
  { value: "trending",      label: "🔥 Trending" },
  { value: "best_seller",   label: "⭐ Best Seller" },
  { value: "new_arrival",   label: "🆕 New Arrival" },
  { value: "premium",       label: "💎 Premium" },
  { value: "flash_deal",    label: "⚡ Flash Deal" },
  { value: "most_ordered",  label: "❤️ Most Ordered" },
  { value: "fast_shipping", label: "🚚 Fast Shipping" },
  { value: "limited_offer", label: "🎁 Limited Offer" },
];

const TAG_COLORS: Record<string, string> = {
  trending:      "bg-orange-100 text-orange-700",
  best_seller:   "bg-amber-100 text-amber-700",
  new_arrival:   "bg-blue-100 text-blue-700",
  premium:       "bg-purple-100 text-purple-700",
  flash_deal:    "bg-red-100 text-red-700",
  most_ordered:  "bg-pink-100 text-pink-700",
  fast_shipping: "bg-green-100 text-green-700",
  limited_offer: "bg-teal-100 text-teal-700",
};

interface ProductImage {
  id: string;
  objectPath: string;
  isCover: boolean;
  displayOrder: number;
}

interface ProductCategoryRow {
  slug: string;
  isPrimary: boolean;
}

interface Product {
  id: string;
  slug: string;
  name: string;
  nameSo?: string | null;
  category: string;
  categories?: ProductCategoryRow[];
  status?: string | null;
  description?: string | null;
  descriptionSo?: string | null;
  estimatedChinaPrice?: number | null;
  estimatedSomalilandPrice?: number | null;
  estimatedShippingWeight?: number | null;
  estimatedDeliveryDays?: number | null;
  availableColors?: string[] | null;
  availableSizes?: string[] | null;
  moq?: number | null;
  tags?: string[];
  isFeatured?: boolean;
  isPinned?: boolean;
  isHidden?: boolean;
  isArchived?: boolean;
  displayOrder?: number;
  showOnHomepage?: boolean;
  homepageSection?: string | null;
  // Admin-only internal business fields
  supplierName?: string | null;
  supplierLink?: string | null;
  supplierSku?: string | null;
  supplierCost?: number | null;
  actualShippingCost?: number | null;
  platformProfit?: number | null;
  agentCommission?: number | null;
  shippingReserve?: number | null;
  internalNotes?: string | null;
  views?: number;
  coverImage?: string | null;
  images?: ProductImage[];
}

type FormData = {
  name: string;
  nameSo: string;
  categories: string[];
  primaryCategory: string;
  description: string;
  descriptionSo: string;
  estimatedChinaPrice: string;
  estimatedSomalilandPrice: string;
  estimatedShippingWeight: string;
  estimatedDeliveryDays: string;
  availableColors: string;
  availableSizes: string;
  moq: string;
  // Admin-only internal business fields
  supplierName: string;
  supplierLink: string;
  supplierSku: string;
  supplierCost: string;
  actualShippingCost: string;
  platformProfit: string;
  agentCommission: string;
  shippingReserve: string;
  internalNotes: string;
  status: string;
  tags: string[];
  isFeatured: boolean;
  isPinned: boolean;
  isHidden: boolean;
  displayOrder: string;
  showOnHomepage: boolean;
  homepageSection: string;
};

const DEFAULT_FORM: FormData = {
  name: "", nameSo: "", categories: [], primaryCategory: "", description: "", descriptionSo: "",
  estimatedChinaPrice: "", estimatedSomalilandPrice: "",
  estimatedShippingWeight: "", estimatedDeliveryDays: "",
  availableColors: "", availableSizes: "", moq: "",
  supplierName: "", supplierLink: "", supplierSku: "", supplierCost: "",
  actualShippingCost: "", platformProfit: "", agentCommission: "",
  shippingReserve: "", internalNotes: "",
  status: "available",
  tags: [], isFeatured: false, isPinned: false, isHidden: false, displayOrder: "0",
  showOnHomepage: false, homepageSection: "",
};

function productToForm(p: Product): FormData {
  return {
    name: p.name ?? "",
    nameSo: p.nameSo ?? "",
    categories: p.categories?.map(c => c.slug) ?? (p.category ? [p.category] : []),
    primaryCategory: p.categories?.find(c => c.isPrimary)?.slug ?? p.category ?? "",
    description: p.description ?? "",
    descriptionSo: p.descriptionSo ?? "",
    estimatedChinaPrice: p.estimatedChinaPrice != null ? String(p.estimatedChinaPrice) : "",
    estimatedSomalilandPrice: p.estimatedSomalilandPrice != null ? String(p.estimatedSomalilandPrice) : "",
    estimatedShippingWeight: p.estimatedShippingWeight != null ? String(p.estimatedShippingWeight) : "",
    estimatedDeliveryDays: p.estimatedDeliveryDays != null ? String(p.estimatedDeliveryDays) : "",
    availableColors: (p.availableColors ?? []).join(", "),
    availableSizes: (p.availableSizes ?? []).join(", "),
    moq: p.moq != null ? String(p.moq) : "",
    supplierName: p.supplierName ?? "",
    supplierLink: p.supplierLink ?? "",
    supplierSku: p.supplierSku ?? "",
    supplierCost: p.supplierCost != null ? String(p.supplierCost) : "",
    actualShippingCost: p.actualShippingCost != null ? String(p.actualShippingCost) : "",
    platformProfit: p.platformProfit != null ? String(p.platformProfit) : "",
    agentCommission: p.agentCommission != null ? String(p.agentCommission) : "",
    shippingReserve: p.shippingReserve != null ? String(p.shippingReserve) : "",
    internalNotes: p.internalNotes ?? "",
    status: p.status ?? "available",
    tags: p.tags ?? [],
    isFeatured: !!p.isFeatured,
    isPinned: !!p.isPinned,
    isHidden: !!p.isHidden,
    displayOrder: p.displayOrder != null ? String(p.displayOrder) : "0",
    showOnHomepage: !!p.showOnHomepage,
    homepageSection: p.homepageSection ?? "",
  };
}

function formToPayload(f: FormData) {
  return {
    name: f.name || null,
    nameSo: f.nameSo || null,
    categories: f.categories,
    primaryCategory: f.primaryCategory || f.categories[0] || null,
    category: f.primaryCategory || f.categories[0] || null,
    description: f.description || null,
    descriptionSo: f.descriptionSo || null,
    estimatedChinaPrice: f.estimatedChinaPrice ? Number(f.estimatedChinaPrice) : null,
    estimatedSomalilandPrice: f.estimatedSomalilandPrice ? Number(f.estimatedSomalilandPrice) : null,
    estimatedShippingWeight: f.estimatedShippingWeight ? Number(f.estimatedShippingWeight) : null,
    estimatedDeliveryDays: f.estimatedDeliveryDays ? Number(f.estimatedDeliveryDays) : null,
    availableColors: f.availableColors ? f.availableColors.split(",").map((s) => s.trim()).filter(Boolean) : [],
    availableSizes: f.availableSizes ? f.availableSizes.split(",").map((s) => s.trim()).filter(Boolean) : [],
    moq: f.moq ? Number(f.moq) : null,
    supplierName: f.supplierName || null,
    supplierLink: f.supplierLink || null,
    supplierSku: f.supplierSku || null,
    supplierCost: f.supplierCost ? Number(f.supplierCost) : null,
    actualShippingCost: f.actualShippingCost ? Number(f.actualShippingCost) : null,
    platformProfit: f.platformProfit ? Number(f.platformProfit) : null,
    agentCommission: f.agentCommission ? Number(f.agentCommission) : null,
    shippingReserve: f.shippingReserve ? Number(f.shippingReserve) : null,
    internalNotes: f.internalNotes || null,
    status: f.status,
    tags: f.tags,
    isFeatured: f.isFeatured,
    isPinned: f.isPinned,
    isHidden: f.isHidden,
    displayOrder: Number(f.displayOrder) || 0,
    showOnHomepage: f.showOnHomepage,
    homepageSection: f.homepageSection || null,
  };
}

const imgUrl = (path: string) =>
  path.startsWith("/objects/")
    ? `${BASE}api/gallery/image${path}`
    : path;

function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = useState(value);
  useEffect(() => { const t = setTimeout(() => setD(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return d;
}

function StatusBadge({ status }: { status?: string | null }) {
  const s = STATUSES.find((st) => st.value === status);
  return s ? (
    <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${s.color}`}>{s.label}</span>
  ) : null;
}

// ─── Category Picker ─────────────────────────────────────────────────────────
// Multi-select category picker with chips, search, and primary-star.
function CategoryPicker({
  value,
  primaryCategory,
  onChange,
}: {
  value: string[];
  primaryCategory: string;
  onChange: (cats: string[], primary: string) => void;
}) {
  const [search, setSearch] = useState("");

  const available = CATEGORIES.filter(
    (c) =>
      c.slug !== "all" &&
      !value.includes(c.slug) &&
      (c.en.toLowerCase().includes(search.toLowerCase()) ||
        c.so.toLowerCase().includes(search.toLowerCase()))
  );

  const toggle = (slug: string) => {
    if (value.includes(slug)) {
      const next = value.filter((s) => s !== slug);
      const nextPrimary = primaryCategory === slug ? (next[0] ?? "") : primaryCategory;
      onChange(next, nextPrimary);
    } else {
      const next = [...value, slug];
      const nextPrimary = primaryCategory || slug;
      onChange(next, nextPrimary);
    }
  };

  const setPrimary = (slug: string) => onChange(value, slug);

  return (
    <div className="space-y-2">
      {/* Selected chips */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((slug) => {
            const cat = CATEGORIES.find((c) => c.slug === slug);
            const isPrimary = primaryCategory === slug;
            return (
              <div
                key={slug}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border transition-colors ${
                  isPrimary
                    ? "bg-amber-50 border-amber-400 text-amber-800"
                    : "bg-gray-100 border-gray-300 text-gray-700"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPrimary(slug)}
                  title="Set as primary category"
                  className="hover:text-amber-600 transition-colors"
                >
                  {isPrimary ? "★" : "☆"}
                </button>
                <span>{cat?.so ?? slug} / {cat?.en ?? slug}</span>
                <button
                  type="button"
                  onClick={() => toggle(slug)}
                  className="hover:text-red-500 ml-0.5 transition-colors"
                  title="Remove"
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
      {value.length === 0 && (
        <p className="text-xs italic text-muted-foreground">Kuma jirto qaybta — No category selected yet</p>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Raadi qaybta / Search categories…"
          className="pl-8 text-sm h-8 rounded-full"
        />
      </div>

      {/* Available chips */}
      {available.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {available.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => toggle(cat.slug)}
              className="text-xs px-2.5 py-1 rounded-full border border-dashed border-gray-300 hover:border-[#1e2d5a] hover:bg-[#1e2d5a]/5 hover:text-[#1e2d5a] transition-colors"
            >
              + {cat.so} / {cat.en}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Quick Upload Dialog ─────────────────────────────────────────────────────
// Lets admin publish a product from images only — no name, price, or details required.
function QuickUploadDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [categories, setCategories] = useState<string[]>([]);
  const [primaryCategory, setPrimaryCategory] = useState("");
  const [showOnHomepage, setShowOnHomepage] = useState(false);
  const [homepageSection, setHomepageSection] = useState("recommended");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const addFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming).filter(f => f.type.startsWith("image/"));
    const combined = [...files, ...arr].slice(0, 20);
    setFiles(combined);
    setPreviews(combined.map(f => URL.createObjectURL(f)));
  };

  const removeFile = (i: number) => {
    const next = files.filter((_, idx) => idx !== i);
    const prev = previews.filter((_, idx) => idx !== i);
    setFiles(next);
    setPreviews(prev);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    addFiles(e.dataTransfer.files);
  };

  const handlePublish = async () => {
    if (files.length === 0) {
      return;
    }
    setUploading(true);
    try {
      // 1. Create product with no name
      setProgress("Abuuraya alaabta…");
      const createRes = await authedFetch(`${BASE}api/admin/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categories,
          primaryCategory: primaryCategory || categories[0] || "",
          showOnHomepage,
          homepageSection: showOnHomepage ? (homepageSection || "recommended") : null,
        }),
      });
      if (!createRes.ok) throw new Error("Failed to create product");
      const { product } = await createRes.json();

      // 2. Upload images in sequence (to preserve order)
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress(`Soo raraya sawirka ${i + 1} / ${files.length}…`);
        // Get upload URL
        const urlRes = await authedFetch(`${BASE}api/storage/uploads/request-url`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
        });
        if (!urlRes.ok) throw new Error(`Upload URL failed for image ${i + 1}`);
        const { uploadURL, objectPath } = await urlRes.json();

        // PUT file
        const putRes = await fetch(uploadURL, { method: "PUT", body: file });
        if (!putRes.ok) throw new Error(`Upload failed for image ${i + 1}`);

        // Register image
        const imgRes = await authedFetch(`${BASE}api/admin/products/${product.id}/images`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ objectPath, isCover: i === 0, displayOrder: i }),
        });
        if (!imgRes.ok) throw new Error(`Failed to register image ${i + 1}`);
      }

      setProgress("");
      toast.success(`Alaabta la daabacay! ${files.length} sawir / Product published with ${files.length} image${files.length > 1 ? "s" : ""}`);
      onSaved();
      handleReset();
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setUploading(false);
      setProgress("");
    }
  };

  const handleReset = () => {
    setFiles([]);
    setPreviews([]);
    setCategories([]);
    setPrimaryCategory("");
    setShowOnHomepage(false);
    setHomepageSection("recommended");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !uploading && handleReset()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Zap className="w-4 h-4 text-amber-500" />
            Daabac Degdeg / Quick Publish
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Ku dar sawirrada kaliya — Magaca, qiimaha, iyo faahfaahinta dambe ku dar.
            <br />Upload images only — name, price, and details can be added later.
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Multi-category */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold">
              Qaybaha / Categories{" "}
              <span className="text-muted-foreground font-normal text-xs">(optional — add later if unsure)</span>
            </label>
            <CategoryPicker
              value={categories}
              primaryCategory={primaryCategory}
              onChange={(cats, primary) => { setCategories(cats); setPrimaryCategory(primary); }}
            />
          </div>

          {/* Show on Homepage */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox
                id="qu-showOnHomepage"
                checked={showOnHomepage}
                onCheckedChange={(c) => setShowOnHomepage(!!c)}
              />
              <label htmlFor="qu-showOnHomepage" className="text-sm font-semibold cursor-pointer">
                🏠 Ku Muuji Bogga Hore / Show on Homepage
              </label>
            </div>
            {showOnHomepage && (
              <Select value={homepageSection} onValueChange={setHomepageSection}>
                <SelectTrigger className="h-8 text-xs bg-white">
                  <SelectValue placeholder="Select homepage section…" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recommended">⭐ Adiga Ayaa Loo Doortay / Recommended</SelectItem>
                  <SelectItem value="new_arrivals">✨ Alaab Cusub / New Arrivals</SelectItem>
                  <SelectItem value="wedding">💍 Aroos & Meher / Wedding & Bridal</SelectItem>
                  <SelectItem value="womens_fashion">👗 Xidho Dumar / Women's Fashion</SelectItem>
                  <SelectItem value="trending">🔥 Alaabta Caanka ah / Trending</SelectItem>
                  <SelectItem value="premium">💎 Xulasho Premium ah / Premium</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Drop zone */}
          <div
            ref={dropRef}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => !uploading && fileRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
              files.length > 0 ? "border-amber-400 bg-amber-50" : "border-gray-300 hover:border-gray-400 bg-gray-50"
            }`}
          >
            <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm font-semibold text-gray-700">Sawirrada halkan ku soo ridda</p>
            <p className="text-xs text-muted-foreground">Drag & drop images here, or click to select (max 20)</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && addFiles(e.target.files)}
            />
          </div>

          {/* Preview grid */}
          {previews.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {previews.map((src, i) => (
                <div key={i} className="relative group aspect-square rounded-xl overflow-hidden bg-gray-100">
                  <img src={src} alt="" className="w-full h-full object-cover" />
                  {i === 0 && (
                    <div className="absolute top-1 left-1 bg-amber-400 rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Cover
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                    disabled={uploading}
                    className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {progress && (
            <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {progress}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleReset} disabled={uploading} className="rounded-full">
            Jooji / Cancel
          </Button>
          <Button
            onClick={handlePublish}
            disabled={files.length === 0 || uploading}
            className="bg-[#1e2d5a] hover:bg-[#16234a] text-white rounded-full gap-2"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            {uploading ? "Soo raraya…" : `Daabac ${files.length > 0 ? `(${files.length})` : ""} / Publish`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Image Manager ──────────────────────────────────────────────────────────
function ImageManager({ product, onImagesChanged }: { product: Product; onImagesChanged: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [coverLoading, setCoverLoading] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      // Request upload URL
      const urlRes = await authedFetch(`${BASE}api/storage/uploads/request-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json();

      // Upload file directly
      const putRes = await fetch(uploadURL, { method: "PUT", body: file });
      if (!putRes.ok) throw new Error("Upload failed");

      // Register image
      const imgRes = await authedFetch(`${BASE}api/admin/products/${product.id}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ objectPath, isCover: (product.images?.length ?? 0) === 0, displayOrder: product.images?.length ?? 0 }),
      });
      if (!imgRes.ok) throw new Error("Failed to register image");
      toast.success("Sawirka la soo geliyay / Image uploaded");
      onImagesChanged();
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSetCover = async (imgId: string) => {
    setCoverLoading(imgId);
    try {
      const res = await authedFetch(`${BASE}api/admin/products/${product.id}/images/${imgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCover: true }),
      });
      if (!res.ok) throw new Error("Failed");
      toast.success("Cover image updated");
      onImagesChanged();
    } catch {
      toast.error("Khalad / Error");
    } finally {
      setCoverLoading(null);
    }
  };

  const handleDelete = async (imgId: string) => {
    try {
      const res = await authedFetch(`${BASE}api/admin/products/${product.id}/images/${imgId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast.success("Sawirka la tirtiray / Image deleted");
      onImagesChanged();
    } catch {
      toast.error("Khalad / Error");
    }
  };

  const images = [...(product.images ?? [])].sort((a, b) => {
    if (a.isCover) return -1;
    if (b.isCover) return 1;
    return a.displayOrder - b.displayOrder;
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="font-semibold">Sawirrada / Images</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full text-xs gap-1"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
          {uploading ? "Soo raraya…" : "Sawir ku dar / Upload"}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }}
        />
      </div>
      {images.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">Sawir ma jiro / No images yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {images.map((img) => (
            <div key={img.id} className="relative group">
              <div className={`aspect-square rounded-lg overflow-hidden border-2 ${img.isCover ? "border-amber-400" : "border-gray-200"}`}>
                <img src={imgUrl(img.objectPath)} alt="" className="w-full h-full object-cover" />
                {img.isCover && (
                  <div className="absolute top-1 left-1 bg-amber-400 rounded-full p-0.5">
                    <Star className="w-2.5 h-2.5 text-white fill-white" />
                  </div>
                )}
              </div>
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-1">
                {!img.isCover && (
                  <button
                    type="button"
                    className="bg-amber-500 text-white rounded-full p-1 text-xs"
                    title="Set as cover"
                    onClick={() => handleSetCover(img.id)}
                    disabled={coverLoading === img.id}
                  >
                    {coverLoading === img.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Star className="w-3 h-3" />}
                  </button>
                )}
                <button
                  type="button"
                  className="bg-red-500 text-white rounded-full p-1"
                  onClick={() => handleDelete(img.id)}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Product Form Dialog ─────────────────────────────────────────────────────
function ProductDialog({
  open, onClose, editProduct, onSaved,
}: {
  open: boolean;
  onClose: () => void;
  editProduct: Product | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormData>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) setForm(editProduct ? productToForm(editProduct) : DEFAULT_FORM);
  }, [open, editProduct]);

  const set = useCallback(<K extends keyof FormData>(k: K, v: FormData[K]) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  }, []);

  const handleTagToggle = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // categories is now optional — image-first products can be created without a category
    // (no validation needed here)
    setSaving(true);
    try {
      const url = editProduct
        ? `${BASE}api/admin/products/${editProduct.id}`
        : `${BASE}api/admin/products`;
      const method = editProduct ? "PATCH" : "POST";
      const res = await authedFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToPayload(form)),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to save");
      }
      toast.success(editProduct ? "Alaabta la cusboonaysiiyay / Product updated" : "Alaab cusub la abuuray / Product created");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      onSaved();
    } catch (e: any) {
      toast.error(e.message ?? "Error saving product");
    } finally {
      setSaving(false);
    }
  };

  const handleImagesChanged = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-products"] });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editProduct ? "Alaabta Wax ka beddel / Edit Product" : "Alaab Cusub / New Product"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Basic info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Magaca / Name <span className="text-muted-foreground text-xs">(optional — can be added later)</span></Label>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Product name (English)" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Magaca Soomaali / Somali Name</Label>
              <Input value={form.nameSo} onChange={(e) => set("nameSo", e.target.value)} placeholder="Magaca Soomaaliga" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>
                Qaybaha / Categories{" "}
                <span className="text-muted-foreground text-xs font-normal">(★ = primary for breadcrumbs)</span>
              </Label>
              <CategoryPicker
                value={form.categories}
                primaryCategory={form.primaryCategory}
                onChange={(cats, primary) => setForm(prev => ({ ...prev, categories: cats, primaryCategory: primary }))}
              />
            </div>
          </div>

          {/* Descriptions */}
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Sharaxaadda Soomaali / Somali Description</Label>
              <Textarea rows={3} value={form.descriptionSo} onChange={(e) => set("descriptionSo", e.target.value)} placeholder="Sharaxaad Soomaaliga ah…" />
            </div>
            <div className="space-y-1">
              <Label>Description (English)</Label>
              <Textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Product description…" />
            </div>
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Qiimaha / Price ($)</Label>
              <Input type="number" step="0.01" value={form.estimatedChinaPrice} onChange={(e) => set("estimatedChinaPrice", e.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <Label>Qiimaha SL / SL Price ($)</Label>
              <Input type="number" step="0.01" value={form.estimatedSomalilandPrice} onChange={(e) => set("estimatedSomalilandPrice", e.target.value)} placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <Label>Miisaanka / Weight (kg)</Label>
              <Input type="number" step="0.1" value={form.estimatedShippingWeight} onChange={(e) => set("estimatedShippingWeight", e.target.value)} placeholder="0.0" />
            </div>
            <div className="space-y-1">
              <Label>Gaarsiinta / Delivery (days)</Label>
              <Input type="number" value={form.estimatedDeliveryDays} onChange={(e) => set("estimatedDeliveryDays", e.target.value)} placeholder="14" />
            </div>
          </div>

          {/* Colors, sizes, moq */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Midabada / Colors</Label>
              <Input value={form.availableColors} onChange={(e) => set("availableColors", e.target.value)} placeholder="e.g. Red, Blue, White" />
              <p className="text-xs text-muted-foreground">Kala sooc comma-ka / Separate with commas</p>
            </div>
            <div className="space-y-1">
              <Label>Cabbirka / Sizes</Label>
              <Input value={form.availableSizes} onChange={(e) => set("availableSizes", e.target.value)} placeholder="e.g. S, M, L, XL" />
              <p className="text-xs text-muted-foreground">Kala sooc comma-ka / Separate with commas</p>
            </div>
            <div className="space-y-1">
              <Label>Min Order (MOQ)</Label>
              <Input type="number" value={form.moq} onChange={(e) => set("moq", e.target.value)} placeholder="1" />
            </div>
          </div>

          {/* Admin Only — Internal Business Information */}
          <div className="border-2 border-amber-300 rounded-xl p-4 space-y-4 bg-amber-50">
            <div>
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wide">⚠ Admin Only — Internal Business Information</p>
              <p className="text-xs text-amber-600 mt-0.5">Never visible to customers, agents, or public APIs</p>
            </div>

            {/* Supplier details */}
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Supplier</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-amber-900">Supplier Name</Label>
                  <Input value={form.supplierName} onChange={(e) => set("supplierName", e.target.value)} placeholder="Supplier name" className="bg-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-amber-900">Supplier SKU</Label>
                  <Input value={form.supplierSku} onChange={(e) => set("supplierSku", e.target.value)} placeholder="SKU / Item no." className="bg-white" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-amber-900">Supplier Link</Label>
                <Input value={form.supplierLink} onChange={(e) => set("supplierLink", e.target.value)} placeholder="https://supplier.com/product/..." className="bg-white" />
              </div>
            </div>

            {/* Financials */}
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Financials</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-amber-900">Supplier Cost ($)</Label>
                  <Input type="number" step="0.01" value={form.supplierCost} onChange={(e) => set("supplierCost", e.target.value)} placeholder="0.00" className="bg-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-amber-900">Actual Shipping Cost ($)</Label>
                  <Input type="number" step="0.01" value={form.actualShippingCost} onChange={(e) => set("actualShippingCost", e.target.value)} placeholder="0.00" className="bg-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-amber-900">Platform Profit ($)</Label>
                  <Input type="number" step="0.01" value={form.platformProfit} onChange={(e) => set("platformProfit", e.target.value)} placeholder="0.00" className="bg-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-amber-900">Agent Commission ($)</Label>
                  <Input type="number" step="0.01" value={form.agentCommission} onChange={(e) => set("agentCommission", e.target.value)} placeholder="0.00" className="bg-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-amber-900">Shipping Reserve ($)</Label>
                  <Input type="number" step="0.01" value={form.shippingReserve} onChange={(e) => set("shippingReserve", e.target.value)} placeholder="0.00" className="bg-white" />
                </div>
              </div>
            </div>

            {/* Internal Notes */}
            <div className="space-y-1">
              <Label className="text-amber-900">Internal Notes</Label>
              <Textarea
                rows={3}
                value={form.internalNotes}
                onChange={(e) => set("internalNotes", e.target.value)}
                placeholder="Internal notes, sourcing details, quality observations…"
                className="bg-white"
              />
            </div>
          </div>

          {/* Merchandising */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Merchandising</p>

            <div className="space-y-1">
              <Label>Xaaladda / Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tags</Label>
              <div className="grid grid-cols-2 gap-2">
                {ALL_TAGS.map((tag) => (
                  <div key={tag.value} className="flex items-center gap-2">
                    <Checkbox
                      id={`tag-${tag.value}`}
                      checked={form.tags.includes(tag.value)}
                      onCheckedChange={() => handleTagToggle(tag.value)}
                    />
                    <label htmlFor={`tag-${tag.value}`} className="text-sm cursor-pointer">{tag.label}</label>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex items-center gap-2">
                <Checkbox id="isFeatured" checked={form.isFeatured} onCheckedChange={(c) => set("isFeatured", !!c)} />
                <label htmlFor="isFeatured" className="text-sm">⭐ Featured</label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="isPinned" checked={form.isPinned} onCheckedChange={(c) => set("isPinned", !!c)} />
                <label htmlFor="isPinned" className="text-sm">📌 Pinned</label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="isHidden" checked={form.isHidden} onCheckedChange={(c) => set("isHidden", !!c)} />
                <label htmlFor="isHidden" className="text-sm">👁 Hidden</label>
              </div>
            </div>

            {/* Homepage placement */}
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="showOnHomepage"
                  checked={form.showOnHomepage}
                  onCheckedChange={(c) => set("showOnHomepage", !!c)}
                />
                <label htmlFor="showOnHomepage" className="text-sm font-semibold cursor-pointer">
                  🏠 Ku Muuji Bogga Hore / Show on Homepage
                </label>
              </div>
              {form.showOnHomepage && (
                <div className="flex items-center gap-2">
                  <Label className="text-xs whitespace-nowrap">Section / Qaybta:</Label>
                  <Select value={form.homepageSection} onValueChange={(v) => set("homepageSection", v)}>
                    <SelectTrigger className="h-8 text-xs bg-white flex-1">
                      <SelectValue placeholder="Choose section…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recommended">⭐ Adiga Ayaa Loo Doortay / Recommended</SelectItem>
                      <SelectItem value="new_arrivals">✨ Alaab Cusub / New Arrivals</SelectItem>
                      <SelectItem value="wedding">💍 Aroos & Meher / Wedding & Bridal</SelectItem>
                      <SelectItem value="womens_fashion">👗 Xidho Dumar / Women's Fashion</SelectItem>
                      <SelectItem value="trending">🔥 Alaabta Caanka ah / Trending</SelectItem>
                      <SelectItem value="premium">💎 Xulasho Premium ah / Premium</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-1 max-w-xs">
              <Label>Display Order</Label>
              <Input type="number" value={form.displayOrder} onChange={(e) => set("displayOrder", e.target.value)} placeholder="0" />
            </div>
          </div>

          {/* Image manager (edit only) */}
          {editProduct && (
            <ImageManager product={editProduct} onImagesChanged={handleImagesChanged} />
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-full">
              Jooji / Cancel
            </Button>
            <Button type="submit" className="bg-black hover:bg-gray-900 text-white rounded-full" disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editProduct ? "Kaydi isbedelka / Save Changes" : "Abuur / Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [quickUploadOpen, setQuickUploadOpen] = useState(false);
  const debouncedSearch = useDebounce(searchInput, 300);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["admin-products", debouncedSearch, categoryFilter, statusFilter, showArchived],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (showArchived) params.set("archived", "true");
      const res = await authedFetch(`${BASE}api/admin/products?${params}`);
      if (!res.ok) throw new Error("Failed to load products");
      const json = await res.json();
      return json.products ?? json ?? [];
    },
    staleTime: 30 * 1000,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, field, value }: { id: string; field: string; value: boolean }) => {
      const res = await authedFetch(`${BASE}api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
    onError: () => toast.error("Khalad / Error"),
  });

  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await authedFetch(`${BASE}api/admin/products/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      toast.success("Alaabta la kaydiyay / Product archived");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: () => toast.error("Khalad / Error"),
  });

  const handleEdit = (p: Product) => { setEditProduct(p); setDialogOpen(true); };
  const handleNew = () => { setEditProduct(null); setDialogOpen(true); };
  const handleClose = () => { setDialogOpen(false); setEditProduct(null); };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Alaabta</h1>
          <p className="text-sm text-muted-foreground">Products</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setQuickUploadOpen(true)}
            className="bg-[#1e2d5a] hover:bg-[#16234a] text-white rounded-full gap-1.5"
          >
            <Zap className="w-4 h-4" />
            <span className="hidden sm:inline">Daabac Degdeg / Quick Upload</span>
            <span className="sm:hidden">Quick</span>
          </Button>
          <Button onClick={handleNew} className="bg-black hover:bg-gray-900 text-white rounded-full gap-2">
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Alaab Cusub / New Product</span>
            <span className="sm:hidden">New</span>
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9 rounded-full"
            placeholder="Raadi / Search…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-40 rounded-full">
            <SelectValue placeholder="Qaybta" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.slug} value={c.slug}>{c.en}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 rounded-full">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Switch id="archived" checked={showArchived} onCheckedChange={setShowArchived} />
          <label htmlFor="archived" className="text-sm whitespace-nowrap">Show Archived</label>
        </div>
      </div>

      {/* Table (desktop) */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="font-semibold">Alaab ma jiro / No products found</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-14">Cover</TableHead>
                  <TableHead>Magac / Name</TableHead>
                  <TableHead>Qaybta</TableHead>
                  <TableHead>Xaaladda</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Qiimaha</TableHead>
                  <TableHead>👁 Views</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {products.map((p) => (
                    <motion.tr
                      key={p.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-b hover:bg-gray-50 transition-colors"
                    >
                      <TableCell>
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                          {p.coverImage ? (
                            <img src={imgUrl(p.coverImage)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon className="w-4 h-4 text-gray-400" />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          {p.name ? (
                            <p className="font-semibold text-sm">{p.name}</p>
                          ) : p.nameSo ? (
                            <p className="font-semibold text-sm">{p.nameSo}</p>
                          ) : (
                            <p className="text-sm italic text-muted-foreground">Alaab Cusub / New Arrival</p>
                          )}
                          {p.name && p.nameSo && <p className="text-xs text-muted-foreground">{p.nameSo}</p>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs bg-gray-100 rounded-full px-2 py-0.5">
                          {p.categories && p.categories.length > 0 ? (
                            <span className="flex items-center gap-1 flex-wrap">
                              {p.categories.map(c => {
                                const cat = CATEGORIES.find(x => x.slug === c.slug);
                                return (
                                  <span key={c.slug} className={`text-xs px-1.5 py-0.5 rounded-full ${c.isPrimary ? "bg-amber-100 text-amber-800 font-semibold" : "bg-gray-100 text-gray-600"}`}>
                                    {cat?.en ?? c.slug}
                                  </span>
                                );
                              })}
                            </span>
                          ) : (
                            <span className="text-muted-foreground italic text-xs">No category</span>
                          )}
                        </span>
                      </TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {(p.tags ?? []).slice(0, 2).map((tag) => (
                            <span key={tag} className={`text-xs rounded-full px-2 py-0.5 font-medium ${TAG_COLORS[tag] ?? "bg-gray-100 text-gray-700"}`}>
                              {tag.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {p.estimatedChinaPrice != null && (
                          <span className="text-sm font-bold text-amber-600">${p.estimatedChinaPrice} CN</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">{p.views ?? 0}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost" size="sm"
                            title="Featured"
                            className={`h-8 w-8 p-0 ${p.isFeatured ? "text-amber-500" : "text-gray-400"}`}
                            onClick={() => toggleMutation.mutate({ id: p.id, field: "isFeatured", value: !p.isFeatured })}
                          >
                            <Star className={`w-4 h-4 ${p.isFeatured ? "fill-amber-500" : ""}`} />
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            title="Pinned"
                            className={`h-8 w-8 p-0 ${p.isPinned ? "text-blue-500" : "text-gray-400"}`}
                            onClick={() => toggleMutation.mutate({ id: p.id, field: "isPinned", value: !p.isPinned })}
                          >
                            <Pin className={`w-4 h-4 ${p.isPinned ? "fill-blue-500" : ""}`} />
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            title="Hidden"
                            className={`h-8 w-8 p-0 ${p.isHidden ? "text-red-500" : "text-gray-400"}`}
                            onClick={() => toggleMutation.mutate({ id: p.id, field: "isHidden", value: !p.isHidden })}
                          >
                            {p.isHidden ? <EyeOff className="w-4 h-4 fill-red-100" /> : <Eye className="w-4 h-4" />}
                          </Button>
                          <Link href={`/gallery/${p.slug}${p.isHidden || p.isArchived ? "?preview=1" : ""}`} target="_blank">
                            <Button
                              variant="ghost" size="sm"
                              title="Preview product page"
                              className="h-8 w-8 p-0 text-blue-500 hover:text-blue-700"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="ghost" size="sm"
                            title="Edit"
                            className="h-8 w-8 p-0 text-gray-600"
                            onClick={() => handleEdit(p)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            title="Archive"
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-600"
                            onClick={() => archiveMutation.mutate(p.id)}
                          >
                            <Archive className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <div key={p.id} className="border rounded-xl p-3 space-y-2">
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                    {p.coverImage ? (
                      <img src={imgUrl(p.coverImage)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 text-gray-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    {p.name ? (
                      <p className="font-semibold text-sm line-clamp-1">{p.name}</p>
                    ) : p.nameSo ? (
                      <p className="font-semibold text-sm line-clamp-1">{p.nameSo}</p>
                    ) : (
                      <p className="text-sm italic text-muted-foreground">Alaab Cusub / New Arrival</p>
                    )}
                    {p.name && p.nameSo && <p className="text-xs text-muted-foreground">{p.nameSo}</p>}
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <StatusBadge status={p.status} />
                      {p.estimatedChinaPrice != null && (
                        <span className="text-xs font-bold text-amber-600">${p.estimatedChinaPrice}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1 pt-1 border-t">
                  <Link href={`/gallery/${p.slug}${p.isHidden || p.isArchived ? "?preview=1" : ""}`} target="_blank">
                    <Button variant="ghost" size="sm" title="Preview product page" className="h-8 w-8 p-0 text-blue-500 hover:text-blue-700">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" className={`h-8 w-8 p-0 ${p.isFeatured ? "text-amber-500" : "text-gray-400"}`}
                    onClick={() => toggleMutation.mutate({ id: p.id, field: "isFeatured", value: !p.isFeatured })}>
                    <Star className={`w-4 h-4 ${p.isFeatured ? "fill-amber-500" : ""}`} />
                  </Button>
                  <Button variant="ghost" size="sm" className={`h-8 w-8 p-0 ${p.isPinned ? "text-blue-500" : "text-gray-400"}`}
                    onClick={() => toggleMutation.mutate({ id: p.id, field: "isPinned", value: !p.isPinned })}>
                    <Pin className={`w-4 h-4 ${p.isPinned ? "fill-blue-500" : ""}`} />
                  </Button>
                  <Button variant="ghost" size="sm" className={`h-8 w-8 p-0 ${p.isHidden ? "text-red-500" : "text-gray-400"}`}
                    onClick={() => toggleMutation.mutate({ id: p.id, field: "isHidden", value: !p.isHidden })}>
                    {p.isHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-gray-600"
                    onClick={() => handleEdit(p)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-red-400 hover:text-red-600"
                    onClick={() => archiveMutation.mutate(p.id)}>
                    <Archive className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Detail edit dialog */}
      <ProductDialog
        open={dialogOpen}
        onClose={handleClose}
        editProduct={editProduct}
        onSaved={handleClose}
      />

      {/* Quick upload dialog */}
      <QuickUploadDialog
        open={quickUploadOpen}
        onClose={() => setQuickUploadOpen(false)}
        onSaved={() => {
          setQuickUploadOpen(false);
          queryClient.invalidateQueries({ queryKey: ["admin-products"] });
        }}
      />
    </div>
  );
}
