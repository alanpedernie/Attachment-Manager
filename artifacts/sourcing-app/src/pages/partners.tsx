import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  ChevronRight, Handshake, MapPin, Phone, Clock, Store,
} from "lucide-react";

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
  imagePaths?: string | null;  // JSON string[]
  category?: string | null;
  isFeatured?: boolean;
  isActive: boolean;
}

const CATEGORY_EMOJI: Record<string, string> = {
  bridal: "👗",
  cafe: "☕",
  restaurant: "🍽️",
  shop: "🛍️",
  grocery: "🥦",
};

function PartnerCard({ p }: { p: LocalPartner }) {
  const emoji = CATEGORY_EMOJI[p.category ?? ""] ?? "🏪";
  const images: string[] = p.imagePaths ? JSON.parse(p.imagePaths) : [];
  const firstImage = images[0];
  
  return (
    <Link href={`/partners/${p.slug}`}>
      <div className="group rounded-2xl border overflow-hidden hover:shadow-lg transition-shadow cursor-pointer bg-card">
        {/* Cover image or placeholder */}
        <div className="relative h-48 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/20 dark:to-amber-900/20 overflow-hidden">
          {firstImage ? (
            <img
              src={`${import.meta.env.BASE_URL}api/gallery/image${firstImage}`}
              alt={p.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-6xl">
              {emoji}
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-2">
            {p.isFeatured && (
              <span className="bg-amber-400 text-amber-900 text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">⭐ Featured</span>
            )}
            <span className="bg-white/90 text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm">
              {emoji} {p.category?.charAt(0).toUpperCase()}{p.category?.slice(1) ?? "Partner"}
            </span>
          </div>
        </div>

        {/* Info */}
        <div className="p-5">
          <h2 className="font-extrabold text-lg leading-tight">{p.name}</h2>
          {p.tagline && (
            <p className="text-muted-foreground text-sm mt-0.5">{p.tagline}</p>
          )}
          {p.descriptionSo && (
            <p className="text-sm mt-2 line-clamp-2 text-foreground/80 leading-relaxed">{p.descriptionSo}</p>
          )}
          <div className="mt-3 flex flex-col gap-1.5">
            {p.address && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {p.address}
              </div>
            )}
            {p.openingHours && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {p.openingHours}
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center gap-1 text-primary text-sm font-semibold">
            View Partner Page <ChevronRight className="h-4 w-4" />
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Partners() {
  usePageMeta({
    title: "Saaxiibadayada Gudaha — Our Local Partners",
    description: "Meet our trusted local partners in Hargeisa, Somaliland — bridal, cafés, shops and more.",
    path: "/partners",
  });

  const { data, isLoading } = useQuery<{ partners: LocalPartner[] }>({
    queryKey: ["local-partners"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/partners`);
      if (!res.ok) return { partners: [] };
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const partners = data?.partners ?? [];
  const featuredPartners = partners.filter(p => p.isFeatured);
  const regularPartners = partners.filter(p => !p.isFeatured);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="relative bg-[#1e2d5a] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-amber-400 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-blue-400 blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 py-14 text-center">
          <div className="inline-flex items-center gap-2 bg-amber-400/20 text-amber-300 rounded-full px-4 py-1.5 text-sm font-medium mb-5">
            <Handshake className="h-4 w-4" />
            Local Partners — Saaxiibadayada
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold mb-3 leading-tight">
            Saaxiibadayada Gudaha 🤝
          </h1>
          <p className="text-lg text-white/80 mb-2 font-medium">Our Trusted Local Partners in Hargeisa</p>
          <p className="text-white/60 max-w-2xl mx-auto text-sm leading-relaxed">
            Waxaan la shaqaynaa ganacsiyada deegaanka ee aan isku halleynaa — si aan ugu xoojiyo
            dhaqaalaha Somaliland.
            <br />
            <em className="text-white/40">
              We partner with trusted local Somaliland businesses — strengthening our community together.
            </em>
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-2xl border overflow-hidden">
                <Skeleton className="h-48 w-full" />
                <div className="p-5 space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : partners.length === 0 ? (
          <div className="text-center py-24">
            <Store className="h-16 w-16 mx-auto mb-4 text-muted-foreground/40" />
            <p className="text-muted-foreground">Saaxiibada waa la shidayaa… Partners coming soon.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Featured Partners Section */}
            {featuredPartners.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-6">
                  <span className="text-3xl">⭐</span>
                  <h2 className="text-2xl font-extrabold">Featured Partners</h2>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  {featuredPartners.map((p) => (
                    <PartnerCard key={p.slug} p={p} />
                  ))}
                </div>
              </div>
            )}

            {/* All Partners Section */}
            {regularPartners.length > 0 && (
              <div>
                {featuredPartners.length > 0 && (
                  <h2 className="text-2xl font-extrabold mb-6">All Partners</h2>
                )}
                <div className="grid md:grid-cols-2 gap-6">
                  {regularPartners.map((p) => (
                    <PartnerCard key={p.slug} p={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Partner CTA */}
        <div className="mt-14 bg-gradient-to-br from-[#1e2d5a] to-[#0e1a38] text-white rounded-3xl p-8 text-center">
          <p className="text-xl font-extrabold mb-2">Ku biir — Become a Partner</p>
          <p className="text-white/60 text-sm max-w-md mx-auto mb-5">
            Does your business want to partner with Dalbo iyo Faa'iido?
            We'd love to feature you here.
          </p>
          <a
            href="https://wa.me/252639231506?text=Salaan!%20Waxaan%20doonayaa%20inaan%20partner%20noqdo%20Dalbo%20iyo%20Faa%27iido"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button className="bg-amber-400 text-black hover:bg-amber-500 font-bold rounded-full px-6 gap-2">
              WhatsApp Us <ChevronRight className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
