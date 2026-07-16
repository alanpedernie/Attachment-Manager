import { useState } from "react";
import { Link, useRoute, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, Share2, ArrowLeft, CheckCircle2, ShoppingBag,
  Package, Clock, Weight, Layers, MessageCircle, AlertTriangle,
  Truck, Info,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { authedFetch } from "@/lib/authed-fetch";
import { useAuth } from "@/hooks/useAuth";

// Support WhatsApp number — update via admin settings when configurable
const WHATSAPP_NUMBER = "252633000000";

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
    ? `${import.meta.env.BASE_URL}api/storage/objects/${path.slice("/objects/".length)}`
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
  name: string;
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
      <div className="w-full aspect-[4/3] md:aspect-square rounded-2xl bg-gradient-to-br from-gray-900 to-gray-700 flex items-center justify-center">
        <p className="text-white font-bold text-center px-4">{name}</p>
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
          className="w-full aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden bg-gray-100"
        >
          <img
            src={imgUrl(sorted[selected].objectPath)}
            alt={name}
            className="w-full h-full object-cover"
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
              className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                i === selected ? "ring-2 ring-black border-black" : "border-transparent opacity-60"
              }`}
            >
              <img
                src={imgUrl(img.objectPath)}
                alt=""
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RelatedProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/gallery/${product.slug}`}>
      <motion.div
        whileHover={{ scale: 1.02 }}
        transition={{ duration: 0.15 }}
        className="cursor-pointer"
      >
        <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-br from-gray-900 to-gray-700">
          {product.coverImage ? (
            <img
              src={imgUrl(product.coverImage)}
              alt={product.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-2">
              <span className="text-white text-xs font-bold text-center">{product.name}</span>
            </div>
          )}
        </div>
        <div className="mt-1.5 px-0.5">
          <p className="text-sm font-semibold line-clamp-1">{product.name}</p>
          {product.price != null && (
            <p className="text-sm font-bold text-amber-600">${product.price}</p>
          )}
        </div>
      </motion.div>
    </Link>
  );
}

export default function GalleryProductPage() {
  const [, params] = useRoute("/gallery/:slug");
  const slug = params?.slug;
  const search = useSearch();
  const isPreviewMode = new URLSearchParams(search).get("preview") === "1";
  const { user } = useAuth();
  const isAdmin = (user as any)?.role === "admin" || (user as any)?.role === "staff";
  const queryClient = useQueryClient();

  // If ?preview=1 and user is admin, use the admin preview endpoint (bypasses hidden/archived)
  const { data: productData, isLoading, error } = useQuery<{ product: Product; isAdminPreview?: boolean }>({
    queryKey: ["gallery-product", slug, isPreviewMode && isAdmin],
    queryFn: async () => {
      const url = isPreviewMode && isAdmin
        ? `${import.meta.env.BASE_URL}api/gallery/${slug}/preview`
        : `${import.meta.env.BASE_URL}api/gallery/${slug}`;
      const fetchFn = isPreviewMode && isAdmin ? authedFetch : fetch;
      const res = await fetchFn(url);
      if (!res.ok) throw new Error("Product not found");
      const json = await res.json();
      const product = json.product ?? json;
      return { product, isAdminPreview: json.isAdminPreview ?? false };
    },
    enabled: !!slug,
  });

  const product = productData?.product;
  const isAdminPreview = productData?.isAdminPreview ?? false;

  const { data: relatedData } = useQuery<{ products: Product[] }>({
    queryKey: ["gallery-related", product?.category, slug],
    queryFn: async () => {
      if (!product?.category) return { products: [] };
      const params = new URLSearchParams({ category: product.category, limit: "5", offset: "0" });
      const res = await fetch(`${import.meta.env.BASE_URL}api/gallery?${params}`);
      if (!res.ok) return { products: [] };
      const json = await res.json();
      return { products: (json.products ?? json ?? []).filter((p: Product) => p.slug !== slug).slice(0, 4) };
    },
    enabled: !!product?.category,
  });

  const favoriteMutation = useMutation({
    mutationFn: async ({ id, isFavorited }: { id: string; isFavorited: boolean }) => {
      const method = isFavorited ? "DELETE" : "POST";
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/gallery/${id}/favorite`, { method });
      if (!res.ok) throw new Error("Failed");
      return !isFavorited;
    },
    onSuccess: (nowFavorited) => {
      queryClient.setQueryData(
        ["gallery-product", slug, isPreviewMode && isAdmin],
        (old: { product: Product; isAdminPreview?: boolean } | undefined) =>
          old ? { ...old, product: { ...old.product, isFavorited: nowFavorited } } : old
      );
    },
    onError: () => toast.error("Khalad ayaa dhacay / Something went wrong"),
  });

  const handleFavorite = () => {
    if (!user) {
      toast.error("Gal si aad u kaydiso / Log in to save favorites");
      return;
    }
    if (product) favoriteMutation.mutate({ id: product.id, isFavorited: !!product.isFavorited });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Xiriirka la koobiyeeyay / Link copied!");
    } catch {
      toast.error("Ma koobiyeyn karo / Could not copy");
    }
  };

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

  const allImages: ProductImage[] = product.images?.length
    ? product.images
    : product.coverImage
      ? [{ id: "cover", objectPath: product.coverImage, isCover: true, displayOrder: 0 }]
      : [];

  const handleWhatsApp = () => {
    const msg = encodeURIComponent(
      `Salaan! Waxaan doonayaa in aan wax weydiiyo alaabtan: ${product.name}\n${window.location.href}`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
  };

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
          <ImageCarousel images={allImages} name={product.name} />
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
            <h1 className="text-2xl font-bold leading-tight">{product.name}</h1>
            {product.nameSo && (
              <p className="text-muted-foreground mt-0.5">{product.nameSo}</p>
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

          {/* Price section */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
            {product.price != null && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  <span className="font-medium">Qiimaha / Dalbo iyo Faa'iido Price ($)</span>
                </span>
                <span className="text-xl font-bold text-amber-600">${product.price}</span>
              </div>
            )}
            {product.estimatedSomalilandPrice != null && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  <span className="font-medium">Qiimaha Somaliland</span>
                  <span className="block text-xs">SL Price</span>
                </span>
                <span className="text-lg font-bold text-gray-800">${product.estimatedSomalilandPrice}</span>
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
            <Link href="/orders/new" className="w-full">
              <Button className="w-full bg-[#1e2d5a] hover:bg-[#16234a] text-white rounded-full font-bold py-5 text-base">
                📋 Codsiga Qiimaha / Request Quotation
              </Button>
            </Link>
            <Button
              className="w-full bg-[#25D366] hover:bg-[#1ebe5c] text-white rounded-full font-bold py-4 text-sm"
              onClick={handleWhatsApp}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              WhatsApp — Su'aal / Ask a Question
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className={`flex-1 rounded-full border-2 h-10 ${product.isFavorited ? "border-red-400 bg-red-50" : "border-gray-300"}`}
                onClick={handleFavorite}
              >
                <Heart className={`w-4 h-4 mr-1.5 ${product.isFavorited ? "fill-red-500 text-red-500" : "text-gray-500"}`} />
                <span className="text-sm">{product.isFavorited ? "Kaydsan / Saved" : "Kaydi / Save"}</span>
              </Button>
              <Button
                variant="outline"
                className="flex-1 rounded-full border-2 border-gray-300 h-10"
                onClick={handleShare}
              >
                <Share2 className="w-4 h-4 mr-1.5 text-gray-500" />
                <span className="text-sm">Wadaaji / Share</span>
              </Button>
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

      {/* Description */}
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
    </div>
  );
}
