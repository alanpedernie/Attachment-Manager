import { useAuth } from "@/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import {
  Package,
  Plane,
  Ship,
  Zap,
  TrendingDown,
  CheckCircle2,
  ShieldCheck,
  Clock,
  MapPin,
  ChevronRight,
  Shirt,
  Footprints,
  BriefcaseBusiness,
  Tv,
  Sofa,
  CircleDollarSign,
  Cog,
  BrickWall,
  Sparkles,
  LayoutGrid,
  HelpCircle,
} from "lucide-react";

// ─── Data ──────────────────────────────────────────────────────────────────────

const PLATFORMS = [
  { name: "Alibaba",    color: "#FF6A00", bg: "#FF6A0014",   letter: "A" },
  { name: "AliExpress", color: "#FF6A00", bg: "#FF6A0014",   letter: "AE" },
  { name: "Amazon",     color: "#FF9900", bg: "#FF990014",   letter: "a" },
  { name: "SHEIN",      color: "#1a1a1a", bg: "#1a1a1a12",   letter: "S" },
  { name: "Other Website", color: "#6366f1", bg: "#6366f114", letter: "?" },
];

const CATEGORIES = [
  { en: "Clothing",           so: "Dharka",             icon: Shirt },
  { en: "Shoes",              so: "Kabo",               icon: Footprints },
  { en: "Bags",               so: "Boogash",            icon: BriefcaseBusiness },
  { en: "Electronics",        so: "Elektiroonig",       icon: Tv },
  { en: "Furniture",          so: "Alaab guryeed",      icon: Sofa },
  { en: "Car Tires",          so: "Tayarada baabuurta", icon: CircleDollarSign },
  { en: "Machinery",          so: "Makiinadaha",        icon: Cog },
  { en: "Building Materials", so: "Agabka dhismaha",    icon: BrickWall },
  { en: "Cosmetics",          so: "Carfiyo",            icon: Sparkles },
  { en: "Wholesale",          so: "Xoolo-ganacsiga",   icon: LayoutGrid },
  { en: "Other",              so: "Kale",               icon: HelpCircle },
];

const SHIPPING = [
  {
    en: "Air Freight",
    so: "Diyaaradda",
    desc_en: "Fast delivery by air",
    desc_so: "Dhaqso u gaarsiinta diyaaradda",
    icon: Plane,
    color: "text-sky-600",
    bg: "bg-sky-50 dark:bg-sky-950/30",
    border: "border-sky-200 dark:border-sky-800",
  },
  {
    en: "Sea Freight",
    so: "Markabka",
    desc_en: "Affordable ocean shipping",
    desc_so: "Rakaab jaban oo badda ah",
    icon: Ship,
    color: "text-blue-600",
    bg: "bg-blue-50 dark:bg-blue-950/30",
    border: "border-blue-200 dark:border-blue-800",
  },
  {
    en: "Cheapest Option",
    so: "Xulashada ugu jaban",
    desc_en: "We pick the lowest cost route",
    desc_so: "Wadada ugu jaban baan dooranaa",
    icon: TrendingDown,
    color: "text-emerald-600",
    bg: "bg-emerald-50 dark:bg-emerald-950/30",
    border: "border-emerald-200 dark:border-emerald-800",
  },
  {
    en: "Fastest Option",
    so: "Xulashada ugu dhaqsaha badan",
    desc_en: "We pick the fastest available route",
    desc_so: "Wadada ugu dhaqsaha badan baan dooranaa",
    icon: Zap,
    color: "text-amber-600",
    bg: "bg-amber-50 dark:bg-amber-950/30",
    border: "border-amber-200 dark:border-amber-800",
  },
];

const PAYMENTS = [
  { name: "Zaad",        color: "#e53935", logo: "Z" },
  { name: "eDahab",      color: "#1e88e5", logo: "eD" },
  { name: "EVC Plus",    color: "#43a047", logo: "EVC" },
  { name: "Visa",        color: "#1a1f71", logo: "VISA" },
  { name: "Mastercard",  color: "#eb001b", logo2: "#f79e1b", logo: "MC" },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    en: "Trusted Purchasing",
    so: "Iibsi Aamin ah",
    desc_en: "We buy directly from verified suppliers — you get exactly what you ordered.",
    desc_so: "Si toos ah baan alaabta kaa iibsannaa alaab-qeybiyayaasha — waxa aad dalbasay ayaad helaysaa.",
  },
  {
    icon: Clock,
    en: "Clear Timelines",
    so: "Wakhtiga Cad",
    desc_en: "Upfront quotes with exact pricing and reliable delivery estimates.",
    desc_so: "Qiimaha hordhaca ah oo muujinaya kharashyada saxda ah iyo muddo gaadhsiinta aaminaad leh.",
  },
  {
    icon: MapPin,
    en: "Local Delivery",
    so: "Gaarsiinta Gudaha",
    desc_en: "Pay with Zaad, eDahab or EVC and receive your items in Somaliland.",
    desc_so: "Ku bixi Zaad, eDahab ama EVC kadibna ku hel alaabkaaga Somaliland.",
  },
];

// ─── Component ─────────────────────────────────────────────────────────────────

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      setLocation("/orders");
    }
  }, [isAuthenticated, setLocation]);

  if (isLoading || isAuthenticated) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between max-w-6xl">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center bg-black rounded-xl p-1.5 shadow-sm">
              <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-8 w-8 object-contain" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-bold text-base tracking-tight text-foreground">Dalbo iyo Faa'iido</span>
              <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah</span>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="font-semibold">
            <Link href="/login">Gal — Log in</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 via-background to-background pt-12 pb-16 sm:pt-20 sm:pb-24">
          {/* Decorative blobs */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-primary/8 blur-3xl" />
          <div className="pointer-events-none absolute top-32 -left-16 h-48 w-48 rounded-full bg-primary/6 blur-2xl" />

          <div className="relative container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">

              {/* Left — copy */}
              <div className="flex flex-col gap-6">
                {/* Live badge */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary w-fit text-sm font-semibold">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                  </span>
                  Hadda waxaan u adeegaynaa Somaliland · Now serving Somaliland
                </div>

                {/* Headline — Somali prominent */}
                <div>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground leading-[1.08] tracking-tight">
                    Ka Dalbo Alaab<br />
                    <span className="text-primary">Adduunka Meel Kasta</span>
                  </h1>
                  <p className="mt-2 text-lg sm:text-xl font-semibold text-muted-foreground">
                    Order Anything From Around the World
                  </p>
                </div>

                {/* Subtitle */}
                <div className="space-y-1">
                  <p className="text-base text-foreground/80 leading-relaxed">
                    Waxaan kuu raadinaa, kuu soo iibinaa, hubinaa kadibna si ammaan ah kuugu gaarsiinnaa Somaliland.
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We source, purchase, inspect and deliver products safely to Somaliland.
                  </p>
                </div>

                {/* CTA buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Button asChild size="lg" className="text-base h-13 px-7 font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] transition-transform flex-1 sm:flex-none">
                    <Link href="/register">
                      <Package className="mr-2 h-5 w-5" />
                      <span>Bilow Dalab</span>
                      <span className="ml-1.5 text-sm font-normal opacity-75">— Start Order</span>
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="text-base h-13 px-6 font-semibold flex-1 sm:flex-none">
                    <Link href="/login">
                      <span>Raadraac Dalab</span>
                      <span className="ml-1.5 text-sm font-normal text-muted-foreground">— Track Order</span>
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="ghost" className="text-base h-13 px-6 font-semibold text-primary hover:bg-primary/8 flex-1 sm:flex-none">
                    <Link href="/login">
                      <span>Codso Qiime</span>
                      <span className="ml-1.5 text-sm font-normal opacity-75">— Request Quote</span>
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Right — visual */}
              <div className="relative hidden lg:flex">
                <div className="relative w-full rounded-3xl bg-card border shadow-2xl shadow-black/8 overflow-hidden p-6">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/4 to-transparent" />
                  <div className="relative z-10 space-y-3">
                    {/* Fake order cards */}
                    {[
                      { platform: "Alibaba", product: "Men's Leather Wallet × 2", status: "In Transit", statusColor: "bg-teal-100 text-teal-800" },
                      { platform: "SHEIN", product: "Summer Dress — Size M", status: "Payment Confirmed", statusColor: "bg-emerald-100 text-emerald-800" },
                      { platform: "Amazon", product: "Bluetooth Speaker", status: "Pending Review", statusColor: "bg-blue-100 text-blue-800" },
                    ].map((item, i) => (
                      <div key={i} className="bg-background rounded-xl border p-3.5 shadow-sm flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Package className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-muted-foreground">{item.platform}</p>
                          <p className="text-sm font-medium truncate">{item.product}</p>
                        </div>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${item.statusColor}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-center pt-1 gap-1.5 text-xs text-muted-foreground font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      Dalabaadkaaga oo dhan hal meel — All your orders in one place
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Shopping Platforms ── */}
        <section className="py-14 sm:py-16 border-t bg-card/40">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Goobaha Dalashada</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Shopping Platforms We Support</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {PLATFORMS.map((p) => (
                <div
                  key={p.name}
                  className="flex flex-col items-center gap-3 rounded-2xl border p-4 sm:p-5 bg-card hover:shadow-md transition-shadow text-center"
                >
                  <div
                    className="h-12 w-12 rounded-xl flex items-center justify-center text-sm font-black"
                    style={{ backgroundColor: p.bg, color: p.color }}
                  >
                    {p.letter}
                  </div>
                  <span className="text-sm font-semibold leading-tight">{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Product Categories ── */}
        <section className="py-14 sm:py-16 border-t">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Noocyada Alaabta</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Product Categories</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <div
                    key={cat.en}
                    className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3.5 sm:p-4 hover:border-primary/40 hover:bg-primary/4 transition-colors text-center cursor-default"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold leading-tight">{cat.so}</p>
                      <p className="text-[11px] text-muted-foreground">{cat.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Shipping Options ── */}
        <section className="py-14 sm:py-16 border-t bg-card/40">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Qaababka Rakaabka</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Shipping Options</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {SHIPPING.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.en}
                    className={`rounded-2xl border p-5 ${s.bg} ${s.border} flex flex-col gap-3`}
                  >
                    <div className={`h-11 w-11 rounded-xl bg-white/70 dark:bg-black/20 flex items-center justify-center ${s.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-base">{s.so}</p>
                      <p className="text-xs text-muted-foreground font-medium">{s.en}</p>
                    </div>
                    <p className="text-sm text-muted-foreground leading-snug">{s.desc_so}</p>
                    <p className="text-xs text-muted-foreground/70">{s.desc_en}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section className="py-14 sm:py-16 border-t">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Maxaa Naga Gaar Ah?</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Why Choose Us</span>
              </h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-6 sm:gap-8">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div key={f.en} className="flex flex-col gap-4">
                    <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{f.so}</h3>
                      <p className="text-sm font-medium text-muted-foreground">{f.en}</p>
                    </div>
                    <div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{f.desc_so}</p>
                      <p className="text-xs text-muted-foreground mt-1">{f.desc_en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Payment Methods ── */}
        <section className="py-14 sm:py-16 border-t bg-card/40">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Qaababka Lacag-bixinta</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Accepted Payment Methods</span>
              </h2>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {PAYMENTS.map((pay) => (
                <div
                  key={pay.name}
                  className="flex items-center gap-2.5 rounded-xl border bg-card px-4 py-3 shadow-sm"
                >
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-white text-xs font-black"
                    style={{ backgroundColor: pay.color }}
                  >
                    {pay.logo}
                  </div>
                  <span className="font-semibold text-sm">{pay.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="py-16 sm:py-20 border-t bg-primary text-primary-foreground">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl text-center">
            <div className="flex justify-center mb-5">
              <div className="flex items-center justify-center bg-white/10 backdrop-blur rounded-2xl p-3">
                <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-14 w-14 object-contain" />
              </div>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Bilow Dalabtaadii Maanta
            </h2>
            <p className="mt-1 text-lg font-semibold opacity-80">Start Your Order Today</p>
            <p className="mt-4 text-base opacity-80 leading-relaxed">
              Dalbo alaab adduunka meel kasta — si fudud, ammaan ah, oo aan waqti badan qaadin.
            </p>
            <p className="text-sm opacity-60 mt-1">
              Order from anywhere in the world — easily, safely and quickly.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="text-base h-13 px-8 font-bold hover:scale-[1.02] transition-transform"
              >
                <Link href="/register">
                  <Package className="mr-2 h-5 w-5" />
                  Bilow Dalab — Start Order
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="text-base h-13 px-8 font-semibold bg-transparent border-white/30 text-white hover:bg-white/10"
              >
                <Link href="/login">
                  Gal — Log in
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="border-t bg-card py-8">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center bg-black rounded-xl p-1">
                <img src="/dalbo-logo.png" alt="" className="h-6 w-6 object-contain" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-sm">Dalbo iyo Faa'iido</span>
                <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah · Free Local Delivery</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center sm:text-right">
              © {new Date().getFullYear()} Dalbo iyo Faa'iido · Somaliland
            </p>
          </div>
        </footer>

      </main>
    </div>
  );
}
