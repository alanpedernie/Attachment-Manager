import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Layout } from "@/components/layout";
import { Bil } from "@/components/bil";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle2, ArrowRight, Users, TrendingUp, Award } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = ["Dharka (Clothing)", "Kabo (Shoes)", "Boogash (Bags)", "Elektiroonig (Electronics)", "Alaab guryeed (Furniture)", "Makiinadaha (Machinery)", "Carfiyo (Cosmetics)", "Xoolo-ganacsiga (Wholesale)", "Kale (Other)"];
const LANGUAGES = ["Soomaali", "Af-Carabi (Arabic)", "Ingiriisi (English)", "Af-Galbeed (Amharic)"];

export default function BecomeAgent() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    mobileNumber: "",
    zaadNumber: "",
    whatsappNumber: "",
    city: "",
    district: "",
    businessName: "",
    experience: "",
    expectedCustomersMonthly: "",
    productCategories: [] as string[],
    languagesSpoken: [] as string[],
    agreedToTerms: false,
    agreedToPrivacy: false,
  });

  function toggleCategory(cat: string) {
    setForm(f => ({
      ...f,
      productCategories: f.productCategories.includes(cat)
        ? f.productCategories.filter(c => c !== cat)
        : [...f.productCategories, cat],
    }));
  }

  function toggleLanguage(lang: string) {
    setForm(f => ({
      ...f,
      languagesSpoken: f.languagesSpoken.includes(lang)
        ? f.languagesSpoken.filter(l => l !== lang)
        : [...f.languagesSpoken, lang],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.agreedToTerms || !form.agreedToPrivacy) {
      setError("You must agree to the terms and privacy policy.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agent/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, expectedCustomersMonthly: form.expectedCustomersMonthly ? parseInt(form.expectedCustomersMonthly) : null }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Submission failed");
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <h2 className="text-xl font-semibold mb-3">Gal si aad u codsato</h2>
          <p className="text-muted-foreground text-sm mb-6">Sign in first to submit your agent application.</p>
          <Link href="/login"><Button>Gal — Sign in</Button></Link>
        </div>
      </Layout>
    );
  }

  if (submitted || user.role === "agent_pending") {
    return (
      <Layout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <div className="flex justify-center"><CheckCircle2 className="h-16 w-16 text-primary" /></div>
          <h2 className="text-2xl font-bold">Codsigaaga waa la gudbiyay</h2>
          <p className="text-muted-foreground">Your application has been submitted and is under review.</p>
          <p className="text-sm text-muted-foreground">Waxaan kugu soo wari doonnaa marka la xaqiijin doono. We'll notify you when a decision is made.</p>
          <Button variant="outline" onClick={() => setLocation("/orders")}>Ku noqo dalabaadka — Back to Orders</Button>
        </div>
      </Layout>
    );
  }

  if (["agent", "senior_agent", "staff"].includes(user.role)) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <Badge className="mb-4">Wakiil aad u ansixantahay — Approved Agent</Badge>
          <p className="text-muted-foreground">Aad ayaad u ansixantahay. You are already an approved agent.</p>
          <Button className="mt-4" onClick={() => setLocation("/agent")}>Aad guddiga — Go to Agent Dashboard</Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Hero */}
        <div className="space-y-3">
          <Bil k="agent.becomeAgent" size="2xl" />
          <p className="text-muted-foreground">Dalbo iyo Faa'iido wakiil ahaan waxaad caawin kartaa macaamiisha inay alaab dalbadaan, waxaadna heli kartaa gunno marka dalabkooda la xaqiijiyo.</p>
          <p className="text-sm text-muted-foreground">As a Dalbo iyo Faa'iido agent, you help customers place orders and earn commission when their completed orders are verified.</p>
        </div>

        {/* Benefits */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: TrendingUp, so: "Celi gunno", en: "Earn commission on every verified order" },
            { icon: Users, so: "Macaamiisheyda", en: "Build your own customer base" },
            { icon: Award, so: "Wakiilka sare", en: "Upgrade to Senior Agent" },
          ].map((b, i) => (
            <Card key={i} className="text-center p-4">
              <b.icon className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="font-medium text-sm">{b.so}</p>
              <p className="text-xs text-muted-foreground">{b.en}</p>
            </Card>
          ))}
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle><Bil k="agent.application" size="lg" /></CardTitle>
            <CardDescription>Buuxi foomkaan oo dhan si codsigaagu loo eego. Fill in all required fields.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label><Bil so="Magaca buuxa sharciga" en="Full Legal Name" size="sm" /></Label>
                  <Input required value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} placeholder="Magaca buuxa" />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Lambarka telefoonka" en="Mobile Number" size="sm" /></Label>
                  <Input required value={form.mobileNumber} onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))} placeholder="+252 63..." />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Lambarka ZAAD" en="ZAAD Number" size="sm" /></Label>
                  <Input required value={form.zaadNumber} onChange={e => setForm(f => ({ ...f, zaadNumber: e.target.value }))} placeholder="e.g. 3842995" />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Lambarka WhatsApp" en="WhatsApp Number" size="sm" /></Label>
                  <Input value={form.whatsappNumber} onChange={e => setForm(f => ({ ...f, whatsappNumber: e.target.value }))} placeholder="+252 63..." />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Magaalada" en="City" size="sm" /></Label>
                  <Input required value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Hargeysa, Berbera..." />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Degmada" en="District (optional)" size="sm" /></Label>
                  <Input value={form.district} onChange={e => setForm(f => ({ ...f, district: e.target.value }))} placeholder="Degmada" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label><Bil so="Magaca ganacsiga (ikhtiyaari)" en="Business / Shop Name (optional)" size="sm" /></Label>
                  <Input value={form.businessName} onChange={e => setForm(f => ({ ...f, businessName: e.target.value }))} placeholder="Magaca dukaanka ama ganacsiga" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label><Bil so="Khibradda" en="Your experience (sales, customer service, etc.)" size="sm" /></Label>
                  <Textarea value={form.experience} onChange={e => setForm(f => ({ ...f, experience: e.target.value }))} placeholder="Sharax khibradda ganacsiga ama xiriirka macaamiisha..." rows={3} />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Macaamiisha la filaayo bishiiba" en="Expected new customers per month" size="sm" /></Label>
                  <Input type="number" min="1" value={form.expectedCustomersMonthly} onChange={e => setForm(f => ({ ...f, expectedCustomersMonthly: e.target.value }))} placeholder="5" />
                </div>
              </div>

              {/* Categories */}
              <div className="space-y-2">
                <Label><Bil so="Noocyada alaabta aad garaneyso" en="Product categories you understand" size="sm" /></Label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button key={cat} type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1 rounded-full text-xs border transition-colors ${form.productCategories.includes(cat) ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-muted-foreground hover:border-primary"}`}>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Languages */}
              <div className="space-y-2">
                <Label><Bil so="Luqadaha la hadlo" en="Languages spoken" size="sm" /></Label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map(lang => (
                    <button key={lang} type="button"
                      onClick={() => toggleLanguage(lang)}
                      className={`px-3 py-1 rounded-full text-xs border transition-colors ${form.languagesSpoken.includes(lang) ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-muted-foreground hover:border-primary"}`}>
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              {/* Agreements */}
              <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
                <div className="flex items-start gap-3">
                  <Checkbox id="terms" checked={form.agreedToTerms} onCheckedChange={v => setForm(f => ({ ...f, agreedToTerms: !!v }))} />
                  <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                    <span className="block">Waxaan aqbalay shurucudda</span>
                    <span className="text-xs text-muted-foreground">I agree to the agent terms and conditions of Dalbo iyo Faa'iido.</span>
                  </Label>
                </div>
                <div className="flex items-start gap-3">
                  <Checkbox id="privacy" checked={form.agreedToPrivacy} onCheckedChange={v => setForm(f => ({ ...f, agreedToPrivacy: !!v }))} />
                  <Label htmlFor="privacy" className="text-sm leading-relaxed cursor-pointer">
                    <span className="block">Waxaan aqbalay xeerka sirta</span>
                    <span className="text-xs text-muted-foreground">I agree to the privacy policy and data protection rules.</span>
                  </Label>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Waa la gudbinayaa…</> : <><Bil so="Dir codsiga" en="Submit Application" size="sm" className="flex-row gap-1" /><ArrowRight className="h-4 w-4 ml-2" /></>}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
