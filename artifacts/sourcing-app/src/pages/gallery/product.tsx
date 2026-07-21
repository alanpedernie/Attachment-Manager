import { useState, useMemo, useEffect, useRef } from "react";
import { WhatsAppPicker } from "@/components/WhatsAppPicker";
import { Link, useRoute, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, ArrowLeft, CheckCircle2, ShoppingBag,
  Clock, Weight, Layers, MessageCircle, AlertTriangle, Loader2,
  Phone, Mail, ShoppingCart,
} from "lucide-react";
import { ShareSheet } from "@/components/ShareSheet";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { authedFetch } from "@/lib/authed-fetch";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/contexts/cart-context";
import { usePageMeta } from "@/hooks/usePageMeta";

// WhatsApp number is fetched from /api/settings/payment at runtime
const FALLBACK_WHATSAPP = "252633873279";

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

const STATUS_COLORS: Record<string, string> = {
  available:    "bg-green-100 text-green-800",
  limited:      "bg-orange-100 text-orange-800",
  popular:      "bg-amber-100 text-amber-800",
  new_arrival:  "bg-blue-100 text-blue-800",
  coming_soon:  "bg-purple-100 text-purple-800",
};

const imgUrl = (path: string) =>
  path.startsWith("/objects/")
    ? `${import.meta.env.BASE_URL}api/gallery/image${path}`
    : path;

interface ProductImage {
  id: string;
  objectPath: string;
  isCover: boolean;
  displayOrder: number;
}

interface Product {
  id: string;
  slug: string;
  name?: string | null;
  nameSo?: string | null;
  category: string;
  status?: string | null;
  description?: string | null;
  descriptionSo?: string | null;
  price?: number | null;
  estimatedSomalilandPrice?: number | null;
  estimatedShippingWeight?: number | null;
  estimatedDeliveryDays?: number | null;
  availableColors?: string[] | null;
  availableSizes?: string[] | null;
  moq?: number | null;
  tags?: string[];
  isFavorited?: boolean;
  images?: ProductImage[];
  coverImage?: string | null;
}

const CATEGORY_LABELS: Record<string, { so: string; en: string }> = {
  new_arrivals:   { so: "Cusub", en: "New Arrivals" },
  popular:        { so: "Caan", en: "Popular" },
  womens_fashion: { so: "Xidho Dumar", en: "Women's Fashion" },
  mens_fashion:   { so: "Xidho Rag", en: "Men's Fashion" },
  shoes:          { so: "Kabo", en: "Shoes" },
  bags:           { so: "Boogash", en: "Bags" },
  electronics:    { so: "Elektiroonig", en: "Electronics" },
  cosmetics:      { so: "Carfiyo", en: "Cosmetics" },
  wedding:        { so: "Aroosyada", en: "Wedding" },
  home_kitchen:   { so: "Guriga", en: "Home & Kitchen" },
  wholesale:      { so: "Xoolo-ganacsiga", en: "Wholesale" },
};

function ImageCarousel({ images, name }: { images: ProductImage[]; name: string }) {
  const [selected, setSelected] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="w-full aspect-[4/3] md:aspect-square rounded-2xl bg-gray-100 flex items-center justify-center border">
        <p className="text-muted-foreground font-bold text-center px-4">{name || "Alaab Cusub"}</p>
      </div>
    );
  }

  const sorted = [...images].sort((a, b) => {
    if (a.isCover) return -1;
    if (b.isCover) return 1;
    return a.displayOrder - b.displayOrder;
  });

  return (
    <div className="flex flex-col gap-3">
      {/* Main image */}
      <AnimatePresence mode="wait">
        <motion.div
          key={sorted[selected]?.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden bg-white border border-gray-100"
        >
          <img
            src={imgUrl(sorted[selected].objectPath)}
            alt={name || "Alaab Cusub"}
            className="w-full h-full object-contain"
          />
        </motion.div>
      </AnimatePresence>

      {/* Thumbnails */}
      {sorted.length > 1 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {sorted.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setSelected(i)}
              className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all bg-white ${
                i === selected ? "ring-2 ring-black border-black" : "border-transparent opacity-60"
              }`}
            >
              <img
                src={imgUrl(img.objectPath)}
                alt=""
                className="w-full h-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RelatedProductCard({ product }: { product: Product }) {
  const displayName = product.name?.trim() || null;
  return (
    <Link href={`/gallery/${product.slug}`}>
      <motion.div
        whileHover={{ scale: 1.02 }}
        transition={{ duration: 0.15 }}
        className="cursor-pointer"
      >
        <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-gray-100">
          {product.coverImage ? (
            <img
              src={imgUrl(product.coverImage)}
              alt={displayName ?? "Alaab Cusub"}
              className="w-full h-full object-contain"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-2">
              <span className="text-white text-xs font-bold text-center">
                {displayName ?? "Alaab Cusub"}
              </span>
            </div>
          )}
        </div>
        <div className="mt-1.5 px-0.5">
          {displayName ? (
            <p className="text-sm font-semibold line-clamp-1">{displayName}</p>
          ) : (
            <p className="text-sm italic text-muted-foreground">Alaab Cusub</p>
          )}
          {product.price != null && Number(product.price) > 0 && (
            <p className="text-sm font-bold text-amber-600">${Number(product.price).toFixed(2)}</p>
          )}
        </div>
      </motion.div>
    </Link>
  );
}

// ─── Inquiry Modal ───────────────────────────────────────────────────────────
function InquiryModal({
  open,
  onClose,
  product,
  coverImageUrl,
}: {
  open: boolean;
  onClose: () => void;
  product: Product;
  coverImageUrl?: string | null;
}) {
  const { user } = useAuth();
  const isLoggedIn = !!user;
  const [phone, setPhone] = useState((user as any)?.phoneNumber ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [preferredContact, setPreferredContact] = useState<"phone"|"email"|"inbox">(isLoggedIn ? "inbox" : "phone");
  const [quantity, setQuantity] = useState("1");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [ref, setRef] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [contactConfirmation, setContactConfirmation] = useState("");

  const displayName = product.name?.trim() || product.nameSo?.trim() || null;

  const handlePhoneChange = (v: string) => {
    setPhone(v);
    if (!isLoggedIn && !email.trim()) setPreferredContact("phone");
  };
  const handleEmailChange = (v: string) => {
    setEmail(v);
    if (!isLoggedIn && !phone.trim()) setPreferredContact("email");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn && !phone.trim() && !email.trim()) {
      toast.error("Fadlan geli lambarka telefoonka ama iimaylka si aan kuugu soo dirno qiimaha. / Please enter a phone number or email so we can send you the quotation.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/gallery/${product.slug}/inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerPhone: phone.trim() || undefined,
          customerEmail: email.trim() || undefined,
          preferredContact,
          quantity: Math.max(1, parseInt(quantity) || 1),
          size: size.trim() || undefined,
          color: color.trim() || undefined,
          customerNotes: message.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to submit");
      }
      const data = await res.json();
      setRef(data.ref ?? "");
      setOrderId(data.id ?? null);
      setContactConfirmation(data.contactConfirmation ?? "");
      setDone(true);
    } catch (err: any) {
      toast.error(err.message ?? "Khalad ayaa dhacay / Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    onClose();
    setTimeout(() => {
      setDone(false); setRef(""); setOrderId(null); setMessage(""); setQuantity("1");
      setSize(""); setColor(""); setContactConfirmation("");
    }, 300);
  };

  const bothFilled = !isLoggedIn && phone.trim().length > 0 && email.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {done ? "✅ Codsigaaga la helay!" : "Weydii Qiimaha / Ask for Price"}
          </DialogTitle>
        </DialogHeader>

        {done ? (
          <div className="space-y-4 py-2">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              </div>
              <p className="font-bold text-emerald-800 text-base">Codsigaaga la helay! ✅</p>
              <p className="text-sm text-muted-foreground">Your inquiry has been received.</p>
              {ref && (
                <p className="text-sm bg-gray-100 rounded-lg px-3 py-2 font-mono font-bold tracking-wide">{ref}</p>
              )}
              <p className="text-sm text-emerald-700 font-medium">
                ⏱ Waxaan kula xiriiri doonaa 24 saac gudahood.
              </p>
              <p className="text-xs text-muted-foreground">We will contact you within 24 hours.</p>
              {contactConfirmation && (
                <p className="text-xs text-muted-foreground px-2 italic">{contactConfirmation}</p>
              )}
            </div>
            {isLoggedIn && orderId && (
              <Button
                asChild
                className="w-full rounded-full bg-[#1e2d5a] hover:bg-[#16234a] text-white"
                onClick={handleClose}
              >
                <Link href={`/orders/${orderId}`}>
                  View your order →
                </Link>
              </Button>
            )}
            {!isLoggedIn && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 space-y-1.5">
                <p className="text-xs text-blue-900 font-semibold">Samee akoon bilaash ah</p>
                <p className="text-xs text-blue-700">si aad ula socoto codsigan iyo jawaabaha.</p>
                <p className="text-xs text-blue-600">Create a free account to track this request in your Dalbo Inbox.</p>
              </div>
            )}
            <Button variant="outline" className="w-full rounded-full" onClick={handleClose}>
              Xidh / Close
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Product thumbnail */}
            {coverImageUrl && (
              <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-gray-200">
                  <img src={coverImageUrl} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  {displayName ? (
                    <p className="font-semibold text-sm line-clamp-2">{displayName}</p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground">Alaab Cusub / New Arrival</p>
                  )}
                  <p className="text-xs text-amber-600 font-semibold mt-0.5">Qiimaha Weydii / Price on Request</p>
                </div>
              </div>
            )}

            {/* Contact */}
            {isLoggedIn ? (
              <div className="bg-emerald-50 rounded-xl px-4 py-3 space-y-0.5">
                <p className="text-xs text-emerald-800 font-semibold">Koontadaada / Signed in account</p>
                {user?.email && <p className="text-xs text-emerald-700">✉️ {user.email}</p>}
                <p className="text-xs text-emerald-500 mt-1">Jawaabta waxaad ku hesho Dalbo Inbox-kaaga / Reply will appear in your Dalbo Inbox.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Xiriir / Contact — geli mid ama labada / provide at least one</p>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="tel" placeholder="Taleefan / Phone: +252 63 000 0000"
                    value={phone} onChange={(e) => handlePhoneChange(e.target.value)}
                    className="pl-9 rounded-full text-sm" />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="email" placeholder="Iimayl / Email: name@example.com"
                    value={email} onChange={(e) => handleEmailChange(e.target.value)}
                    className="pl-9 rounded-full text-sm" />
                </div>
                {bothFilled && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Sida ugu wanaagsana / Preferred reply method</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setPreferredContact("phone")}
                        className={`flex-1 py-1.5 rounded-full text-xs font-semibold border transition-colors ${preferredContact === "phone" ? "bg-[#1e2d5a] text-white border-[#1e2d5a]" : "border-gray-300 text-gray-600 hover:border-gray-400"}`}>
                        📞 Phone
                      </button>
                      <button type="button" onClick={() => setPreferredContact("email")}
                        className={`flex-1 py-1.5 rounded-full text-xs font-semibold border transition-colors ${preferredContact === "email" ? "bg-[#1e2d5a] text-white border-[#1e2d5a]" : "border-gray-300 text-gray-600 hover:border-gray-400"}`}>
                        ✉️ Email
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quantity + Size + Color */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Qty</Label>
                <Input type="number" min="1" value={quantity}
                  onChange={(e) => setQuantity(e.target.value)} className="rounded-full text-sm h-9" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Xajmi / Size</Label>
                <Input placeholder="e.g. M, L" value={size}
                  onChange={(e) => setSize(e.target.value)} className="rounded-full text-sm h-9" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Midab / Color</Label>
                <Input placeholder="e.g. Red" value={color}
                  onChange={(e) => setColor(e.target.value)} className="rounded-full text-sm h-9" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">
                Farriin / Message <span className="text-muted-foreground font-normal text-xs">(ikhtiyaari / optional)</span>
              </Label>
              <Textarea rows={3} placeholder="Xagga midabka, xajmiga, ama wax kale… / Color, size, or any other details…"
                value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-xl resize-none text-sm" />
            </div>

            <Button type="submit"
              className="w-full bg-[#1e2d5a] hover:bg-[#16234a] text-white rounded-full font-bold py-5 text-base"
              disabled={submitting}>
              {submitting ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Soo dir…</>
              ) : (
                "📩 Weydii Qiimaha / Ask for Price"
              )}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function GalleryProductPage() {
  const [, params] = useRoute("/gallery/:slug");
  const slug = params?.slug;
  const search = useSearch();
  const isPreviewMode = new URLSearchParams(search).get("preview") === "1";
  const { user } = useAuth();
  const isAdmin = (user as any)?.role === "admin" || (user as any)?.role === "staff";
  const queryClient = useQueryClient();
  const { add: addToCart } = useCart();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const { data: productData, isLoading, error } = useQuery<{ product: Product; isAdminPreview?: boolean }>({
    // Include user?.id so query refetches (and isFavorited updates) when the user logs in
    queryKey: ["gallery-product", slug, isPreviewMode && isAdmin, user?.id ?? null],
    queryFn: async () => {
      const url = isPreviewMode && isAdmin
        ? `${import.meta.env.BASE_URL}api/gallery/${slug}/preview`
        : `${import.meta.env.BASE_URL}api/gallery/${slug}`;
      // Always use authedFetch — it attaches the Bearer token when available so the server
      // can return the correct isFavorited state for logged-in users. When the user is not
      // logged in, authedFetch simply omits the Authorization header (graceful degradation).
      const res = await authedFetch(url);
      if (!res.ok) throw new Error("Product not found");
      const json = await res.json();
      const product = json.product ?? json;
      return { product, isAdminPreview: json.isAdminPreview ?? false };
    },
    enabled: !!slug,
  });

  const product = productData?.product;
  const isAdminPreview = productData?.isAdminPreview ?? false;

  // Dynamic SEO meta per product
  const productDisplayName = product?.name?.trim() || product?.nameSo?.trim() || null;
  const productCoverPath = product?.images?.find((img: any) => img.isCover)?.objectPath ?? product?.images?.[0]?.objectPath ?? null;
  const productImageUrl = productCoverPath
    ? `${typeof window !== "undefined" ? window.location.origin : "https://dalboiyofaido.com"}${import.meta.env.BASE_URL}api/gallery/image${productCoverPath}`
    : undefined;
  usePageMeta({
    title: productDisplayName ?? undefined,
    description: product
      ? `${productDisplayName ?? "Product"} — ${product.category ?? ""} ${product.price != null && Number(product.price) > 0 ? `${Number(product.price).toFixed(2)}` : ""}. Order and receive in Somaliland via Dalbo iyo Faa'iido.`.trim()
      : undefined,
    image: productImageUrl,
    path: product ? `/gallery/${product.slug}` : undefined,
  });

  const { data: bizSettings } = useQuery<{ whatsappNumber?: string | null }>({
    queryKey: ["public-settings-payment"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/settings/payment`);
      if (!res.ok) return {};
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
  const whatsappNumber = bizSettings?.whatsappNumber || FALLBACK_WHATSAPP;

  const { data: relatedData } = useQuery<{ products: Product[] }>({
    queryKey: ["gallery-related", product?.category, slug],
    queryFn: async () => {
      if (!product?.category) return { products: [] };
      const p = new URLSearchParams({ category: product.category, limit: "5", offset: "0" });
      const res = await fetch(`${import.meta.env.BASE_URL}api/gallery?${p}`);
      if (!res.ok) return { products: [] };
      const json = await res.json();
      return { products: (json.products ?? json ?? []).filter((p: Product) => p.slug !== slug).slice(0, 4) };
    },
    enabled: !!product?.category,
  });

  const PENDING_SAVE_KEY = "pendingSaveProductId";
  // Track if we've already attempted to auto-apply the pending save this session
  const pendingSaveApplied = useRef(false);

  const favoriteMutation = useMutation({
    mutationFn: async ({ id, isFavorited }: { id: string; isFavorited: boolean }) => {
      const method = isFavorited ? "DELETE" : "POST";
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/gallery/${id}/favorite`, { method });
      if (!res.ok) throw new Error("Failed");
      return !isFavorited;
    },
    onSuccess: (nowFavorited) => {
      queryClient.setQueryData(
        ["gallery-product", slug, isPreviewMode && isAdmin, user?.id ?? null],
        (old: { product: Product; isAdminPreview?: boolean } | undefined) =>
          old ? { ...old, product: { ...old.product, isFavorited: nowFavorited } } : old
      );
      // Clear pending save after successful auto-apply
      localStorage.removeItem(PENDING_SAVE_KEY);
    },
    onError: () => toast.error("Khalad ayaa dhacay / Something went wrong"),
  });

  // After login, auto-apply a pending save if this product matches the stored ID
  useEffect(() => {
    if (!user || !product || pendingSaveApplied.current || favoriteMutation.isPending) return;
    const pendingId = localStorage.getItem(PENDING_SAVE_KEY);
    if (!pendingId || pendingId !== String(product.id)) return;
    // Already saved — just clear the pending flag
    if (product.isFavorited) {
      localStorage.removeItem(PENDING_SAVE_KEY);
      pendingSaveApplied.current = true;
      return;
    }
    // Apply the save
    pendingSaveApplied.current = true;
    favoriteMutation.mutate({ id: product.id, isFavorited: false });
    toast.success("Alaabta la kaydiyay! / Product saved ✓");
  }, [user, product]);

  const [loginModal, setLoginModal] = useState(false);

  const handleFavorite = () => {
    if (!user) {
      // Store the product ID so it can be auto-saved after the user logs in / registers
      if (product) localStorage.setItem(PENDING_SAVE_KEY, String(product.id));
      setLoginModal(true);
      return;
    }
    if (product) favoriteMutation.mutate({ id: product.id, isFavorited: !!product.isFavorited });
  };

  const [waPickerOpen, setWaPickerOpen] = useState(false);

  const waMessage = useMemo(() => {
    if (!product) return "";
    const displayName = product.name?.trim() || product.nameSo?.trim() || "alaabtan";
    const productUrl = typeof window !== "undefined"
      ? `${window.location.origin}/gallery/${product.slug}`
      : `https://dalboiyofaido.com/gallery/${product.slug}`;
    const priceStr = product.price != null && Number(product.price) > 0
      ? `${Number(product.price).toFixed(2)}`
      : "Weydii / Ask for price";
    return (
      `Salaan! 👋\nWaxaan su'aal ka weydiin rabaa alaabtan:\n\n` +
      `📦 Magaca / Product: ${displayName}\n` +
      `💰 Qiimaha / Price: ${priceStr}\n` +
      `🔗 Xiriirka / Link: ${productUrl}\n` +
      `🆔 ID: ${product.id}\n\n` +
      `❓ Su'aashayda / My question:\n`
    );
  }, [product]);

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto p-4 space-y-4">
        <Skeleton className="h-6 w-32 rounded" />
        <div className="grid lg:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-2xl" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <ShoppingBag className="w-16 h-16 text-gray-300" />
        <div className="text-center">
          <p className="font-bold text-lg">Alaabta lama helin</p>
          <p className="text-sm text-muted-foreground">Product not found</p>
        </div>
        <Link href="/gallery">
          <Button variant="outline" className="rounded-full">← Dib u noqo / Back to Gallery</Button>
        </Link>
      </div>
    );
  }

  const categoryLabel = CATEGORY_LABELS[product.category];
  const relatedProducts = relatedData?.products ?? [];
  const displayName = product.name?.trim() || null;
  const hasPrice = (product.price != null && Number(product.price) > 0) ||
                   (product.estimatedSomalilandPrice != null && Number(product.estimatedSomalilandPrice) > 0);

  const allImages: ProductImage[] = product.images?.length
    ? product.images
    : product.coverImage
      ? [{ id: "cover", objectPath: product.coverImage, isCover: true, displayOrder: 0 }]
      : [];

  const coverImage = allImages.find(i => i.isCover) ?? allImages[0];
  const coverImageUrl = coverImage ? imgUrl(coverImage.objectPath) : null;

  return (
    <div className="max-w-5xl mx-auto pb-20">
      {/* Admin preview banner */}
      {isAdminPreview && (
        <div className="mx-4 mt-4 flex items-center gap-2 bg-amber-50 border border-amber-300 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800">Admin Preview — Not publicly visible</p>
            <p className="text-xs text-amber-700">
              This product is {(product as any).isHidden ? "hidden" : "archived"}. Only admins can see this page.
            </p>
          </div>
          <Link href="/admin/products">
            <span className="text-xs font-medium text-amber-700 underline whitespace-nowrap">← Back to admin</span>
          </Link>
        </div>
      )}

      {/* Back link */}
      <div className="px-4 pt-4 pb-2">
        <Link href="/gallery">
          <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-black transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Dib u noqo / Back to Gallery</span>
          </button>
        </Link>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 px-4">
        {/* Image carousel */}
        <div>
          <ImageCarousel images={allImages} name={displayName ?? ""} />
        </div>

        {/* Product info */}
        <div className="flex flex-col gap-4">
          {/* Tag badges */}
          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((tag) => {
                const b = TAG_BADGES[tag];
                if (!b) return null;
                return (
                  <span
                    key={tag}
                    className={`${b.color} text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1`}
                  >
                    {b.emoji} {b.label}
                  </span>
                );
              })}
            </div>
          )}

          {/* Name */}
          <div>
            {displayName ? (
              <>
                <h1 className="text-2xl font-bold leading-tight">{displayName}</h1>
                {product.nameSo && (
                  <p className="text-muted-foreground mt-0.5">{product.nameSo}</p>
                )}
              </>
            ) : product.nameSo ? (
              <h1 className="text-2xl font-bold leading-tight">{product.nameSo}</h1>
            ) : (
              <h1 className="text-xl italic text-muted-foreground leading-tight">Alaab Cusub / New Arrival</h1>
            )}
          </div>

          {/* Category + status */}
          <div className="flex items-center gap-2 flex-wrap">
            {categoryLabel && (
              <span className="text-xs bg-gray-100 rounded-full px-3 py-1 font-medium">
                {categoryLabel.so} / {categoryLabel.en}
              </span>
            )}
            {product.status && (
              <span className={`text-xs rounded-full px-3 py-1 font-semibold ${STATUS_COLORS[product.status] ?? "bg-gray-100 text-gray-700"}`}>
                {product.status.replace(/_/g, " ")}
              </span>
            )}
          </div>

          {/* Price section — only show if data exists */}
          {hasPrice ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
              {product.price != null && Number(product.price) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Dalbo iyo Faa'iido Price ($)</span>
                  <span className="text-xl font-bold text-amber-600">${Number(product.price).toFixed(2)}</span>
                </div>
              )}
              {product.estimatedSomalilandPrice != null && Number(product.estimatedSomalilandPrice) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">Qiimaha Somaliland</span>
                  <span className="text-lg font-bold text-gray-800">${Number(product.estimatedSomalilandPrice).toFixed(2)}</span>
                </div>
              )}
              {product.estimatedShippingWeight != null && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Weight className="w-4 h-4" />
                  <span><strong>Miisaanka / Weight:</strong> {product.estimatedShippingWeight}kg</span>
                </div>
              )}
              {product.estimatedDeliveryDays != null && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span><strong>Gaarsiinta / Delivery:</strong> {product.estimatedDeliveryDays} days</span>
                </div>
              )}
            </div>
          ) : (
            /* Price on Request callout */
            <div className="bg-[#1e2d5a]/5 border border-[#1e2d5a]/20 rounded-xl px-4 py-3 flex items-center gap-3">
              <span className="text-2xl">💬</span>
              <div>
                <p className="font-bold text-[#1e2d5a]">Qiimaha Weydii</p>
                <p className="text-xs text-muted-foreground">Price on Request — tap the button below</p>
              </div>
            </div>
          )}

          {/* Only show weight/delivery if price is shown (otherwise they're in the callout area) */}
          {hasPrice && product.estimatedShippingWeight == null && product.estimatedDeliveryDays != null && (
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>{product.estimatedDeliveryDays} days delivery</span>
              </div>
            </div>
          )}

          {/* Colors */}
          {product.availableColors && product.availableColors.length > 0 && (
            <div>
              <p className="text-sm font-semibold mb-2">Midabada / Colors</p>
              <div className="flex flex-wrap gap-2">
                {product.availableColors.map((color) => (
                  <span key={color} className="flex items-center gap-1.5 bg-gray-100 rounded-full px-3 py-1 text-sm">
                    <span
                      className="w-3 h-3 rounded-full border border-gray-300 flex-shrink-0"
                      style={{ backgroundColor: color.toLowerCase() }}
                    />
                    {color}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          {product.availableSizes && product.availableSizes.length > 0 && (
            <div>
              <p className="text-sm font-semibold mb-2">Cabbirka / Sizes</p>
              <div className="flex flex-wrap gap-2">
                {product.availableSizes.map((size) => (
                  <span key={size} className="border-2 border-gray-200 rounded-lg px-3 py-1 text-sm font-medium hover:border-black transition-colors">
                    {size}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* MOQ */}
          {product.moq != null && product.moq > 1 && (
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-semibold text-amber-700">
                Min Order: {product.moq} pcs
              </span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col gap-2 mt-2">
            {/* Buy Now — only shown when product has a set price */}
            {product.price != null && Number(product.price) > 0 && (
              <Button
                className="w-full bg-amber-500 hover:bg-amber-600 text-black rounded-full font-bold py-6 text-base gap-2"
                onClick={() => {
                  addToCart({
                    productId: product.id,
                    productSlug: product.slug,
                    productName: displayName || product.nameSo || product.slug,
                    productNameSo: product.nameSo ?? null,
                    price: Number(product.price),
                    coverImage: product.images?.find((img: any) => img.isCover)?.objectPath ?? product.images?.[0]?.objectPath ?? null,
                  });
                  setAddedToCart(true);
                  setTimeout(() => setAddedToCart(false), 2000);
                }}
              >
                {addedToCart
                  ? <><CheckCircle2 className="w-5 h-5" /> Dambiilka La Geliyay!</>
                  : <><ShoppingCart className="w-5 h-5" /> Iibso — Buy Now (${Number(product.price).toFixed(2)})</>}
              </Button>
            )}

            {/* PRIMARY: Ask for Price */}
            <Button
              className="w-full bg-[#1e2d5a] hover:bg-[#16234a] text-white rounded-full font-bold py-6 text-base"
              onClick={() => setInquiryOpen(true)}
            >
              💬 Weydii Qiimaha / Ask for Price
            </Button>

            {/* WhatsApp — opens multi-contact picker */}
            <Button
              className="w-full bg-[#25D366] hover:bg-[#1ebe5c] text-white rounded-full font-bold py-4 text-sm"
              onClick={() => setWaPickerOpen(true)}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              WhatsApp — Su'aal / Ask a Question
            </Button>

            {/* Save + Share */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className={`flex-1 rounded-full border-2 h-10 ${product.isFavorited ? "border-red-400 bg-red-50" : "border-gray-300"}`}
                onClick={handleFavorite}
              >
                <Heart className={`w-4 h-4 mr-1.5 ${product.isFavorited ? "fill-red-500 text-red-500" : "text-gray-500"}`} />
                <span className="text-sm">{product.isFavorited ? "Kaydsan / Saved" : "Kaydi / Save"}</span>
              </Button>
              <ShareSheet
                url={`/gallery/${product.slug}`}
                title={displayName || product.nameSo || "Alaab Cusub"}
                priceLabel={
                  product.price != null && Number(product.price) > 0
                    ? `${Number(product.price).toFixed(2)}`
                    : "Ask for price"
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* Trust builders */}
      <div className="mx-4 mt-6 bg-green-50 border border-green-200 rounded-2xl p-4 space-y-2">
        {[
          { so: "Alaab hore Dalbo baa keenay", en: "Previously sourced by Dalbo iyo Faa'iido" },
          { so: "Tayada la hubiyay", en: "Quality checked" },
          { so: "Adeegga la aaminay", en: "Trusted sourcing service" },
          { so: "Gaarsiinta waqtiga ah", en: "Timely delivery" },
        ].map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <span className="text-sm font-medium text-green-900">{item.so}</span>
              <span className="text-xs text-green-700 ml-1">/ {item.en}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Description — only shown when content exists */}
      {(product.descriptionSo || product.description) && (
        <div className="mx-4 mt-6">
          <h2 className="text-lg font-bold mb-2">Faahfaahinta / Description</h2>
          {product.descriptionSo && (
            <p className="text-sm leading-relaxed mb-2">{product.descriptionSo}</p>
          )}
          {product.description && (
            <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
          )}
        </div>
      )}

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <div className="mx-4 mt-8">
          <h2 className="text-lg font-bold mb-3">
            Alaab la mid ah / <span className="text-muted-foreground font-normal text-sm">More in this category</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {relatedProducts.map((p) => (
              <RelatedProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Inquiry Modal */}
      <InquiryModal
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        product={product}
        coverImageUrl={coverImageUrl}
      />

      {/* WhatsApp contact picker */}
      <WhatsAppPicker
        open={waPickerOpen}
        onOpenChange={setWaPickerOpen}
        message={waMessage}
      />

      {/* Save prompt for logged-out users */}
      <Dialog open={loginModal} onOpenChange={setLoginModal}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500 fill-red-500" />
              Kaydi Alaabta / Save Product
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            <p className="text-sm font-medium">
              Create an account or log in to save products and view them later.
            </p>
            <p className="text-xs text-muted-foreground">
              Akoon samee ama gal si aad u kaydsato alaabtan oo mustaqbalka aad si fudud u hesho.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1">
            <a href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "")}`} className="block">
              <button className="w-full bg-[#1e2d5a] text-white rounded-full py-2.5 text-sm font-semibold hover:bg-[#16234a] transition-colors">
                Gal / Log In
              </button>
            </a>
            <a href={`/register?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "")}`} className="block">
              <button className="w-full border-2 border-[#1e2d5a]/30 text-[#1e2d5a] rounded-full py-2.5 text-sm font-semibold hover:bg-[#1e2d5a]/5 transition-colors">
                Samee Akoon Bilaash Ah / Create Free Account
              </button>
            </a>
            <button
              className="text-xs text-muted-foreground mt-1 hover:text-foreground transition-colors"
              onClick={() => setLoginModal(false)}
            >
              Ka bax / Dismiss
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
