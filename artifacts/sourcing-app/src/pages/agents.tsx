import { motion } from "framer-motion";
import { Link } from "wouter";
import { usePageMeta } from "@/hooks/usePageMeta";
import { Button } from "@/components/ui/button";
import {
  ShoppingBag, Globe, Shield, Star, Users, MessageCircle, ArrowRight,
  CheckCircle2, BadgeCheck, Banknote, MapPin,
} from "lucide-react";

const BENEFITS = [
  {
    icon: Banknote,
    so: "Lacag Wanaagsan",
    en: "Earn Extra Income",
    detail: "Ku kasbo lacag kasta oo dalab lagu gudbiyo koodhkaaga.",
    detailEn: "Earn a commission on every order placed through your referral code.",
    color: "text-amber-600 bg-amber-50 border-amber-100",
  },
  {
    icon: Globe,
    so: "Ka Shaqee Meel Kasta",
    en: "Work From Anywhere",
    detail: "Guri, xafiis, ama dibadda — adiga ayaa go'aamsanaysa meesha aad ka shaqeyso.",
    detailEn: "Work from home, an office, or anywhere — you set the location.",
    color: "text-blue-600 bg-blue-50 border-blue-100",
  },
  {
    icon: Users,
    so: "Deegaan & Diaspora",
    en: "Local & Diaspora",
    detail: "Wakiilada Somaliland iyo dibadda labadaba ayaa xafiiskeena la shaqeeya.",
    detailEn: "We welcome agents both in Somaliland and across the diaspora.",
    color: "text-purple-600 bg-purple-50 border-purple-100",
  },
  {
    icon: ShoppingBag,
    so: "Taageero Dhammaystiran",
    en: "Full Support",
    detail: "Waxaad helaysaa tababar, agabka, iyo taageero maalinlaha ah.",
    detailEn: "You get training, materials, and daily support from our team.",
    color: "text-green-600 bg-green-50 border-green-100",
  },
  {
    icon: Star,
    so: "Xiriirka Muhiimka ah",
    en: "Trusted Network",
    detail: "Noqo qeyb ka mid ah shabakadda wakiilada loogu aamino ee Dalbo iyo Faa'iido.",
    detailEn: "Join a trusted network of agents representing Dalbo iyo Faa'iido.",
    color: "text-rose-600 bg-rose-50 border-rose-100",
  },
  {
    icon: Shield,
    so: "Kalsooni & Ammaan",
    en: "Secure & Transparent",
    detail: "Lacagahaagu waxay xisaabaadka kuu yimaadaan si cad oo la daawankaraan.",
    detailEn: "Your earnings are tracked and paid out clearly and on schedule.",
    color: "text-teal-600 bg-teal-50 border-teal-100",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    so: "Codsii",
    en: "Apply",
    detail: "Buuxi foomka codsiga si aad ugu biirto xaruntayada wakiilada.",
    detailEn: "Fill out the application form to join our agent programme.",
  },
  {
    step: "02",
    so: "La Ogolaado",
    en: "Get Approved",
    detail: "Kooxdeenu waxay dib u eegi doontaa codsigaaga oo kugu warsadaan 1–2 maalmood gudahood.",
    detailEn: "Our team reviews your application and reaches out within 1–2 days.",
  },
  {
    step: "03",
    so: "Bilow Shaqada",
    en: "Start Working",
    detail: "Raadso macaamiisha, gudbiso dalabadooda, oo bilow kasbashadaada.",
    detailEn: "Find customers, submit their orders, and start earning.",
  },
  {
    step: "04",
    so: "Kasbo Lacag",
    en: "Earn Commissions",
    detail: "Hel lacag gaar ah kasta oo dalab oo aad xariirka qaadatay lagu gudbiyo si guul leh.",
    detailEn: "Receive your commission for every successfully processed order you brought in.",
  },
];

export default function AgentsPage() {
  usePageMeta({ title: "Wakiillada — Agents", description: "Meet our network of local agents across Somaliland. Agents help you place international orders and earn commission.", path: "/agents" });
  const waLink = `https://wa.me/252639231506?text=${encodeURIComponent(
    "Salaan! Waxaan rabaa inaan noqdo wakiil Dalbo iyo Faa'iido. Macluumaad badan ma ii siin kartaa?"
  )}`;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1e2d5a] via-[#243568] to-[#1a274f] text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-8 right-8 w-64 h-64 rounded-full bg-amber-400 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-blue-400 blur-3xl" />
        </div>
        <div className="relative max-w-3xl mx-auto px-5 py-14 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 text-xs font-semibold mb-6 backdrop-blur-sm">
              <BadgeCheck className="w-3.5 h-3.5 text-amber-300" />
              <span>Barnaamijka Wakiilada / Agent Programme</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-4">
              Noqo Wakiil<br />
              <span className="text-amber-300">Dalbo iyo Faa'iido</span>
            </h1>
            <p className="text-base sm:text-lg text-white/80 max-w-xl mx-auto mb-2">
              Ku biir shabakadayada wakiilada oo kasbo lacag adiga oo macaamiisha ku caawineya helitaanka alaabta ay raadinayaan.
            </p>
            <p className="text-sm text-white/60 max-w-lg mx-auto mb-8">
              Join our agent network and earn commissions by helping customers find the products they need.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/agent-apply">
                <Button
                  size="lg"
                  className="rounded-full bg-amber-400 hover:bg-amber-300 text-black font-bold px-8 gap-2 shadow-lg"
                >
                  Codsii Hada / Apply Now
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <a href={waLink} target="_blank" rel="noopener noreferrer">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full border-white/30 text-white hover:bg-white/10 gap-2 px-8"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  WhatsApp
                </Button>
              </a>
            </div>
          </motion.div>
        </div>
      </div>

      {/* What agents do */}
      <div className="max-w-3xl mx-auto px-5 pt-12 pb-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
        >
          <h2 className="text-2xl font-extrabold text-center mb-1">Wakiilku Maxuu Samaynayaa?</h2>
          <p className="text-sm text-muted-foreground text-center mb-8">What does an agent do?</p>

          <div className="bg-[#1e2d5a]/5 border border-[#1e2d5a]/15 rounded-2xl p-6 space-y-3">
            {[
              { so: "Raadi macaamiisha dalabadooda ku soo gudbi xaruntayada", en: "Find customers and submit their orders through our platform" },
              { so: "Macaamiisha u sharaxo qaybaha alaabta iyo gaadiidka", en: "Explain product categories, sourcing, and shipping to customers" },
              { so: "Raadi wax lagu kordhin karo tayada adeegga", en: "Identify ways to improve our service quality" },
              { so: "U shaqee guri, xafiis, ama meel kastaba ha noqotee", en: "Work from home, office, or any location of your choice" },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-[#1e2d5a] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-sm font-medium text-foreground">{item.so}</span>
                  <span className="text-xs text-muted-foreground ml-1">— {item.en}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Benefits */}
      <div className="max-w-3xl mx-auto px-5 pt-8 pb-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
        >
          <h2 className="text-2xl font-extrabold text-center mb-1">Faa'iidooyinka</h2>
          <p className="text-sm text-muted-foreground text-center mb-8">Benefits of becoming an agent</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BENEFITS.map((b, i) => {
              const Icon = b.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05, duration: 0.35 }}
                  className={`border rounded-2xl p-4 flex items-start gap-3 ${b.color}`}
                >
                  <div className="flex-shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{b.so} <span className="font-normal text-xs opacity-75">/ {b.en}</span></p>
                    <p className="text-xs mt-0.5">{b.detail}</p>
                    <p className="text-xs opacity-70">{b.detailEn}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* How it works */}
      <div className="max-w-3xl mx-auto px-5 pt-10 pb-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <h2 className="text-2xl font-extrabold text-center mb-1">Sidee u Shaqeeyaa?</h2>
          <p className="text-sm text-muted-foreground text-center mb-8">How does it work?</p>
          <div className="space-y-4">
            {HOW_IT_WORKS.map((s, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#1e2d5a] text-white flex items-center justify-center text-sm font-extrabold">
                  {s.step}
                </div>
                <div className="flex-1 pt-1.5">
                  <p className="font-bold text-sm">{s.so} <span className="font-normal text-muted-foreground">/ {s.en}</span></p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.detail}</p>
                  <p className="text-xs text-muted-foreground/70">{s.detailEn}</p>
                </div>
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden sm:block absolute ml-5 mt-10 w-0.5 h-8 bg-[#1e2d5a]/20" />
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Service areas */}
      <div className="max-w-3xl mx-auto px-5 pt-10 pb-4">
        <div className="bg-gradient-to-br from-purple-50 to-blue-50 border border-purple-100 rounded-2xl p-6">
          <h3 className="font-bold text-base mb-1 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-purple-600" />
            Gobollada la adeegayo / Service Areas
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
            {[
              "Hargeisa", "Berbera", "Burao", "Borama", "Las Anod", "Zeila",
              "UK & Europe", "North America", "Gulf Region",
            ].map((area) => (
              <div key={area} className="text-xs bg-white border border-purple-100 rounded-full px-3 py-1.5 text-center font-medium text-purple-900">
                {area}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Haddaad ka tirsantahay meel kale, codsigaaga waa la diri karaa — dalacyada cusub ayaan kala hadli doonaa.
          </p>
          <p className="text-xs text-muted-foreground">
            Not on the list? Apply anyway — we consider new areas on a case-by-case basis.
          </p>
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-3xl mx-auto px-5 pt-10 pb-2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
          className="bg-[#1e2d5a] text-white rounded-3xl p-8 text-center space-y-4"
        >
          <div className="w-14 h-14 bg-amber-300 rounded-full flex items-center justify-center mx-auto">
            <BadgeCheck className="w-7 h-7 text-black" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">Diyaar u tahay? / Ready to apply?</h2>
            <p className="text-white/70 text-sm mt-1">
              Buuxi foomka adigoo dhowaad 5 daqiiqo qasba. Kooxdeenu waxay kula soo xidhiidhi doontaa
              24 saacadood gudahood.
            </p>
            <p className="text-white/50 text-xs mt-0.5">
              Fill out our quick application. Our team will reach out within 24 hours.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Link href="/agent-apply">
              <Button
                size="lg"
                className="rounded-full bg-amber-400 hover:bg-amber-300 text-black font-bold px-8 gap-2"
              >
                Codsii Hada / Apply Now
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <a href={waLink} target="_blank" rel="noopener noreferrer">
              <Button
                size="lg"
                variant="outline"
                className="rounded-full border-white/30 text-white hover:bg-white/10 gap-2 px-6"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                Su'aal Weydii / Ask a Question
              </Button>
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
