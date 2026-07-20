import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authedFetch } from "@/lib/authed-fetch";
import { toast } from "sonner";

interface SavedProduct {
  id: string;
  slug: string;
  name: string | null;
  nameSo?: string | null;
  price?: number | null;
  coverImage?: string | null;
  tags?: string[];
}

const imgUrl = (path: string) =>
  path.startsWith("/objects/")
    ? `${import.meta.env.BASE_URL}api/gallery/image${path}`
    : path;

export default function SavedProductsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery<{ favorites: SavedProduct[] }>({
    queryKey: ["saved-products"],
    queryFn: async () => {
      const res = await authedFetch(
        `${import.meta.env.BASE_URL}api/gallery/favorites`
      );
      if (!res.ok) throw new Error("Failed to load saved products");
      return res.json();
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (productId: string) => {
      const res = await authedFetch(
        `${import.meta.env.BASE_URL}api/gallery/${productId}/favorite`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed to remove");
      return productId;
    },
    onSuccess: (productId) => {
      queryClient.setQueryData(
        ["saved-products"],
        (old: { favorites: SavedProduct[] } | undefined) =>
          old
            ? { favorites: old.favorites.filter((p) => p.id !== productId) }
            : old
      );
      toast.success("Ka saaray / Removed from saved");
    },
    onError: () => toast.error("Khalad ayaa dhacay / Something went wrong"),
  });

  const favorites = data?.favorites ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Heart className="w-6 h-6 text-red-500 fill-red-500" />
            Alaabaha Kaydsan
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Saved Products
            {!isLoading && favorites.length > 0 && (
              <> — {favorites.length} item{favorites.length === 1 ? "" : "s"}</>
            )}
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="rounded-full">
          <Link href="/gallery">Daawo Alaabta / Browse gallery →</Link>
        </Button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="aspect-[3/4] rounded-2xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && (error || favorites.length === 0) && (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="bg-gray-100 rounded-full p-6">
            <ShoppingBag className="w-12 h-12 text-gray-400" />
          </div>
          <div>
            <p className="font-bold text-lg text-gray-700">
              Waxba lama kaydsan
            </p>
            <p className="text-sm text-muted-foreground">
              Nothing saved yet — browse the gallery and tap ❤️ to save
              products you like.
            </p>
          </div>
          <Button asChild className="rounded-full">
            <Link href="/gallery">Daawo Alaabta / Browse Products</Link>
          </Button>
        </div>
      )}

      {/* Product grid */}
      {!isLoading && favorites.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {favorites.map((product) => {
            const displayName =
              product.name?.trim() || product.nameSo?.trim() || null;
            const hasPrice =
              product.price != null && Number(product.price) > 0;

            return (
              <div key={product.id} className="relative group">
                <Link href={`/gallery/${product.slug}`}>
                  <div>
                    <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-gray-100">
                      {product.coverImage ? (
                        <img
                          src={imgUrl(product.coverImage)}
                          alt={displayName ?? "Product"}
                          className="w-full h-full object-contain transition-opacity group-hover:opacity-90"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-50">
                          <ShoppingBag className="w-8 h-8 text-gray-300" />
                        </div>
                      )}
                    </div>

                    {/* Name + price — leave room for remove button */}
                    <div className="mt-2 pr-8">
                      {displayName ? (
                        <p className="font-semibold text-sm leading-snug line-clamp-2">
                          {displayName}
                        </p>
                      ) : (
                        <p className="text-sm italic text-muted-foreground">
                          Alaab Cusub
                        </p>
                      )}
                      {hasPrice ? (
                        <p className="text-sm font-bold text-amber-600 mt-0.5">
                          ${Number(product.price).toFixed(2)}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground mt-0.5 italic">
                          Qiimaha Weydii
                        </p>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Remove button */}
                <button
                  onClick={() => removeMutation.mutate(product.id)}
                  disabled={removeMutation.isPending}
                  title="Remove from saved"
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 shadow-sm flex items-center justify-center hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
