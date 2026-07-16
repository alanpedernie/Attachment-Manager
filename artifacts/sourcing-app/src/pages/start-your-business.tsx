/**
 * Start Your Dream Business — Bilow Ganacsigaaga
 *
 * Public landing page + 4-step authenticated form.
 * Framework page: content and features can be expanded later.
 */

import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { authedFetch } from "@/lib/authed-fetch";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Store, ChefHat, Coffee, Shirt, Sparkles, Scissors, Cpu, Leaf, Beef, HelpCircle,
  ArrowRight, ArrowLeft, CheckCircle2, Globe, ShieldCheck, TrendingUp, Loader2,
} from "lucide-react";

// ── business type config ────────────────────────────────────────────────────

type BusinessType = {
  value: string;
  so: string;
  en: string;
  icon: React.ReactNode;
};

const BUSINESS_TYPES: BusinessType[] = [
  { value: "grocery_shop",  so: "Dukaan Raashiin",  en: "Grocery Shop",   icon: <Store className="h-5 w-5" /> },
  { value: "restaurant",    so: "Makhaayadda",      en: "Restaurant",     icon: <ChefHat className="h-5 w-5" /> },
  { value: "cafe",          so: "Kafeedhka",        en: "Cafe",           icon: <Coffee className="h-5 w-5" /> },
  { value: "clothing_shop", so: "Dukaan Dharka",    en: "Clothing Shop",  icon: <Shirt className="h-5 w-5" /> },
  { value: "beauty_salon",  so: "Beauty Salon",     en: "Beauty Salon",   icon: <Sparkles className="h-5 w-5" /> },
  { value: "barber",        so: "Xiriidhka",        en: "Barber",         icon: <Scissors className="h-5 w-5" /> },
  { value: "electronics",   so: "Elektarooniks",    en: "Electronics",    icon: <Cpu className="h-5 w-5" /> },
  { value: "farm",          so: "Beer / Beeraha",   en: "Farm",           icon: <Leaf className="h-5 w-5" /> },
  { value: "livestock",     so: "Xoolaha",          en: "Livestock",      icon: <Beef className="h-5 w-5" /> },
  { value: "other",         so: "Kale",             en: "Other",          icon: <HelpCircle className="h-5 w-5" /> },
];

// ── form state ──────────────────────────────────────────────────────────────

type FormState = {
  businessType: string;
  budgetUsd: string;
  description: string;
};

const INITIAL_FORM: FormState = { businessType: "", budgetUsd: "", description: "" };

// ── component ───────────────────────────────────────────────────────────────

export default function StartYourBusiness() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  // 0 = landing; 1-3 = form steps; 4 = success
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  // ── step navigation ──

  function startForm() {
    if (!user) {
      navigate("/login");
      return;
    }
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function next() {
    setStep((s) => Math.min(s + 1, 3));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function back() {
    setStep((s) => Math.max(s - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── submission ──

  async function handleSubmit() {
    if (!user) { navigate("/login"); return; }

    setSubmitting(true);
    try {
      const res = await authedFetch("/api/business-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessType: form.businessType,
          budgetUsd:    Number(form.budgetUsd),
          description:  form.description,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error ?? "Submission failed");
      }
      setStep(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error", description: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  // ── step 1 validation ──
  const step1Valid = form.businessType !== "";
  const step2Valid = form.budgetUsd !== "" && Number(form.budgetUsd) > 0;
  const step3Valid = form.description.trim().length >= 10;

  const selectedType = BUSINESS_TYPES.find((b) => b.value === form.businessType);

  // ── render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col bg-background">

      {/* ── Hero / Landing ─────────────────────────────────────────────── */}
      <section className="bg-[hsl(221,60%,22%)] text-white py-16 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <Badge className="mb-4 bg-amber-400 text-black font-semibold px-3 py-1">
            Cusub — New
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
            Bilow Ganacsigaaga
          </h1>
          <p className="text-lg font-semibold text-white/90 mb-1">
            Start Your Dream Business
          </p>
          <p className="text-white/70 text-sm max-w-lg mx-auto mb-8">
            Dalbo iyo Faa'iido waxay kaa caawineysaa inaad hesho qalab iyo alaab ganacsi oo tayo leh
            iibiyeyaasha caalamka ah — qiimaha macquulka ah.
          </p>
          <p className="text-white/50 text-xs max-w-lg mx-auto mb-8">
            Dalbo helps entrepreneurs source quality business equipment and stock from international
            suppliers at competitive prices.
          </p>

          {step === 0 && (
            <Button
              onClick={startForm}
              size="lg"
              className="bg-amber-400 hover:bg-amber-500 text-black font-bold px-8 py-3 text-base"
            >
              Bilow Hadda — Start Now <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      </section>

      <div className="max-w-2xl mx-auto w-full px-4 py-10 flex-1">

        {/* ── Multi-step form ────────────────────────────────────────────── */}
        {step >= 1 && step <= 3 && (
          <div className="mb-12">
            {/* Progress indicator */}
            <div className="flex items-center gap-2 mb-8">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center gap-2 flex-1">
                  <div
                    className={`flex items-center justify-center h-8 w-8 rounded-full text-sm font-bold border-2 shrink-0 transition-colors ${
                      s < step
                        ? "bg-green-600 border-green-600 text-white"
                        : s === step
                        ? "bg-[hsl(221,60%,22%)] border-[hsl(221,60%,22%)] text-white"
                        : "bg-background border-muted text-muted-foreground"
                    }`}
                  >
                    {s < step ? <CheckCircle2 className="h-4 w-4" /> : s}
                  </div>
                  {s < 3 && (
                    <div className={`h-0.5 flex-1 ${s < step ? "bg-green-600" : "bg-muted"}`} />
                  )}
                </div>
              ))}
            </div>

            {/* Step 1 — Business type */}
            {step === 1 && (
              <div>
                <h2 className="text-xl font-bold mb-1">
                  Nooca Ganacsiga — Business Type
                </h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Nooca ganacsiga oo dooro. / Select the type of business you want to start.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {BUSINESS_TYPES.map((b) => (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, businessType: b.value }))}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                        form.businessType === b.value
                          ? "border-[hsl(221,60%,22%)] bg-[hsl(221,60%,22%)]/5 font-semibold"
                          : "border-border hover:border-muted-foreground/40"
                      }`}
                    >
                      <span className="shrink-0 text-[hsl(221,60%,22%)]">{b.icon}</span>
                      <span className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold leading-tight">{b.so}</span>
                        <span className="text-xs text-muted-foreground leading-tight">{b.en}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <Button
                  className="mt-6 w-full"
                  disabled={!step1Valid}
                  onClick={next}
                >
                  Xiga — Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Step 2 — Budget */}
            {step === 2 && (
              <div>
                <h2 className="text-xl font-bold mb-1">
                  Miisaaniyadda — Budget
                </h2>
                <Card className="mb-5 border-amber-200 bg-amber-50">
                  <CardContent className="py-3 px-4 text-sm">
                    <p className="font-semibold text-amber-900 mb-0.5">
                      Kaliya ku dar lacagta alaabta iyo qalab-ka ah. Ha ku darin kiro ama mushaar.
                    </p>
                    <p className="text-amber-800/80 text-xs">
                      Only include the amount available for products and equipment.
                      Do not include rent or salaries.
                    </p>
                  </CardContent>
                </Card>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">$</span>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="0"
                    value={form.budgetUsd}
                    onChange={(e) => setForm((f) => ({ ...f, budgetUsd: e.target.value }))}
                    className="pl-7 text-lg font-semibold"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">USD</span>
                </div>
                <div className="flex gap-3 mt-6">
                  <Button variant="outline" onClick={back} className="flex-1">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Hore — Back
                  </Button>
                  <Button className="flex-1" disabled={!step2Valid} onClick={next}>
                    Xiga — Next <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3 — Description + submit */}
            {step === 3 && (
              <div>
                <h2 className="text-xl font-bold mb-1">
                  Faahfaahinta — Describe Your Business
                </h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Noo sheeg wax dheeraad ah ganacsigaaga. Maxaad rabta inaad iibiso? Goormaa bilaabi
                  doontaa? / Tell us more about your business idea. What do you want to sell? When
                  are you planning to start?
                </p>
                <Textarea
                  rows={6}
                  placeholder="Ganacsigeygu waa..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground mt-1 text-right">
                  {form.description.trim().length} / 5000
                </p>

                {/* Summary */}
                <Card className="mt-5 bg-muted/40">
                  <CardContent className="py-4 px-5 space-y-2 text-sm">
                    <p className="font-semibold text-xs text-muted-foreground uppercase tracking-wide mb-2">
                      Kooban — Summary
                    </p>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Nooca Ganacsiga</span>
                      <span className="font-semibold">
                        {selectedType ? `${selectedType.so} / ${selectedType.en}` : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Miisaaniyadda</span>
                      <span className="font-semibold">${Number(form.budgetUsd).toLocaleString()} USD</span>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex gap-3 mt-5">
                  <Button variant="outline" onClick={back} className="flex-1">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Hore — Back
                  </Button>
                  <Button
                    className="flex-1 bg-[hsl(221,60%,22%)] hover:bg-[hsl(221,60%,18%)]"
                    disabled={!step3Valid || submitting}
                    onClick={handleSubmit}
                  >
                    {submitting ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Diraya…</>
                    ) : (
                      <>Dir Codsiga — Submit <ArrowRight className="ml-2 h-4 w-4" /></>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Success ───────────────────────────────────────────────────── */}
        {step === 4 && (
          <Card className="mb-12 border-green-200 bg-green-50">
            <CardContent className="py-10 px-6 text-center">
              <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Codsigaaga La Helay!</h2>
              <p className="text-green-800 font-medium mb-1">Your request has been received.</p>
              <p className="text-sm text-green-700/80 max-w-sm mx-auto mb-6">
                Xulashadaada ayaan dib u eegi doonaa oo dhawaan kula soo xiriiri doonaa.
                We will review your submission and get in touch soon.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button asChild variant="outline">
                  <Link href="/">Bogga Hore — Home</Link>
                </Button>
                <Button
                  onClick={() => { setStep(0); setForm(INITIAL_FORM); }}
                  className="bg-[hsl(221,60%,22%)]"
                >
                  Codso Kale — Submit Another
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── Entrepreneur Benefits (placeholder) ───────────────────────── */}
        {step !== 4 && (
          <section>
            <h2 className="text-xl font-bold mb-1">
              Faa'iidooyinka Ganacsatada
            </h2>
            <p className="text-sm text-muted-foreground mb-5">
              Entrepreneur Benefits
            </p>

            <Card className="border-[hsl(221,60%,22%)]/20 bg-[hsl(221,60%,22%)]/3">
              <CardContent className="py-6 px-5">
                <div className="flex gap-4">
                  <div className="shrink-0 h-10 w-10 rounded-full bg-[hsl(221,60%,22%)] flex items-center justify-center">
                    <Globe className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm mb-1">
                      Iibiyeyaasha Caalamka — International Suppliers
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Dalbo works with international suppliers to help entrepreneurs obtain better
                      pricing whenever possible.
                    </p>
                    <p className="text-xs text-muted-foreground/70 mt-1">
                      Dalbo waxay la shaqeysaa iibiyeyaasha caalamka ah si ay uga caawiso
                      ganacsatada helitaanka qiimaha ka fiican ee suurtagalka ah.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Placeholder cards for future benefits — ready for content */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <Card className="border-dashed border-muted-foreground/25 bg-muted/20">
                <CardContent className="py-5 px-5 flex gap-3 items-start">
                  <ShieldCheck className="h-5 w-5 text-muted-foreground/50 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground/70">
                      Xaqiijinta Tayada — Quality Verification
                    </p>
                    <p className="text-xs text-muted-foreground/50 mt-0.5">Coming soon</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-dashed border-muted-foreground/25 bg-muted/20">
                <CardContent className="py-5 px-5 flex gap-3 items-start">
                  <TrendingUp className="h-5 w-5 text-muted-foreground/50 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground/70">
                      Kordhinta Ganacsiga — Growth Support
                    </p>
                    <p className="text-xs text-muted-foreground/50 mt-0.5">Coming soon</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        )}
      </div>

      {/* ── Footer note ───────────────────────────────────────────────────── */}
      <footer className="border-t py-6 text-center text-xs text-muted-foreground px-4">
        <p>Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com</p>
        <div className="flex justify-center gap-4 mt-2">
          <Link href="/" className="hover:underline">Bogga Hore</Link>
          <Link href="/contact" className="hover:underline">Xiriir — Contact</Link>
          <Link href="/faq" className="hover:underline">Su'aalaha — FAQ</Link>
        </div>
      </footer>
    </div>
  );
}
