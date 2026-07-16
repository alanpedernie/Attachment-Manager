import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Users, DollarSign, TrendingUp, Smartphone, Clock,
  CheckCircle2, ChevronRight, Star, Briefcase,
} from "lucide-react";

const AGENT_FAQ = [
  {
    q_so: "Sidee wakiilku u shaqeeyaa?",
    q_en: "How does the agent role work?",
    a_so: "Wakiilku wuxuu caawiyaa macaamiisha ku dhow si ay u galaan dalabada alaabta caalamka. Wakiilku wuxuu macmiilka soo gudbiyaa, wuxuu ka caawiyaa faahfaahinta dalabka, oo wuxuu raadiyaa xaaladda dalabka.",
    a_en: "An agent helps nearby customers place international product orders. The agent introduces customers, assists with order details, and follows up on order status.",
  },
  {
    q_so: "Sidee lacagta loo qaataa?",
    q_en: "How do agents get paid?",
    a_so: "Gunnooyinka waxaa lagu bixiyaa markii dalabka la dhammaystiro oo alaabtu gaarsiiso. Lacagta waxaa loo diri karaa xisaabka lacagta ee mobaylka.",
    a_en: "Commission is paid after an order is fully completed and delivered. Payment is sent to the agent's mobile money account.",
  },
  {
    q_so: "Maxaa dhacaa haddii macmiilku joojiyaa dalabkiisa?",
    q_en: "What happens if a customer cancels their order?",
    a_so: "Haddii dalabka la joojiyaa kahor lacag-bixinta, gunnada lama bixin doono. Haddii dalabku noqdo kadib lacag-bixinta, xaaladda waxaa lagu go'aamiyaa siyaasadda dib-u-celinta.",
    a_en: "If the order is cancelled before payment, no commission is earned. If cancelled after payment, the situation is handled according to the refund policy.",
  },
  {
    q_so: "Ma u baahan tahay xafiis aad ka shaqeyso?",
    q_en: "Do I need an office to work as an agent?",
    a_so: "Maya. Wakiilladu waxay ka shaqeyn karaan meel kasta oo Somaliland ah — telefoonka iyo internetka kaliya ayaa loo baahan yahay.",
    a_en: "No. Agents can work from anywhere in Somaliland — all you need is a phone and basic internet access.",
  },
  {
    q_so: "Intee gunnada ah?",
    q_en: "How much commission do agents earn?",
    a_so: "Gunnooyinka waxaa lagu go'aamiyaa heshiis gaar ah marka aad codsato. Wakiillada firfircoon waxay u tartami karaan heerarka gunnada ee sare.",
    a_en: "Commission rates are agreed individually when you apply. Active agents can qualify for higher commission tiers over time.",
  },
];

export default function AgentsProgramme() {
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
        <span className="text-sm font-medium text-muted-foreground">Barnaamijka Wakiilka — Agents Programme</span>
      </div>

      {/* Hero */}
      <section className="bg-[hsl(221,60%,22%)] text-white py-16 sm:py-20 text-center px-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">Barnaamijka Wakiilka</p>
        <h1 className="text-3xl sm:text-5xl font-extrabold mb-3">Agents Programme</h1>
        <p className="text-white/70 text-base sm:text-lg max-w-xl mx-auto">
          Noqo qayb ka mid ah shabakadeenna — caawi macaamiisha, kasb gunnada.
        </p>
        <p className="text-white/40 text-sm max-w-xl mx-auto mt-1">
          Join our agent network — help customers in your community and earn commission on every completed order.
        </p>
        <Button asChild size="lg" className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold px-8 mt-8">
          <Link href="/become-agent">
            Codso Noqashada Wakiil — Apply Now
            <ChevronRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </section>

      <main className="flex-1">
        {/* What an Agent Does */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Hawsha Wakiilka</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6">What an Agent Does</h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                {
                  icon: Users,
                  so: "Caawi Macaamiisha",
                  en: "Help customers in your area place international orders",
                },
                {
                  icon: Briefcase,
                  so: "Dhexdhexaadi Xiriirka",
                  en: "Assist with order details and supplier communication",
                },
                {
                  icon: DollarSign,
                  so: "Kasb Gunno",
                  en: "Earn commission on every successfully completed order",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="rounded-2xl border bg-[hsl(40,20%,98%)] p-6 text-center">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <p className="font-bold text-sm mb-1">{item.so}</p>
                    <p className="text-xs text-muted-foreground">{item.en}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How Agents Earn */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Dakhliga Wakiilka</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-5">How Agents Earn</h2>
            <div className="rounded-2xl border bg-white px-6 py-5">
              <p className="font-bold text-foreground leading-relaxed mb-3">
                Wakiillada waxay helaan gunno ka yimaadda dalabaadyada dhammaystiran ee macaamiisha ay caawiyeen. Gunnooyinka waxaa lagu go'aamiyaa heshiis gaar ah. Ma jirto mushahaar go'an — dakhligu waxa uu ku xidnaanayaa hawsha aad qabanaysid.
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Agents earn commission on completed orders from customers they assist. Commission rates are agreed individually. There is no fixed salary — earnings depend on the work you do.
              </p>
            </div>
          </div>
        </section>

        {/* Growth Incentive */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <div className="flex items-start gap-4">
              <TrendingUp className="h-6 w-6 text-amber-500 shrink-0 mt-1" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-1">Kobcinta</p>
                <h2 className="text-xl font-extrabold mb-3">Growth Incentives</h2>
                <p className="text-sm font-semibold text-foreground mb-2">
                  Wakiillada firfircoon waxay u tartami karaan heerarka gunnada ee sare, tababar gaar ah, iyo meel hore oo dhammaan dalabka cusub lagu muujiyo.
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Active agents can qualify for higher commission tiers over time, receive exclusive training and resources, and get priority placement in our agent listings.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Agent Benefits */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Faa'iidooyinka</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6">Agent Benefits</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { icon: Clock,        so: "Wakhtiga Xorriyada",          en: "Flexible hours — work when it suits you" },
                { icon: Smartphone,   so: "Meel kasta shaqey",            en: "Work from anywhere in Somaliland with a phone" },
                { icon: Users,        so: "Taageero laba af ah",          en: "Dedicated Somali and English support team" },
                { icon: Star,         so: "Dashboard gaar ah",            en: "Your own agent dashboard to track earnings and orders" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="flex items-start gap-4 rounded-2xl border bg-white px-5 py-4">
                    <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground">{item.so}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Requirements */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Shuruudaha</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-5">Requirements</h2>
            <div className="space-y-3">
              {[
                { so: "Xiriir wanaagsan iyo latalinta",         en: "Good communication and interpersonal skills" },
                { so: "Telefoon iyo internet-gal aasaasi ah", en: "Basic phone and internet access" },
                { so: "Daacadnimada iyo kalsooni",              en: "Honesty and reliability — our customers trust you" },
                { so: "Diyaargarownimada in la barto",          en: "Willingness to learn and follow our process" },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl border bg-[hsl(40,20%,98%)] px-4 py-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.so}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.en}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Application Process */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Codsashada</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-6">Application Process</h2>
            <div className="flex flex-col gap-0">
              {[
                { n: "1", so: "Codso onliin", en: "Apply online via the form below" },
                { n: "2", so: "Dib-u-eegis (ilaa 5 maalmood shaqo)", en: "We review your application — up to 5 working days" },
                { n: "3", so: "Heshiis", en: "Sign the agent agreement" },
                { n: "4", so: "Bilow!", en: "Start helping customers and earning commission" },
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="flex flex-col items-center shrink-0">
                    <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">{step.n}</div>
                    {i < 3 && <div className="w-px h-8 bg-border" />}
                  </div>
                  <div className="pb-4">
                    <p className="font-semibold text-sm text-foreground">{step.so}</p>
                    <p className="text-xs text-muted-foreground">{step.en}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Agent FAQ */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <div className="text-center mb-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Su'aalaha</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Agent FAQ</h2>
            </div>
            <div className="space-y-4">
              {AGENT_FAQ.map((item, i) => (
                <div key={i} className="rounded-2xl border bg-[hsl(40,20%,98%)] px-5 py-4">
                  <p className="font-bold text-sm text-foreground mb-0.5">{item.q_so}</p>
                  <p className="text-xs font-semibold text-amber-600 mb-3">{item.q_en}</p>
                  <p className="text-sm text-foreground/80 leading-relaxed mb-1">{item.a_so}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.a_en}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 sm:py-20 bg-[hsl(221,60%,22%)] text-white text-center px-4">
          <Users className="h-10 w-10 text-amber-400 mx-auto mb-4" />
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">Codso Noqashada Wakiil</h2>
          <p className="text-white/70 text-base mb-6 max-w-lg mx-auto">
            Apply to Become an Agent — join our growing network and start earning commission today.
          </p>
          <Button asChild size="lg" className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold px-8">
            <Link href="/become-agent">
              Codso Noqashada Wakiil — Apply to Become an Agent
              <ChevronRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="bg-[hsl(221,60%,18%)] text-white/40 py-6 text-center text-xs">
        Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
      </footer>
    </div>
  );
}
