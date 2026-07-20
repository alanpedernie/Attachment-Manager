import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ShoppingBag, Search, X, Camera, Upload, MessageCircle, Loader2, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { authedFetch } from "@/lib/authed-fetch";
import { useAuth } from "@/hooks/useAuth";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useRequestUploadUrl } from "@workspace/api-client-react";
import { supabase } from "@/lib/supabase";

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

const TAG_BADGES: Record<string, { emoji: string; label: string; color: string }> = {
  trending:      { emoji: "🔥", label: "Trending",      color: "bg-orange-500 text-white" },
  best_seller:   { emoji: "⭐", label: "Best Seller",   color: "bg-amber-500 text-white" },
  new_arrival:   { emoji: "🆕", label: "New Arrival",   color: "bg-blue-500 text-white" },
  premium:       { emoji: "💎", label: "Premium",       color: "bg-purple-600 text-white" },
  flash_deal:    { emoji: "⚡", label: "Flash Deal",    color: "bg-red-500 text-white" },
  most_ordered:  { emoji: "❤️", label: "Most Ordered",  color: "bg-pink-500 text-white" },
  fast_shipping: { emoji: "🚚", label: "Fast Shipping", color: "bg-green-500 text-white" },
  limited_offer: { emoji: "🎁", label: "Limited Offer", color: "bg-teal-500 text-white" },
};

interface Banner {
  id: string;
  emoji: string;
  title: string;
  badgeColor: string;
  endDate?: string | null;
  isActive: boolean;
}

interface Product {
  id: string;
  slug: string;
  name: string;
  nameSo?: string | null;
  coverImage?: string | null;
  price?: number | null;
  tags?: string[];
  isFavorited?: boolean;
}

const imgUrl = (path: string) =>
  path.startsWith("/objects/")
    ? `${import.meta.env.BASE_URL}api/gallery/image${path}`
    : path;

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="w-full aspect-[3/4] rounded-2xl" />
      <Skeleton className="h-4 w-3/4 rounded" />
      <Skeleton className="h-3 w-1/2 rounded" />
      <Skeleton className="h-4 w-1/3 rounded" />
    </div>
  );
}

function ProductCard({
  product,
  onFavoriteToggle,
}: {
  product: Product;
  onFavoriteToggle: (id: string, current: boolean) => void;
}) {
  const primaryTag = product.tags?.[0];
  const badge = primaryTag ? TAG_BADGES[primaryTag] : null;
  const displayName = product.name?.trim() || null;
  const hasPrice = product.price != null && Number(product.price) > 0;

  return (
    <motion.div
      className="relative group cursor-pointer"
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.2 }}
    >
      <div className="relative overflow-hidden rounded-2xl aspect-[3/4] bg-white border border-gray-100">
        {product.coverImage ? (
          <Link href={`/gallery/${product.slug}`}>
            <img
              src={imgUrl(product.coverImage)}
              alt={displayName ?? "Alaab Cusub"}
              className="w-full h-full object-contain transition-opacity duration-200 group-hover:opacity-90"
              loading="lazy"
            />
          </Link>
        ) : (
          <Link href={`/gallery/${product.slug}`}>
            <div className="w-full h-full flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 to-amber-100">
              <span className="text-amber-800 font-bold text-center text-sm leading-snug">
                {displayName ?? "Alaab Cusub"}
              </span>
            </div>
          </Link>
        )}

        {/* Tag badge top-left */}
        {badge && (
          <div
            className={`absolute top-2 left-2 ${badge.color} text-xs font-bold uppercase rounded-full px-2 py-0.5 flex items-center gap-1 pointer-events-none`}
          >
            <span>{badge.emoji}</span>
            <span>{badge.label}</span>
          </div>
        )}

        {/* Heart top-right */}
        <button
          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center shadow-sm transition-transform hover:scale-110"
          onClick={(e) => {
            e.preventDefault();
            onFavoriteToggle(product.id, !!product.isFavorited);
          }}
        >
          <Heart
            className={`w-4 h-4 ${product.isFavorited ? "fill-red-500 text-red-500" : "text-gray-500"}`}
          />
        </button>
      </div>

      <Link href={`/gallery/${product.slug}`}>
        <div className="mt-2 px-0.5">
          {displayName ? (
            <p className="font-semibold text-sm leading-snug line-clamp-1">{displayName}</p>
          ) : (
            <p className="text-sm leading-snug line-clamp-1 italic text-muted-foreground">
              Alaab Cusub / New Arrival
            </p>
          )}
          {displayName && product.nameSo && (
            <p className="text-xs text-muted-foreground line-clamp-1">{product.nameSo}</p>
          )}
          {hasPrice ? (
            <p className="text-sm font-bold text-amber-600 mt-0.5">
              ${Number(product.price).toFixed(2)}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground mt-0.5 italic">Qiimaha Weydii</p>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

export default function GalleryPage() {
  usePageMeta({ title: "Suuqa / Gallery — Browse Products", description: "Browse our curated gallery of products sourced internationally — electronics, fashion, homeware and more. Order and receive in Somaliland.", path: "/gallery" });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [loginPrompt, setLoginPrompt] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [offset, setOffset] = useState(0);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const debouncedSearch = useDebounce(searchInput, 300);
  const categoryRef = useRef<HTMLDivElement>(null);

  // ── Inline upload dialog ──────────────────────────────────────────────────
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploadSubmitting, setUploadSubmitting] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const uploadFileRef = useRef<HTMLInputElement>(null);
  const requestUploadUrl = useRequestUploadUrl();

  function inferContentType(filename: string): string {
    const ext = filename.split(".").pop()?.toLowerCase() ?? "";
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
    if (ext === "png") return "image/png";
    if (ext === "webp") return "image/webp";
    if (ext === "heic" || ext === "heif") return "image/jpeg";
    return "image/jpeg";
  }

  const handleUploadSubmit = async () => {
    if (!user) { setUploadOpen(false); setLoginPrompt(true); return; }
    if (uploadFiles.length === 0) { toast.error("Sawir ugu yaraan hal soo geli (Upload at least one image)"); return; }
    setUploadSubmitting(true);
    const objectPaths: string[] = [];
    for (let i = 0; i < uploadFiles.length; i++) {
      const file = uploadFiles[i];
      const contentType = file.type || inferContentType(file.name);
      try {
        const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
          data: { name: file.name, size: file.size, contentType },
        });
        const r = await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": contentType }, body: file });
        if (!r.ok) throw new Error(`Upload failed (${r.status})`);
        objectPaths.push(objectPath);
      } catch (e: any) {
        toast.error(`Sawirka ${i + 1} la soo gelin kari waayay — ${e.message}`);
        setUploadSubmitting(false);
        return;
      }
    }
    try {
      const { data: sessionData } = await (await import("@/lib/supabase")).supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch(`${import.meta.env.BASE_URL}api/orders/image-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ customerNotes: uploadNotes || undefined, objectPaths }),
      });
      if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
      setUploadDone(true);
    } catch (e: any) {
      toast.error(`Dalabka guul-darraystay: ${e.message}`);
    } finally {
      setUploadSubmitting(false);
    }
  };

  function openUpload() {
    if (!user) { setLoginPrompt(true); return; }
    setUploadFiles([]);
    setUploadNotes("");
    setUploadDone(false);
    setUploadOpen(true);
  }

  // Reset pagination when filters change
  useEffect(() => {
    setOffset(0);
    setAllProducts([]);
  }, [activeCategory, debouncedSearch]);

  // Banners
  const { data: banners = [] } = useQuery<Banner[]>({
    queryKey: ["banners"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/banners`);
      if (!res.ok) return [];
      const json = await res.json();
      return json.banners ?? json ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const activeBanners = banners.filter((b) => {
    if (!b.isActive) return false;
    if (b.endDate && new Date(b.endDate) < new Date()) return false;
    return true;
  });

  // Products
  const {
    data: productsData,
    isLoading,
    isFetching,
  } = useQuery<{ products: Product[]; total: number }>({
    queryKey: ["gallery", activeCategory, debouncedSearch, offset],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "40", offset: String(offset) });
      if (activeCategory !== "all") params.set("category", activeCategory);
      if (debouncedSearch) params.set("q", debouncedSearch);
      const res = await fetch(`${import.meta.env.BASE_URL}api/gallery?${params}`);
      if (!res.ok) throw new Error("Failed to load products");
      const json = await res.json();
      return { products: json.products ?? json ?? [], total: json.total ?? 0 };
    },
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (productsData?.products) {
      if (offset === 0) {
        setAllProducts(productsData.products);
      } else {
        setAllProducts((prev) => [...prev, ...productsData.products]);
      }
    }
  }, [productsData, offset]);

  const favoriteMutation = useMutation({
    mutationFn: async ({ id, isFavorited }: { id: string; isFavorited: boolean }) => {
      const method = isFavorited ? "DELETE" : "POST";
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/gallery/${id}/favorite`, {
        method,
      });
      if (!res.ok) throw new Error("Failed");
      return { id, nowFavorited: !isFavorited };
    },
    onSuccess: ({ id, nowFavorited }) => {
      setAllProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, isFavorited: nowFavorited } : p))
      );
      queryClient.invalidateQueries({ queryKey: ["gallery"] });
    },
    onError: () => toast.error("Khalad ayaa dhacay / Something went wrong"),
  });

  // Task #53: show modal instead of hard redirect
  const handleFavoriteToggle = useCallback(
    (id: string, current: boolean) => {
      if (!user) {
        setLoginPrompt(true);
        return;
      }
      favoriteMutation.mutate({ id, isFavorited: current });
    },
    [user, favoriteMutation]
  );

  const hasMore = allProducts.length < (productsData?.total ?? 0);

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Promo banner strip */}
      {activeBanners.length > 0 && (
        <div className="w-full overflow-x-auto scrollbar-hide py-2 px-3 bg-black">
          <div className="flex gap-2 w-max">
            {activeBanners.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white text-xs font-semibold whitespace-nowrap flex-shrink-0"
                style={{ backgroundColor: b.badgeColor || "#d97706" }}
              >
                {b.emoji && <span>{b.emoji}</span>}
                <span>{b.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sticky category tabs + search */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-md border-b">
        <div ref={categoryRef} className="overflow-x-auto scrollbar-hide py-2 px-3">
          <div className="flex gap-2 w-max">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.slug}
                onClick={() => setActiveCategory(cat.slug)}
                className={`flex flex-col items-center px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 flex-shrink-0 ${
                  activeCategory === cat.slug
                    ? "bg-black text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <span className="font-bold">{cat.so}</span>
                <span className="text-[10px] opacity-70">{cat.en}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="px-3 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              className="pl-9 pr-9 rounded-full bg-gray-100 border-0 focus-visible:ring-1 focus-visible:ring-amber-600"
              placeholder="Raadi alaab… / Search products…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2"
                onClick={() => setSearchInput("")}
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fallback callout — shown below the filter bar */}
      <div className="px-3 pt-3 pb-1">
        <div className="flex flex-col sm:flex-row items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 px-4 py-3">
          <div className="flex-1 min-w-0 text-center sm:text-left">
            <p className="text-sm font-bold text-amber-900 dark:text-amber-200 leading-snug">
              Ma heli karin waxa aad raadiso? — Can't find what you need?
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
              Sawir alaabta u dir ama noogu soo dir WhatsApp — Upload a product image or send it to us on WhatsApp.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button size="sm" variant="outline" className="gap-1.5 border-amber-400 text-amber-900 hover:bg-amber-100 dark:text-amber-200 dark:border-amber-700 dark:hover:bg-amber-900/30 text-xs" onClick={openUpload}>
              <Upload className="h-3.5 w-3.5" />
              Upload Image
            </Button>
            <Button asChild size="sm" className="gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs">
              <a
                href="https://wa.me/252633873279?text=Salaan%21%20Alaab%20ayaan%20rabo%20oo%20ma%20helin%20gallerida.%20/%20Hello%21%20I%20am%20looking%20for%20a%20product%20I%20could%20not%20find%20in%20the%20gallery."
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* Product grid */}
      <div className="px-3 pt-4">
        {isLoading && offset === 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : allProducts.length === 0 ? (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-24 gap-4 text-center"
            >
              <ShoppingBag className="w-16 h-16 text-gray-300" />
              <div>
                <p className="font-bold text-lg text-gray-700">Alaab la heli karo maahan</p>
                <p className="text-sm text-muted-foreground">No products available</p>
              </div>
            </motion.div>
          </AnimatePresence>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              <AnimatePresence>
                {allProducts.map((product, i) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(i * 0.03, 0.3) }}
                  >
                    <ProductCard product={product} onFavoriteToggle={handleFavoriteToggle} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {hasMore && (
              <div className="flex justify-center mt-8">
                <Button
                  variant="outline"
                  className="rounded-full px-8 border-2 border-black font-bold"
                  onClick={() => setOffset((prev) => prev + 40)}
                  disabled={isFetching}
                >
                  {isFetching ? "Soo raraya… / Loading…" : "Wax badan / Load more"}
                </Button>
              </div>
            )}
          </>
        )}

        {/* Task #49 (C): Can't find what you need? Fallback callout */}
        <div className="mt-10 mb-4 bg-[#1e2d5a]/5 border border-[#1e2d5a]/20 rounded-2xl px-5 py-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1">
            <p className="font-bold text-[#1e2d5a] text-sm">
              Alaabta aad raadineyso ma heshay? / Can't find what you need?
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Soo geli sawirka alaabta oo aan kuu raadsanno — ama nala xiriir WhatsApp si degdeg ah.
            </p>
            <p className="text-xs text-muted-foreground">
              Upload a product image and we'll source it for you, or contact us on WhatsApp.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 flex-shrink-0 w-full sm:w-auto">
            <Button
              size="sm"
              variant="outline"
              className="rounded-full border-[#1e2d5a]/40 text-[#1e2d5a] w-full sm:w-auto gap-1.5"
              onClick={openUpload}
            >
              <Camera className="w-3.5 h-3.5" />
              Upload Image
            </Button>
            <a
              href={`https://wa.me/252639231506?text=${encodeURIComponent(
                "Salaan! Alaab ayaan raadinayaa oo aan halkan ku heli waayay."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                size="sm"
                className="rounded-full bg-[#25D366] hover:bg-[#1ebe5c] text-white w-full sm:w-auto gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </div>

      {/* Task #53: Login prompt modal */}
      <Dialog open={loginPrompt} onOpenChange={setLoginPrompt}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Kaydi Alaabta / Save Product
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Gal ama akoon samee si aad u kaydsato alaabaha aad jeceshahay oo marka xigta aad si
              fudud u hesho.
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground -mt-2">
            Log in or create a free account to save products and view them later.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button
              className="w-full rounded-full"
              onClick={() => navigate("/login?next=/gallery")}
            >
              Gal / Log In
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-full"
              onClick={() => navigate("/register?next=/gallery")}
            >
              Samee Akoon / Create Account
            </Button>
            <button
              className="text-xs text-muted-foreground mt-1 hover:text-foreground transition-colors"
              onClick={() => setLoginPrompt(false)}
            >
              Ka bax / Cancel
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Inline image upload dialog ─────────────────────────────────────── */}
      <Dialog open={uploadOpen} onOpenChange={(o) => { setUploadOpen(o); if (!o) { setUploadFiles([]); setUploadNotes(""); setUploadDone(false); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Sawir Soo Geli — Upload a Product Image</DialogTitle>
            <DialogDescription>
              Sawirka alaabta aad rabto soo geli. Waxaan kuu raadsanaa — Upload an image of the product you want and we'll source it for you.
            </DialogDescription>
          </DialogHeader>

          {uploadDone ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-7 h-7 text-emerald-600">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-bold text-lg">La helay! / Request Received</p>
              <p className="text-sm text-muted-foreground">Waxaan kula soo xiriirnaa si dhakhso ah. We'll be in touch shortly.</p>
              <Button className="w-full mt-2 rounded-full" onClick={() => setUploadOpen(false)}>
                Xidh / Close
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Image picker */}
              <div>
                <input
                  ref={uploadFileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (!e.target.files) return;
                    const newFiles = Array.from(e.target.files);
                    if (uploadFiles.length + newFiles.length > 5) {
                      toast.error("5 sawir ugu badan (Max 5 images)"); return;
                    }
                    setUploadFiles(prev => [...prev, ...newFiles]);
                  }}
                />
                <div
                  className="border-2 border-dashed border-muted rounded-xl p-6 text-center cursor-pointer hover:border-primary/60 hover:bg-muted/10 transition-colors"
                  onClick={() => uploadFileRef.current?.click()}
                >
                  <ImagePlus className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-medium">Sawir dhejiso ama halkaan taabo</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Click to browse or drag & drop (max 5)</p>
                </div>
                {uploadFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {uploadFiles.map((f, i) => (
                      <div key={i} className="relative group">
                        <img
                          src={URL.createObjectURL(f)}
                          alt={f.name}
                          className="w-16 h-16 object-cover rounded-lg border"
                        />
                        <button
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setUploadFiles(prev => prev.filter((_, idx) => idx !== i))}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      className="w-16 h-16 rounded-lg border-2 border-dashed border-muted flex items-center justify-center text-muted-foreground hover:border-primary/50 transition-colors"
                      onClick={() => uploadFileRef.current?.click()}
                    >
                      <ImagePlus className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Optional notes */}
              <div className="space-y-1">
                <label className="text-sm font-medium">Faallo (ikhtiyaari) — Note (optional)</label>
                <Textarea
                  placeholder="Xariir, midab, cabir... / Color, size, quantity..."
                  rows={2}
                  value={uploadNotes}
                  onChange={(e) => setUploadNotes(e.target.value)}
                  className="resize-none"
                />
              </div>

              <p className="text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-2">
                ✓ Macluumaadkaaga (magac, taleefon) si toos ah ayaa loo adeegsanayaa — Your saved details will be used automatically.
              </p>

              <Button
                className="w-full rounded-full"
                disabled={uploadFiles.length === 0 || uploadSubmitting}
                onClick={handleUploadSubmit}
              >
                {uploadSubmitting
                  ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Soo Gelaya…</>
                  : <><Upload className="h-4 w-4 mr-2" />Dir Dalabka — Send Request</>}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
