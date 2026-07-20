import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  ChevronLeft, MapPin, Phone, Clock, MessageCircle, ChevronRight,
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
  imagePaths?: string | null;
  category?: string | null;
}

export default function PartnerDetail() {
  const { slug } = useParams<{ slug: string }>();

  const { data, isLoading, error } = useQuery<{ partner: LocalPartner }>({
    queryKey: ["local-partner", slug],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/partners/${slug}`);
      if (!res.ok) throw new Error("Partner not found");
      return res.json();
    },
    enabled: !!slug,
  });

  const partner = data?.partner;
  const images: string[] = partner?.imagePaths ? JSON.parse(partner.imagePaths) : [];

  usePageMeta({
    title: partner ? `${partner.name} — ${partner.tagline ?? "Local Partner"}` : "Partner",
    description: partner?.description ?? undefined,
    path: partner ? `/partners/${partner.slug}` : undefined,
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (error || !partner) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center">
        <p className="text-muted-foreground text-lg">Partner not found.</p>
        <Link href="/partners">
          <Button variant="outline" className="mt-6 gap-2">
            <ChevronLeft className="h-4 w-4" /> Back to Partners
          </Button>
        </Link>
      </div>
    );
  }

  const waNumber = (partner.whatsapp ?? partner.phone ?? "").replace(/\D/g, "");

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
      {/* Back link */}
      <Link href="/partners" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ChevronLeft className="h-4 w-4" />
        Saaxiibada — Back to Partners
      </Link>

      {/* Image gallery / hero */}
      {images.length > 0 ? (
        <div className="grid grid-cols-1 gap-3">
          <img
            src={`${import.meta.env.BASE_URL}api/gallery/image${images[0]}`}
            alt={partner.name}
            className="w-full h-64 object-cover rounded-2xl"
          />
          {images.length > 1 && (
            <div className="grid grid-cols-3 gap-2">
              {images.slice(1, 4).map((img, i) => (
                <img
                  key={i}
                  src={`${import.meta.env.BASE_URL}api/gallery/image${img}`}
                  alt={`${partner.name} ${i + 2}`}
                  className="h-24 w-full object-cover rounded-xl"
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="h-64 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/20 dark:to-amber-900/20 rounded-2xl flex items-center justify-center text-7xl">
          {partner.category === "bridal" ? "👗" : partner.category === "cafe" ? "☕" : "🏪"}
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold">{partner.name}</h1>
        {partner.tagline && (
          <p className="text-muted-foreground text-base mt-1">{partner.tagline}</p>
        )}
        {partner.taglineSo && partner.taglineSo !== partner.tagline && (
          <p className="text-muted-foreground text-sm mt-0.5 italic">{partner.taglineSo}</p>
        )}
      </div>

      {/* Description */}
      {(partner.descriptionSo || partner.description) && (
        <div className="prose prose-sm max-w-none">
          {partner.descriptionSo && (
            <p className="text-foreground leading-relaxed">{partner.descriptionSo}</p>
          )}
          {partner.description && partner.description !== partner.descriptionSo && (
            <p className="text-muted-foreground leading-relaxed text-sm mt-2">{partner.description}</p>
          )}
        </div>
      )}

      {/* Info cards */}
      <div className="grid sm:grid-cols-2 gap-3">
        {partner.address && (
          <div className="flex items-start gap-3 p-4 rounded-xl border bg-muted/20">
            <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Cinwaanka / Address</p>
              <p className="text-sm">{partner.address}</p>
            </div>
          </div>
        )}
        {partner.openingHours && (
          <div className="flex items-start gap-3 p-4 rounded-xl border bg-muted/20">
            <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Saacadaha / Hours</p>
              <p className="text-sm">{partner.openingHours}</p>
            </div>
          </div>
        )}
        {partner.phone && (
          <div className="flex items-start gap-3 p-4 rounded-xl border bg-muted/20">
            <Phone className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">Telefoon / Phone</p>
              <a href={`tel:${partner.phone}`} className="text-sm text-primary font-medium">{partner.phone}</a>
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        {waNumber && (
          <a
            href={`https://wa.me/${waNumber}?text=Salaan! Waxaan aragnaa ${partner.name} Dalbo iyo Faa'iido.`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button className="w-full bg-[#25D366] hover:bg-[#1fbb58] text-white font-bold gap-2 rounded-full">
              <MessageCircle className="h-5 w-5" />
              WhatsApp {partner.name}
            </Button>
          </a>
        )}
        {partner.phone && (
          <a href={`tel:${partner.phone}`} className="flex-1">
            <Button variant="outline" className="w-full rounded-full gap-2">
              <Phone className="h-4 w-4" />
              Wac / Call
            </Button>
          </a>
        )}
      </div>

      {/* Back */}
      <div className="text-center pt-4">
        <Link href="/partners">
          <Button variant="ghost" className="gap-1 text-muted-foreground">
            <ChevronLeft className="h-4 w-4" />
            Saaxiibada Kale — See All Partners
          </Button>
        </Link>
      </div>
    </div>
  );
}
