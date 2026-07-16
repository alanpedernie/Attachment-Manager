import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Search, BadgeCheck, Wallet, Truck, CheckCircle2,
  MapPin, HeadphonesIcon, Package, ChevronRight, ShieldCheck,
} from "lucide-react";

const ORDER_STATUSES = [
  { db: "pending_review",         so: "Codsi la helay — Sugida Dib-u-eegista",  en: "Request received — awaiting review"      },
  { db: "info_requested",         so: "Macluumaad Dheeraad ah La Raadiyay",     en: "More information requested from you"      },
  { db: "quoted",                 so: "Qiimaha La Diray",                        en: "Quote prepared and sent to you"           },
  { db: "accepted",               so: "La Aqbalay",                              en: "You approved the quote"                   },
  { db: "rejected",               so: "La Diiday",                               en: "Quote rejected by customer"               },
  { db: "payment_submitted",      so: "Lacagta La Gudbiyay",                     en: "Payment submitted — awaiting verification" },
  { db: "partial_payment",        so: "Lacag-bixin Qayb ah",                     en: "Partial payment received"                  },
  { db: "payment_verified",       so: "Lacagta La Xaqiijiyay",                   en: "Payment confirmed"                        },
  { db: "ordered",                so: "La Dalbaday Iibiyaha",                    en: "Product purchased from supplier"          },
  { db: "shipped",                so: "Diyaaradda/Markabka Ku Jira",             en: "Shipped — in transit to Somaliland"       },
  { db: "delivered",              so: "La Gaarsiyay",                            en: "Delivered to Somaliland"                  },
  { db: "cancellation_requested", so: "Joojinta La Codsaday",                   en: "Cancellation requested — under review"    },
  { db: "cancelled",              so: "La Joojiyay",                             en: "Order cancelled"                          },
];

export default function Customers() {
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
        <span className="text-sm font-medium text-muted-foreground">Macaamiisha — For Customers</span>
      </div>

      {/* Hero */}
      <section className="bg-[hsl(221,60%,22%)] text-white py-16 sm:py-20 text-center px-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">Macaamiisha</p>
        <h1 className="text-3xl sm:text-5xl font-extrabold mb-3">For Customers</h1>
        <p className="text-white/70 text-base sm:text-lg max-w-xl mx-auto">
          Wax walba oo aad u baahan tahay si aad u dalbasato alaabta adduunka — hal meeshaan.
        </p>
        <p className="text-white/40 text-sm max-w-xl mx-auto mt-1">
          Everything you need to source and order quality products from around the world — right here.
        </p>
      </section>

      <main className="flex-1">
        {/* What Customers Receive */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Adeegyada</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">What You Receive</h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { icon: Search,           so: "Raadinta Alaabta",              en: "Product sourcing from verified global suppliers" },
                { icon: BadgeCheck,       so: "Hubinta Tayada",                en: "Quality check before payment is requested" },
                { icon: Wallet,           so: "Qiime Cad",                     en: "Transparent quote with no hidden charges" },
                { icon: ShieldCheck,      so: "Lacag-bixin Ammaan",            en: "Secure payment via local and international methods" },
                { icon: Package,          so: "Raadraaca Dalabka",             en: "Order tracking from purchase to delivery" },
                { icon: Truck,            so: "Gaarsiin Maxalliga Bilaash",    en: "Free local delivery to your door in Somaliland" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="flex items-start gap-4 rounded-2xl border bg-[hsl(40,20%,98%)] px-5 py-4">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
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

        {/* Transparent Pricing */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Qiimaha Cad</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-5">Transparent Pricing</h2>
            <div className="rounded-2xl border bg-amber-50 border-amber-200 px-6 py-5 mb-6">
              <p className="font-bold text-foreground leading-relaxed mb-2">
                Qiimaha aad aragtid ayaa aad bixinaysaa. Kharash dheeraad ah oo aan lagu ogeysiinin ma jiro.
              </p>
              <p className="text-sm text-foreground/70 leading-relaxed mb-4">
                Qiimaha guudka ah waxa ku jira: qiimaha alaabta, kharashka rakaabka, kharashka adeegga, iyo dhoofinta maxalliga ah (haddii ay khuseyso).
              </p>
              <div className="border-t border-amber-200 pt-4">
                <p className="text-sm font-semibold text-foreground mb-1">The price you see is the price you pay. There are no surprise charges.</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  The total price includes: product cost, shipping, service fee, and local delivery (where applicable).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Order Tracking Timeline */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Raadraaca Dalabka</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Order Tracking</h2>
              <p className="text-muted-foreground text-sm mt-1">Waxaad arki kartaa halka dalabkaagu joogaa mar walba.</p>
            </div>
            <div className="relative flex flex-col gap-0">
              {ORDER_STATUSES.map((status, i) => (
                <div key={status.db} className="flex items-start gap-4">
                  {/* Connector */}
                  <div className="flex flex-col items-center shrink-0">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                      i === 0
                        ? "bg-primary border-primary text-white"
                        : "bg-white border-border text-muted-foreground"
                    }`}>
                      {i + 1}
                    </div>
                    {i < ORDER_STATUSES.length - 1 && (
                      <div className="w-px h-8 bg-border" />
                    )}
                  </div>
                  {/* Label */}
                  <div className="pb-6">
                    <p className="font-semibold text-sm text-foreground leading-snug">{status.so}</p>
                    <p className="text-xs text-muted-foreground">{status.en}</p>
                    <p className="text-[10px] text-muted-foreground/50 mt-0.5 font-mono">{status.db}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Support */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <div className="flex items-start gap-4 rounded-2xl border bg-white px-6 py-5">
              <HeadphonesIcon className="h-6 w-6 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-1">Taageerada</p>
                <h2 className="text-xl font-extrabold mb-3">Support</h2>
                <p className="text-sm font-semibold text-foreground leading-relaxed mb-2">
                  Waxaan heli kartaa taageero Soomaali iyo Ingiriisi. Dalbo kuma haysano shaqaalaha oo 24/7 ah, laakiin waxaan uga jawaabaa su'aalaha sida ugu dhaqsaha badan ee aan awoodno.
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  You can reach support in Somali or English. We are not a 24/7 call centre, but we respond to enquiries as quickly as we can.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <Link href="/contact">Nala Xiriir — Contact Us</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Home Delivery */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <div className="flex items-start gap-4">
              <MapPin className="h-6 w-6 text-amber-500 shrink-0 mt-1" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-1">Gaarsiinta</p>
                <h2 className="text-xl font-extrabold mb-3">Home Delivery</h2>
                <p className="text-sm font-semibold text-foreground mb-2">
                  Waxaan kuu gaarsiin doonaa alaabta albaabkaaga — bilaash ah gudaha Somaliland.
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  We deliver to your door in Somaliland — free local delivery is included in your order. No extra charge for the last mile.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Save on Shipping */}
        <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Rakaabka</p>
            <h2 className="text-xl font-extrabold mb-3">Save on Shipping</h2>
            <p className="text-sm font-semibold text-foreground mb-2">
              Waxaan isku daraa dalabyo badan si loo yareeyo kharashka rakaabka. Wadada ugu jaban ee la heli karo baan dooranaynaa.
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We combine shipments where possible and always find the cheapest available shipping route for you. You benefit from our buying power and supplier relationships.
            </p>
          </div>
        </section>

        {/* Customer Rights */}
        <section className="py-14 sm:py-16 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Xuquuqda Macmiilka</p>
            <h2 className="text-xl font-extrabold mb-5">Customer Rights</h2>
            <div className="space-y-3">
              {[
                {
                  so: "Waad joojin kartaa dalabkaaga kahor intaan lacagtu xaqiijin.",
                  en: "You can cancel your order before payment is confirmed — no charge.",
                },
                {
                  so: "Haddii alaabtu si khaldan u timid, nala soo xiriir si deg deg ah.",
                  en: "If the product arrives damaged or incorrect, contact us immediately and we will work to resolve it.",
                },
                {
                  so: "Dib-u-celinta lacagta waxa ay ku xidantahay xaaladda alaabta — arag siyaasadda dib-u-celinta.",
                  en: "Refunds depend on the circumstances — see our Refund Policy for details.",
                },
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
            <div className="mt-6 flex gap-3">
              <Button asChild variant="outline" size="sm">
                <Link href="/refund-policy">Refund Policy</Link>
              </Button>
              <Button asChild size="sm" className="bg-primary text-white">
                <Link href="/orders/new">
                  Bilow Dalab — Start Order
                  <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[hsl(221,60%,18%)] text-white/40 py-6 text-center text-xs">
        Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
      </footer>
    </div>
  );
}
