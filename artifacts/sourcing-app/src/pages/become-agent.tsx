import { useState, useRef } from "react";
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
import { Progress } from "@/components/ui/progress";
import { Loader2, CheckCircle2, ArrowRight, Users, TrendingUp, Award, Upload, X, FileText } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  "Dharka (Clothing)", "Kabo (Shoes)", "Boogash (Bags)", "Elektiroonig (Electronics)",
  "Alaab guryeed (Furniture)", "Makiinadaha (Machinery)", "Carfiyo (Cosmetics)",
  "Xoolo-ganacsiga (Wholesale)", "Kale (Other)"
];
const LANGUAGES = ["Soomaali", "Af-Carabi (Arabic)", "Ingiriisi (English)", "Af-Galbeed (Amharic)"];

export default function BecomeAgent() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idFile, setIdFile] = useState<File | null>(null);
  const [idUploadPath, setIdUploadPath] = useState<string | null>(null);
  const [idUploading, setIdUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: "",
    mobileNumber: "",
    zaadNumber: "",
    edarahabNumber: "",
    whatsappNumber: "",
    city: "",
    district: "",
    businessName: "",
    experience: "",
    whyAgent: "",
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

  async function handleIdFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_MB = 10;
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`File too large (max ${MAX_MB}MB).`);
      return;
    }

    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPEG, PNG, WebP or PDF files are accepted.");
      return;
    }

    setIdFile(file);
    setIdUploading(true);
    setUploadProgress(10);

    try {
      // 1. Get presigned upload URL
      const urlRes = await fetch("/api/storage/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json();
      setUploadProgress(30);

      // 2. Upload directly to presigned URL
      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("Upload failed");
      setUploadProgress(100);
      setIdUploadPath(objectPath);
      toast.success("Dukumiintigii waa la soo geliyay — ID uploaded successfully.");
    } catch (err) {
      toast.error("ID upload failed. Please try again.");
      setIdFile(null);
      setIdUploadPath(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } finally {
      setIdUploading(false);
    }
  }

  function removeIdFile() {
    setIdFile(null);
    setIdUploadPath(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
        body: JSON.stringify({
          ...form,
          expectedCustomersMonthly: form.expectedCustomersMonthly ? parseInt(form.expectedCustomersMonthly) : null,
          idDocumentPath: idUploadPath ?? undefined,
        }),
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
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h2 className="text-xl font-semibold">Gal si aad u codsato</h2>
          <p className="text-muted-foreground text-sm">Sign in first to submit your agent application.</p>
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

  if (["agent", "senior_agent", "staff"].includes(user.role ?? "")) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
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

              {/* ── Personal info ── */}
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Macluumaadka shakhsiga — Personal Information</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label><Bil so="Magaca buuxa sharciga *" en="Full Legal Name *" size="sm" /></Label>
                  <Input required value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} placeholder="Magaca buuxa" />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Lambarka telefoonka *" en="Phone Number *" size="sm" /></Label>
                  <Input required value={form.mobileNumber} onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))} placeholder="+252 63..." />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Magaalada *" en="City *" size="sm" /></Label>
                  <Input required value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Hargeysa, Berbera..." />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Degmada" en="District (optional)" size="sm" /></Label>
                  <Input value={form.district} onChange={e => setForm(f => ({ ...f, district: e.target.value }))} placeholder="Degmada" />
                </div>
              </div>

              {/* ── Payment numbers ── */}
              <div className="space-y-1 pt-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lambarka lacag-dajinta — Payment Numbers</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label><Bil so="Lambarka ZAAD *" en="ZAAD Number *" size="sm" /></Label>
                  <Input required value={form.zaadNumber} onChange={e => setForm(f => ({ ...f, zaadNumber: e.target.value }))} placeholder="e.g. 3842995" />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Lambarka E-Dahab" en="E-Dahab Number (optional)" size="sm" /></Label>
                  <Input value={form.edarahabNumber} onChange={e => setForm(f => ({ ...f, edarahabNumber: e.target.value }))} placeholder="e.g. 7654321" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label><Bil so="Lambarka WhatsApp (ikhtiyaari)" en="WhatsApp Number (optional)" size="sm" /></Label>
                  <Input value={form.whatsappNumber} onChange={e => setForm(f => ({ ...f, whatsappNumber: e.target.value }))} placeholder="+252 63..." />
                </div>
              </div>

              {/* ── Business info ── */}
              <div className="space-y-1 pt-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Macluumaadka ganacsiga — Business Information</p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label><Bil so="Magaca ganacsiga (ikhtiyaari)" en="Business / Shop Name (optional)" size="sm" /></Label>
                  <Input value={form.businessName} onChange={e => setForm(f => ({ ...f, businessName: e.target.value }))} placeholder="Magaca dukaanka ama ganacsiga" />
                </div>
                <div className="space-y-1.5">
                  <Label><Bil so="Khibradda ganacsiga hore" en="Previous business experience" size="sm" /></Label>
                  <Textarea
                    value={form.experience}
                    onChange={e => setForm(f => ({ ...f, experience: e.target.value }))}
                    placeholder="Sharax khibradda ganacsiga, iibka, ama xiriirka macaamiisha... (Describe your business, sales, or customer service experience)"
                    rows={3}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1">
                    <Bil so="Maxaad uga rabtaa inaad wakiil noqoto? *" en="Why do you want to become an agent? *" size="sm" />
                  </Label>
                  <Textarea
                    required
                    value={form.whyAgent}
                    onChange={e => setForm(f => ({ ...f, whyAgent: e.target.value }))}
                    placeholder="Sharax sababta aad rabto inaad wakiil noqoto... (Explain why you want to become a Dalbo iyo Faa'iido agent)"
                    rows={3}
                  />
                </div>
              </div>

              {/* ── Languages ── */}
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

              {/* ── Categories ── */}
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

              {/* ── National ID upload ── */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label><Bil so="Kaadhka aqoonsiga (ikhtiyaari)" en="National ID / Passport (optional)" size="sm" /></Label>
                  <p className="text-xs text-muted-foreground">Upload a photo or scan of your national ID, passport, or any government-issued ID. JPEG, PNG or PDF, max 10MB.</p>
                </div>

                {!idFile ? (
                  <div
                    className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/40 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p className="text-sm font-medium text-muted-foreground">Riix si aad u soo geliso — Click to upload</p>
                    <p className="text-xs text-muted-foreground mt-1">Kaadhka aqoonsiga, Passport, ama ID kasta oo rasmi ah</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={handleIdFileChange}
                    />
                  </div>
                ) : (
                  <div className="border rounded-xl p-4 bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{idFile.name}</p>
                        <p className="text-xs text-muted-foreground">{(idFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        {idUploading && (
                          <div className="mt-1.5">
                            <Progress value={uploadProgress} className="h-1.5" />
                          </div>
                        )}
                        {idUploadPath && !idUploading && (
                          <div className="flex items-center gap-1 mt-1">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            <span className="text-xs text-emerald-600">Soo gelinta guuleysatay — Uploaded</span>
                          </div>
                        )}
                      </div>
                      {!idUploading && (
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={removeIdFile}>
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                      {idUploading && <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />}
                    </div>
                  </div>
                )}
              </div>

              {/* ── Terms ── */}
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

              <Button type="submit" className="w-full" disabled={loading || idUploading}>
                {loading
                  ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Waa la gudbinayaa…</>
                  : <><Bil so="Dir codsiga" en="Submit Application" size="sm" className="flex-row gap-1" /><ArrowRight className="h-4 w-4 ml-2" /></>}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
