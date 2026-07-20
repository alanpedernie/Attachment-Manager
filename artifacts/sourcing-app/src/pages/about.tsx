import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  Search, BadgeCheck, Wallet, Truck,
  CheckCircle2, Globe, ShieldCheck, ChevronRight,
} from "lucide-react";

export default function About() {
  usePageMeta({ title: "Naga — About Us", description: "Learn about Dalbo iyo Faa'iido — Somaliland's trusted international sourcing and shipping service.", path: "/about" });
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav strip */}
      <div className="bg-white border-b px-4 py-3 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center bg-black rounded-xl p-1.5">
            <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-7 w-7 object-contain" />
          </div>
          <span className="font-bold text-sm">Dalbo iyo Faa'iido</span>
        </Link>
        <span className="text-muted-foreground text-sm">/</span>
        <span className="text-sm font-medium text-muted-foreground">Naga Saabsan — About Us</span>
      </div>

      {/* Hero */}
      <section className="bg-[hsl(221,60%,22%)] text-white py-16 sm:py-20 text-center px-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">Naga Saabsan</p>
        <h1 className="text-3xl sm:text-5xl font-extrabold mb-3">About Us</h1>
        <p className="text-white/70 text-base sm:text-lg max-w-xl mx-auto">
          Shirkad ka shaqeysa Somaliland si ay ugu fududeyso dalashada alaabta adduunka.
        </p>
        <p className="text-white/40 text-sm max-w-xl mx-auto mt-1">
          A Somaliland-based company making international product sourcing easy and accessible for everyone.
        </p>
      </section>

      <main className="flex-1">
        {/* Our Story */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Sheekadeenna</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">Our Story</h2>
            <p className="text-foreground/80 leading-relaxed mb-3">
              Dalbo iyo Faa'iido waxaa la aasaasay si loo caawiyo qoysaska iyo ganacsatada Somaliland ee doonaya in ay alaab tayo leh ka helaan suuqyada caalamka. Horay, dadka badan waxay la kulmeen dhibaatooyin badan marka ay ka dalbaseeyeen websaydyada dibadda — af-la'aan, lacag-bixin xalaal ah la'aan, ama raadraac la'aan. Waxaan joogteeyay xal cad oo aamin ah.
            </p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Dalbo iyo Faa'iido was founded to solve a real problem: Somali families and businesses wanting quality global products had no reliable, transparent way to source them. Language barriers, unsafe payment methods and unreliable delivery made international shopping difficult. We built a service that handles everything — from sourcing to your doorstep.
            </p>
          </div>
        </section>

        {/* Our Mission */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Ujeedadeenna</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">Our Mission</h2>
            <p className="text-foreground/80 leading-relaxed mb-3">
              In aan u fududeyno dalashada caalamiga ah si ay u noqoto mid cad, ammaan ah, oo la gaadhi karo qof kasta oo ku nool Somaliland.
            </p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              To make international sourcing transparent, safe, and accessible for every person and business in Somaliland — regardless of language, technical skill, or prior experience with international commerce.
            </p>
          </div>
        </section>

        {/* What We Offer */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Adeegyadeenna</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">What We Offer</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: Search,
                  so: "Alaab Raadinta",
                  en: "Product Sourcing",
                  desc: "We source the exact product you need from trusted international suppliers.",
                },
                {
                  icon: BadgeCheck,
                  so: "Hubinta Dalabka",
                  en: "Order Verification",
                  desc: "Every order is verified for quality and authenticity before payment.",
                },
                {
                  icon: Wallet,
                  so: "Lacag-bixin Ammaan",
                  en: "Secure Payment",
                  desc: "Pay safely using local Somali methods or international cards.",
                },
                {
                  icon: Truck,
                  so: "Gaarsiin Lagu Kalsoonaan",
                  en: "Reliable Delivery",
                  desc: "We coordinate shipping and free local delivery straight to your door.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="rounded-2xl border bg-[hsl(40,20%,98%)] p-6">
                    <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-bold text-base mb-0.5">{item.so}</h3>
                    <p className="text-xs font-semibold text-amber-600 mb-2">{item.en}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why We Are Different */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Farqiga</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Why We Are Different</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { so: "Qiime cad — kharash qarsoon ma jiro",        en: "No hidden costs — the price you see is the price you pay" },
                { so: "Taageero Soomaali iyo Ingiriisi",            en: "Full support in both Somali and English" },
                { so: "Iibiyeyaal xaqiijisan",                       en: "We only work with verified, trusted suppliers" },
                { so: "Gaarsiin maxalliga ah bilaash",              en: "Free local delivery within Somaliland" },
              ].map((item) => (
                <div key={item.en} className="flex items-start gap-4 rounded-2xl border bg-white px-5 py-4">
                  <CheckCircle2 className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-foreground">{item.so}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.en}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Our Markets */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Suuqyadeenna</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Our Markets</h2>
              <p className="text-muted-foreground text-sm mt-1">Waxaan ka dalbaseynaa suuqyada caalamka ugu weyn.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { flag: "🇨🇳", name: "Shiinaha", en: "China" },
                { flag: "🇦🇪", name: "Dubai / UAE", en: "Dubai / UAE" },
                { flag: "🇹🇷", name: "Turkiga", en: "Turkey" },
                { flag: "🌐", name: "Caalamka", en: "International" },
              ].map((m) => (
                <div key={m.en} className="flex flex-col items-center gap-2 rounded-2xl border bg-[hsl(40,20%,98%)] p-5 text-center">
                  <span className="text-3xl">{m.flag}</span>
                  <p className="font-bold text-sm">{m.name}</p>
                  <p className="text-xs text-muted-foreground">{m.en}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust and Safety */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Ammaanka</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-4">Trust &amp; Safety</h2>
            <div className="space-y-4">
              {[
                {
                  so: "Waxaan xaqiijinnaa iibiyaha kasta kahor dalabka.",
                  en: "We verify every supplier before placing any order on your behalf.",
                },
                {
                  so: "Lacagtaada way amaan tahay ilaa alaabtu gaarsiiso.",
                  en: "Your money is protected — we do not release payment until goods are confirmed dispatched.",
                },
                {
                  so: "Xisaabiyaha laba af ah (Soomaali + Ingiriisi) waxaad heleysaa.",
                  en: "You receive bilingual receipts and order records in both Somali and English.",
                },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-4 rounded-2xl border bg-white px-5 py-4">
                  <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-foreground">{item.so}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.en}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Become an Agent CTA */}
        <section className="py-16 sm:py-20 bg-[hsl(221,60%,22%)] text-white text-center px-4">
          <Globe className="h-10 w-10 text-amber-400 mx-auto mb-4" />
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">Noqo Wakiil</h2>
          <p className="text-white/70 text-base mb-6 max-w-lg mx-auto">
            Become an Agent — earn commission helping customers in your community place international orders.
          </p>
          <Button asChild size="lg" className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold px-8">
            <Link href="/become-agent">
              Noqo Wakiil — Become an Agent
              <ChevronRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[hsl(221,60%,18%)] text-white/40 py-6 text-center text-xs">
        Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
      </footer>
    </div>
  );
}
