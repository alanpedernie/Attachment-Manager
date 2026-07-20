import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useQuery } from "@tanstack/react-query";
import { Mail, MessageCircle, Clock, CheckCircle2, ExternalLink } from "lucide-react";
import type { WaContact } from "@/components/WhatsAppPicker";
import { formatWaDisplay } from "@/components/WhatsAppPicker";

const BASE = import.meta.env.BASE_URL;

const FLAG: Record<string, string> = {
  somaliland: "🇸🇴",
  denmark: "🇩🇰",
  global: "🌍",
};

function useWaContacts() {
  return useQuery<WaContact[]>({
    queryKey: ["admin-wa-contacts-public"],
    queryFn: async () => {
      const res = await fetch(`${BASE}api/settings/whatsapp-contacts`);
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

export default function Contact() {
  usePageMeta({ title: "Nala Xiriir — Contact Us", description: "Contact Dalbo iyo Faa'iido by WhatsApp, phone or email. We're happy to help with your international order.", path: "/contact" });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const { data: waContacts = [], isLoading: waLoading } = useWaContacts();

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      await fetch(`${BASE}api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
    } catch {
      // Non-fatal — show success regardless so the user isn't left stuck
    } finally {
      setSending(false);
      setSubmitted(true);
    }
  }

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
        <span className="text-sm font-medium text-muted-foreground">Nala Xiriir — Contact Us</span>
      </div>

      {/* Hero */}
      <section className="bg-[hsl(221,60%,22%)] text-white py-14 sm:py-16 text-center px-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">Nala Xiriir</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-2">Contact Us</h1>
        <p className="text-white/60 text-sm max-w-lg mx-auto">
          Waxaanu halkan u joognaynaa — Soomaali ama Ingiriisi. / We are here to help — in Somali or English.
        </p>
      </section>

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 sm:px-6 max-w-3xl space-y-6">

          {/* Email */}
          <a
            href="mailto:support@dalboiyofaido.com"
            className="flex items-start gap-4 rounded-2xl border bg-white px-5 py-5 hover:border-primary/40 hover:shadow-sm transition-all"
          >
            <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-bold text-sm text-foreground mb-0.5">Iimeyl — Email</p>
              <p className="text-xs text-amber-600 font-semibold">support@dalboiyofaido.com</p>
              <p className="text-xs text-muted-foreground mt-1">Ku qor su'aashaada — waxaanu uga jawaabaa sida ugu dhaqsaha badan.</p>
              <p className="text-[10px] text-muted-foreground/60">Send us your question — we reply as quickly as we can.</p>
            </div>
          </a>

          {/* WhatsApp contacts */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              <p className="font-bold text-sm">WhatsApp — Dooro koox / Choose a team</p>
            </div>

            {waLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-[72px] rounded-2xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : waContacts.length === 0 ? (
              /* Fallback single link if table is empty */
              <a
                href="https://wa.me/252633873279"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 rounded-2xl border bg-white px-5 py-5 hover:border-emerald-300 hover:shadow-sm transition-all"
              >
                <div className="h-11 w-11 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                  <MessageCircle className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="font-bold text-sm text-foreground mb-0.5">WhatsApp</p>
                  <p className="text-xs text-emerald-600 font-semibold">+252 63 3873279</p>
                </div>
              </a>
            ) : (
              <div className="space-y-2.5">
                {waContacts.map((c) => (
                  <a
                    key={c.id}
                    href={`https://wa.me/${c.number}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-all px-5 py-4"
                  >
                    <span className="text-2xl leading-none shrink-0">{FLAG[c.region ?? "global"] ?? "📞"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-emerald-900 leading-tight">{c.nameSo}</p>
                      <p className="text-xs text-emerald-700">{c.nameEn}</p>
                      <p className="text-xs text-emerald-600 font-mono mt-0.5">{formatWaDisplay(c.number)}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-emerald-500 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Response time & hours */}
          <div className="rounded-2xl border bg-amber-50 border-amber-200 px-5 py-4">
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-foreground mb-1">
                  Waxaan uga jawaabaa su'aalaha sida ugu dhaqsaha badan. Ma haysano shaqaalaha 24/7 ah.
                </p>
                <p className="text-xs text-muted-foreground mb-3">
                  We respond to enquiries as quickly as possible. We are not a 24/7 service.
                </p>
                <p className="text-xs font-semibold text-foreground">
                  Saacadaha adeegga: Isniin – Jimce, 8am – 6pm (Wakhtiga Somaliland)
                </p>
                <p className="text-xs text-muted-foreground">
                  Service hours: Monday – Friday, 8am – 6pm (Somaliland time)
                </p>
              </div>
            </div>
          </div>

          {/* Contact form */}
          <div className="rounded-2xl border bg-white px-6 py-6">
            <h2 className="text-lg font-extrabold mb-1">Noogu soo dir farriin</h2>
            <p className="text-sm text-muted-foreground mb-5">Send us a message</p>

            {submitted ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                <p className="font-bold text-foreground">Mahadsanid! Farrintaada waa la helay.</p>
                <p className="text-sm text-muted-foreground">Thank you — we will be in touch as soon as possible.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Magacaaga — Your Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      required
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Magacaaga / Your name"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Iimaylka — Email <span className="text-destructive">*</span>
                    </label>
                    <input
                      required
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="email@example.com"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-foreground mb-1.5">
                      Taleefanka / WhatsApp <span className="text-muted-foreground font-normal">(optional)</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+252 63 xxxxxxx"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Mawduuca — Subject <span className="text-destructive">*</span>
                  </label>
                  <select
                    required
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                  >
                    <option value="">Dooro mawduuca — Select a subject</option>
                    <option value="order">Dalabka — Order enquiry</option>
                    <option value="quote">Qiimaha — Quote question</option>
                    <option value="delivery">Gaarsiinta — Delivery</option>
                    <option value="payment">Lacag-bixinta — Payment</option>
                    <option value="agent">Wakiilnimada — Agent application</option>
                    <option value="other">Kale — Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Farrintaada — Message <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    required
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    rows={5}
                    placeholder="Farrintaada ku qor... / Write your message here..."
                    className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={sending}
                  className="w-full bg-[hsl(221,60%,22%)] hover:bg-[hsl(221,60%,18%)] text-white font-bold h-11 disabled:opacity-60"
                >
                  {sending ? "Diraya… / Sending…" : "Dir Farrintaada — Send Message"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="bg-[hsl(221,60%,18%)] text-white/40 py-6 text-center text-xs">
        Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
      </footer>
    </div>
  );
}
