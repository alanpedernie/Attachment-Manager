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
  Search,
  BadgeCheck,
  Wallet,
  Truck,
  Globe,
  Users,
  Star,
  HeadphonesIcon,
  PackageCheck,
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
    bg: "bg-sky-50",
    border: "border-sky-200",
  },
  {
    en: "Sea Freight",
    so: "Markabka",
    desc_en: "Affordable ocean shipping",
    desc_so: "Rakaab jaban oo badda ah",
    icon: Ship,
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
  },
  {
    en: "Cheapest Option",
    so: "Xulashada ugu jaban",
    desc_en: "We pick the lowest cost route",
    desc_so: "Wadada ugu jaban baan dooranaa",
    icon: TrendingDown,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
  },
  {
    en: "Fastest Option",
    so: "Xulashada ugu dhaqsaha badan",
    desc_en: "We pick the fastest available route",
    desc_so: "Wadada ugu dhaqsaha badan baan dooranaa",
    icon: Zap,
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-200",
  },
];

const PAYMENTS = [
  { name: "Zaad",       color: "#e53935", logo: "Z" },
  { name: "eDahab",     color: "#1e88e5", logo: "eD" },
  { name: "EVC Plus",   color: "#43a047", logo: "EVC" },
  { name: "Visa",       color: "#1a1f71", logo: "VISA" },
  { name: "Mastercard", color: "#eb001b", logo: "MC" },
];

const SERVICES = [
  {
    icon: Search,
    so: "Alaab Raadinta",
    en: "Product Sourcing",
    desc_so: "Waxaan kaa caawinnaa helitaanka alaabta saxda ah iyo iibiyeyaasha lagu kalsoon yahay.",
    desc_en: "We help you find exactly the right products from verified, trusted suppliers.",
  },
  {
    icon: BadgeCheck,
    so: "Hubinta Dalabka",
    en: "Order Verification",
    desc_so: "Waxaan xaqiijinnaa faahfaahinta, qiimaha iyo iibiyaha ka hor lacag-bixinta.",
    desc_en: "We verify details, pricing and the supplier before you pay a single shilling.",
  },
  {
    icon: Wallet,
    so: "Lacag-bixin Ammaan ah",
    en: "Secure Payment",
    desc_so: "Waxaan kuu fududeynaa nidaam lacag-bixin oo cad oo ammaan ah.",
    desc_en: "We facilitate a transparent, secure payment process with no hidden surprises.",
  },
  {
    icon: Truck,
    so: "Gaarsiin Lagu Kalsoonaan Karo",
    en: "Reliable Delivery",
    desc_so: "Waxaan isku dubbaridnaa raridda iyo gaarsiinta alaabtaada Somaliland.",
    desc_en: "We coordinate shipping and local delivery of your goods straight to Somaliland.",
  },
];

const STEPS = [
  {
    n: "01",
    so: "Soo dir sawirka ama faahfaahinta alaabta.",
    en: "Send us the product photo or full description.",
  },
  {
    n: "02",
    so: "Hel qiimaha guud iyo dalabka.",
    en: "Receive a full quote and place your order.",
  },
  {
    n: "03",
    so: "Oggolow, bixi lacagta, kadibna nala soco gaarsiinta.",
    en: "Approve, pay, then track delivery every step of the way.",
  },
];

const WHY_US = [
  { icon: BadgeCheck, so: "Qiime cad — kharash qarsoon ma jiro",   en: "Transparent pricing — no hidden costs" },
  { icon: ShieldCheck, so: "Iibiyeyaal xaqiijisan",                 en: "Verified, trusted suppliers" },
  { icon: HeadphonesIcon, so: "Taageero Soomaali iyo Ingiriisi",    en: "Somali and English customer support" },
  { icon: PackageCheck, so: "Raadraac dalabka — talaabba talaabba", en: "Order tracking from purchase to door" },
  { icon: Users, so: "Wakiillo maxalliga ah",                       en: "Local agents across Somaliland" },
  { icon: Star, so: "Kaalmo buuxda — dalabka ilaa gaarsiinta",      en: "Full assistance from request to delivery" },
];

// ─── Component ─────────────────────────────────────────────────────────────────

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated) setLocation("/orders");
  }, [isAuthenticated, setLocation]);

  if (isLoading || isAuthenticated) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between max-w-6xl">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center bg-black rounded-xl p-1.5 shadow-sm">
              <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-8 w-8 object-contain" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-bold text-base tracking-tight text-foreground">Dalbo iyo Faa'iido</span>
              <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah · Free Local Delivery</span>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="font-semibold">
            <Link href="/login">Gal — Log in</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-[hsl(221,60%,22%)] text-white pt-14 pb-20 sm:pt-20 sm:pb-28">
          {/* Decorative background elements */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-32 -right-32 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute top-1/2 -left-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
            <div className="absolute bottom-0 right-1/4 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
            {/* Subtle dot grid */}
            <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="white" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dots)" />
            </svg>
          </div>

          <div className="relative container mx-auto px-4 sm:px-6 max-w-4xl text-center">
            {/* Live badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/90 text-sm font-medium mb-8">
              <Globe className="h-3.5 w-3.5 text-amber-300" />
              Hadda waxaan u adeegaynaa Somaliland · Now serving Somaliland
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight mb-3">
              Dunida Ka Dalbo —{" "}
              <span className="text-amber-400">Si Fudud, Ammaan ah</span>
              <br className="hidden sm:block" />
              {" "}oo Lagu Kalsoonaan Karo
            </h1>
            <p className="text-base sm:text-xl font-medium text-white/70 mt-3 mb-6">
              Order from around the world — simply, safely and reliably.
            </p>

            {/* Intro paragraphs */}
            <div className="max-w-2xl mx-auto space-y-2 mb-10">
              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                Dalbo iyo Faa'iido waa adeeg kuu fududeynaya inaad alaab tayo leh ka dalbato Shiinaha, Dubai, Turkiga iyo suuqyada caalamka. Waxaan kaa caawinnaa helitaanka alaabta, la xiriirka iibiyaha, hubinta dalabka, lacag-bixinta iyo gaarsiinta Somaliland.
              </p>
              <p className="text-xs sm:text-sm text-white/55 leading-relaxed">
                Dalbo iyo Faa'iido helps customers source and order quality products from China, Dubai, Turkey and international markets. We assist with product sourcing, supplier communication, order verification, payment and reliable delivery to Somaliland.
              </p>
            </div>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
              <Button
                asChild
                size="lg"
                className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold text-base h-13 px-8 shadow-lg shadow-amber-400/20 hover:scale-[1.02] transition-transform"
              >
                <Link href="/register">
                  <Package className="mr-2 h-5 w-5" />
                  Alaabta Daawo — Browse Products
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-semibold text-base h-13 px-8"
              >
                <Link href="/register">
                  Codso Alaab — Request a Product
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Trust line */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-0 text-white/60 text-xs sm:text-sm">
              <span className="font-medium text-white/80">Qiime cad • Kharash qarsoon ma jiro • Taageero dhab ah</span>
              <span className="hidden sm:inline mx-2 text-white/30">·</span>
              <span>Transparent pricing • No hidden costs • Real customer support</span>
            </div>
          </div>
        </section>

        {/* ── What We Do ── */}
        <section className="py-16 sm:py-20 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Adeegyadeenna</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                Waxaan Kuu Qabannaa
              </h2>
              <p className="text-base sm:text-lg font-semibold text-muted-foreground mt-1">What We Do</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {SERVICES.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.en} className="group rounded-2xl border border-border bg-white p-6 hover:shadow-md hover:border-primary/30 transition-all duration-200">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="font-bold text-base text-foreground mb-0.5">{s.so}</h3>
                    <p className="text-xs font-semibold text-amber-600 mb-3">{s.en}</p>
                    <p className="text-sm text-foreground/75 leading-relaxed mb-1">{s.desc_so}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{s.desc_en}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── How It Works ── */}
        <section className="py-16 sm:py-20 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Habka Hawsha</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Sida Ay U Shaqeyso</h2>
              <p className="text-base sm:text-lg font-semibold text-muted-foreground mt-1">How It Works</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-0 sm:gap-0 relative">
              {/* Connector line (desktop only) */}
              <div className="hidden sm:block absolute top-10 left-[16.67%] right-[16.67%] h-px bg-border z-0" />
              {STEPS.map((step, i) => (
                <div key={i} className="flex-1 flex flex-col items-center text-center px-4 sm:px-6 relative z-10 mb-8 sm:mb-0">
                  {/* Step number bubble */}
                  <div className="h-20 w-20 rounded-full bg-[hsl(221,60%,22%)] text-white flex items-center justify-center text-2xl font-black mb-5 shadow-lg shadow-primary/20 ring-4 ring-background">
                    {step.n}
                  </div>
                  <p className="text-sm font-semibold text-foreground leading-snug mb-1">{step.so}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.en}</p>
                  {/* Mobile connector */}
                  {i < STEPS.length - 1 && (
                    <div className="sm:hidden h-8 w-px bg-border my-2" />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-10">
              <Button asChild size="lg" className="bg-[hsl(221,60%,22%)] hover:bg-[hsl(221,60%,18%)] text-white font-bold px-8 h-12">
                <Link href="/register">
                  Bilow Hadda — Get Started
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Why Choose Us ── */}
        <section className="py-16 sm:py-20 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Faa'iidooyinka</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Maxaad Noogu Dooranaysaa?</h2>
              <p className="text-base sm:text-lg font-semibold text-muted-foreground mt-1">Why Choose Us</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {WHY_US.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="flex items-start gap-4 rounded-2xl border border-border bg-[hsl(40,20%,98%)] px-5 py-4">
                    <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground leading-snug">{item.so}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Shopping Platforms ── */}
        <section className="py-14 sm:py-16 border-b bg-[hsl(40,20%,98%)]">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Goobaha Dalashada</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Shopping Platforms We Support</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {PLATFORMS.map((p) => (
                <div key={p.name} className="flex flex-col items-center gap-3 rounded-2xl border bg-white p-4 sm:p-5 hover:shadow-md transition-shadow text-center">
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center text-sm font-black" style={{ backgroundColor: p.bg, color: p.color }}>
                    {p.letter}
                  </div>
                  <span className="text-sm font-semibold leading-tight">{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Product Categories ── */}
        <section className="py-14 sm:py-16 border-b bg-white">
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
                  <div key={cat.en} className="flex flex-col items-center gap-2 rounded-xl border bg-[hsl(40,20%,98%)] p-3.5 sm:p-4 hover:border-primary/40 hover:bg-primary/4 transition-colors text-center cursor-default">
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
        <section className="py-14 sm:py-16 border-b bg-[hsl(40,20%,98%)]">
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
                  <div key={s.en} className={`rounded-2xl border p-5 ${s.bg} ${s.border} flex flex-col gap-3`}>
                    <div className={`h-11 w-11 rounded-xl bg-white/80 flex items-center justify-center ${s.color}`}>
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

        {/* ── Payment Methods ── */}
        <section className="py-14 sm:py-16 border-b bg-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Qaababka Lacag-bixinta</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Accepted Payment Methods</span>
              </h2>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {PAYMENTS.map((pay) => (
                <div key={pay.name} className="flex items-center gap-2.5 rounded-xl border bg-[hsl(40,20%,98%)] px-4 py-3 shadow-sm">
                  <div className="h-9 w-9 rounded-lg flex items-center justify-center text-white text-xs font-black" style={{ backgroundColor: pay.color }}>
                    {pay.logo}
                  </div>
                  <span className="font-semibold text-sm">{pay.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="py-16 sm:py-24 bg-[hsl(221,60%,22%)] text-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl text-center">
            <div className="flex justify-center mb-6">
              <div className="flex items-center justify-center bg-white/10 backdrop-blur rounded-2xl p-3 border border-white/15">
                <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-14 w-14 object-contain" />
              </div>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Bilow Dalabtaadii Maanta
            </h2>
            <p className="mt-1 text-lg font-semibold text-white/70">Start Your Order Today</p>
            <p className="mt-4 text-base text-white/75 leading-relaxed max-w-xl mx-auto">
              Dalbo alaab adduunka meel kasta — si fudud, ammaan ah, oo aan waqti badan qaadin.
            </p>
            <p className="text-sm text-white/45 mt-1">
              Order from anywhere in the world — easily, safely and quickly.
            </p>
            {/* Trust chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-6 mb-8">
              {["Qiime cad", "Kharash qarsoon ma jiro", "Taageero dhab ah"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/80 text-xs font-medium">
                  <CheckCircle2 className="h-3 w-3 text-amber-400 shrink-0" />
                  {t}
                </span>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold text-base h-13 px-8 shadow-lg shadow-amber-400/20 hover:scale-[1.02] transition-transform">
                <Link href="/register">
                  <Package className="mr-2 h-5 w-5" />
                  Bilow Dalab — Start Order
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-semibold text-base h-13 px-8">
                <Link href="/login">
                  Gal — Log in
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="border-t bg-[hsl(221,60%,18%)] text-white/70 py-8">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center bg-white/10 rounded-xl p-1">
                <img src="/dalbo-logo.png" alt="" className="h-6 w-6 object-contain" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-bold text-sm text-white">Dalbo iyo Faa'iido</span>
                <span className="text-[10px] text-white/50">Gaarsiin Bilaash Ah · Free Local Delivery</span>
              </div>
            </div>
            <p className="text-xs text-white/40 text-center sm:text-right">
              © {new Date().getFullYear()} Dalbo iyo Faa'iido · Somaliland
            </p>
          </div>
        </footer>

      </main>
    </div>
  );
}
