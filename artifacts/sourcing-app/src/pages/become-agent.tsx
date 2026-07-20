import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2, CheckCircle2, ArrowRight, Upload, X, FileText,
  Globe, Home, AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { PhoneInput } from "@/components/phone-input";
import { authedFetch } from "@/lib/authed-fetch";
import { ApplicationProgress } from "@/components/application-progress";

// ── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  "Dharka (Clothing)", "Kabo (Shoes)", "Boogash (Bags)", "Elektiroonig (Electronics)",
  "Alaab guryeed (Furniture)", "Makiinadaha (Machinery)", "Carfiyo (Cosmetics)",
  "Xoolo-ganacsiga (Wholesale)", "Kale (Other)",
];

const LANGUAGES = [
  "Soomaali", "Af-Carabi (Arabic)", "Ingiriisi (English)",
  "Af-Galbeed (Amharic)", "Daniish (Danish)",
];

const SL_CITIES = [
  "Hargeisa", "Berbera", "Burco", "Borama", "Gabiley", "Erigavo", "Las Anod", "Other",
];

const DIASPORA_PAYOUT_METHODS = [
  "Danish bank transfer",
  "UK bank transfer",
  "International bank transfer",
  "ZAAD through an approved recipient",
  "eDahab through an approved recipient",
  "Other",
];

const COUNTRIES = [
  { code: "SL", name: "Somaliland", flag: "🇸🇴" },
  { code: "DK", name: "Denmark",    flag: "🇩🇰" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
];

function phoneCountryFor(countryCode: string): string {
  if (countryCode === "DK") return "DK";
  if (countryCode === "GB") return "GB";
  return "SL";
}

type AgentType = "local" | "diaspora";

// ── Pending applicant status view ─────────────────────────────────────────────

interface ApplicationData {
  id: number;
  fullName?: string | null;
  status: string;
  applicationStage: string;
  adminNotes: string | null;
  createdAt: string;
}

function formatAppRef(id: number) {
  return `APP-${String(id).padStart(5, "0")}`;
}

/** Form that lets applicants respond to an admin "more info required" request */
function AdditionalInfoForm({ appId, existingResponse }: { appId?: number; existingResponse?: string | null }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(existingResponse ?? "");
  const [submitted, setSubmitted] = useState(!!existingResponse);

  const mutation = useMutation({
    mutationFn: async (response: string) => {
      const res = await authedFetch("/api/agents/applications/my/respond", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
    },
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Jawaabta la diray — Response submitted successfully");
      queryClient.invalidateQueries({ queryKey: ["agent-application-status"] });
    },
    onError: (e: any) => toast.error(e.message || "Something went wrong"),
  });

  return (
    <Card className="border-orange-200 bg-orange-50/40">
      <CardContent className="p-5 space-y-3">
        <p className="text-sm font-semibold text-orange-800">
          {submitted ? "✅ Jawaabta la gudbiyay — Response submitted" : "Ku jawaab — Respond to Admin"}
        </p>
        {submitted ? (
          <div className="bg-white border border-orange-200 rounded-lg p-3">
            <p className="text-sm text-muted-foreground italic">{text}</p>
            <p className="text-xs text-orange-600 mt-2">
              Admin waa la ogeysiiyay. Admin has been notified and will review your response.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 text-xs h-7"
              onClick={() => setSubmitted(false)}
            >
              Wax ka beddel — Edit response
            </Button>
          </div>
        ) : (
          <>
            <p className="text-xs text-orange-700">
              Fadlan macluumaadka ee laga codsaday hoos ku qor, ka dibna gudbinta riix.
              <br />
              <em>Please provide the additional information requested above, then submit.</em>
            </p>
            <Textarea
              rows={4}
              placeholder="Jawaabta halkaan ku qor… / Write your response here…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={mutation.isPending}
              className="bg-white border-orange-300 focus-visible:ring-orange-400"
            />
            <Button
              className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              disabled={!text.trim() || mutation.isPending}
              onClick={() => mutation.mutate(text.trim())}
            >
              {mutation.isPending
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Diraya…</>
                : "Dir Jawaabta — Submit Response"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AgentPendingStatus({ justSubmitted, onGoToOrders, onGoToDashboard }: { justSubmitted: boolean; onGoToOrders: () => void; onGoToDashboard: () => void }) {
  const { data, isLoading } = useQuery<{ application: ApplicationData | null }>({
    queryKey: ["agent-application-status"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/application");
      if (!r.ok) return { application: null };
      return r.json() as Promise<{ application: ApplicationData | null }>;
    },
    // Poll every 15 seconds so the status updates automatically when admin acts
    refetchInterval: 15_000,
  });

  const app = data?.application;
  const stage = app?.applicationStage ?? "submitted";
  const status = app?.status ?? "pending";
  const isApproved = status === "approved" || stage === "active";
  const isRejected = status === "rejected";

  // Derive a human-readable status label + colour
  const statusLabel = isApproved
    ? "Active — Firfircoon"
    : status === "more_info_required"
    ? "More Info Required"
    : stage === "under_review"
    ? "Under Review"
    : stage === "identity_verification"
    ? "Identity Verification"
    : stage === "interview"
    ? "Interview"
    : "Pending Review";
  const statusColour = isApproved
    ? "text-green-600"
    : isRejected
    ? "text-destructive"
    : status === "more_info_required"
    ? "text-orange-600"
    : "text-amber-600";

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-12 space-y-6">

        {/* ── Approved hero ── */}
        {isApproved ? (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-10 w-10 text-green-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-green-700">
              Hambalyo! Codsigaaga waa la ansixiyay 🎉
            </h2>
            <p className="text-muted-foreground text-sm">
              Congratulations — you are now an active Somaliland Agent. Click below to access your dashboard.
            </p>
            <Button size="lg" className="mt-2 w-full sm:w-auto" onClick={onGoToDashboard}>
              Aad guddiga Wakiilka — Go to Agent Dashboard
            </Button>
          </div>
        ) : (
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <CheckCircle2 className="h-14 w-14 text-primary" />
            </div>
            <h2 className="text-2xl font-bold">
              {justSubmitted ? "Codsigaaga waa la gudbiyay" : "Codsigaagu waa la eegayaa"}
            </h2>
            <p className="text-muted-foreground text-sm">
              {justSubmitted
                ? "Your agent application has been submitted successfully and is awaiting review."
                : "Your application is currently being reviewed."}
            </p>
            {justSubmitted && (
              <p className="text-xs text-muted-foreground italic">
                Codsigaaga wakiilnimada si guul leh ayaa loo diray, wuxuuna sugayaa dib-u-eegis.
              </p>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Application summary card */}
            {app && (
              <Card className={`border-border/60 ${isApproved ? "bg-green-50 border-green-200" : "bg-muted/30"}`}>
                <CardContent className="p-5 space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Xogta Codsiga — Application Details
                  </p>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                    {app.fullName && (
                      <>
                        <span className="text-muted-foreground">Magac / Name</span>
                        <span className="font-medium truncate">{app.fullName}</span>
                      </>
                    )}
                    <span className="text-muted-foreground">Tixraac / Reference</span>
                    <span className="font-mono font-semibold text-primary">{formatAppRef(app.id)}</span>
                    <span className="text-muted-foreground">Taariikhda / Submitted</span>
                    <span>{new Date(app.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                    <span className="text-muted-foreground">Xaalad / Status</span>
                    <span className={`font-medium ${statusColour}`}>{statusLabel}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-border/60">
              <CardContent className="p-5 space-y-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Marxaladda Codsiga — Application Progress
                </p>
                <ApplicationProgress stage={isApproved ? "active" : stage} status={status} />
              </CardContent>
            </Card>
          </>
        )}

        {app?.adminNotes && status === "more_info_required" && (
          <Alert className="border-orange-300 bg-orange-50">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription>
              <p className="font-medium text-sm mb-1 text-orange-800">Macluumaad dheeraad ah ayaa loo baahan yahay — More information needed</p>
              <p className="text-sm text-orange-700">{app.adminNotes}</p>
            </AlertDescription>
          </Alert>
        )}

        {/* Response form — shown when admin requests more info */}
        {status === "more_info_required" && (
          <AdditionalInfoForm appId={app?.id} existingResponse={(app as any)?.applicantResponse} />
        )}

        {!isApproved && (
          <div className="text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              {isRejected
                ? "Waxaad codsan kartaa 30 maalmood kadib. You may reapply after 30 days."
                : "Waxaan kugu soo wari doonnaa marka go'aan la gaaro. We'll notify you when a decision is made."}
            </p>
            <Button variant="outline" onClick={onGoToOrders} className="mt-2">
              Ku noqo dalabaadka — Back to Orders
            </Button>
          </div>
        )}

        {/* Subtle polling indicator */}
        {!isApproved && !isLoading && (
          <p className="text-center text-[11px] text-muted-foreground/50">
            Auto-refreshing every 15 s
          </p>
        )}
      </div>
    </Layout>
  );
}

// ── Component ────────────────────────────────────────────────────────────────

export default function BecomeAgent() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const [agentType, setAgentType] = useState<AgentType | null>(null);
  const [localCityOption, setLocalCityOption] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  // The draftKey for which we have completed a restore attempt.
  // Auto-save is gated on committedDraftKey === draftKey so that the default
  // empty form can never overwrite a saved draft in the same render cycle as
  // the restore. This also provides per-key isolation across user switches.
  const [committedDraftKey, setCommittedDraftKey] = useState<string | null>(null);

  const draftKey = user ? `agent-draft-${user.id}` : null;

  // ID upload
  const [idFile, setIdFile] = useState<File | null>(null);
  const [idUploadPath, setIdUploadPath] = useState<string | null>(null);
  const [idUploading, setIdUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    fullName: "",
    // Location
    countryCode: "SL",
    countryName: "Somaliland",
    city: "",
    district: "",
    serviceAreas: [] as string[],
    connectionToSomaliland: "",
    // Contact (E.164)
    phoneE164: "",
    whatsappE164: "",
    // Payment – local
    zaadNumber: "",
    edarahabNumber: "",
    // Payment – diaspora
    preferredPayoutMethod: "",
    payoutCountry: "",
    payoutAccountHolder: "",
    // Experience
    businessName: "",
    experience: "",
    whyAgent: "",
    expectedCustomersMonthly: "",
    productCategories: [] as string[],
    languagesSpoken: [] as string[],
    // Terms
    agreedToTerms: false,
    agreedToPrivacy: false,
  });

  const f = (patch: Partial<typeof form>) => setForm(prev => ({ ...prev, ...patch }));

  function toggleList<K extends "serviceAreas" | "productCategories" | "languagesSpoken">(key: K, value: string) {
    setForm(prev => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? (prev[key] as string[]).filter(v => v !== value)
        : [...(prev[key] as string[]), value],
    }));
  }

  // ── Draft: restore whenever the active user changes ───────────────────────
  //
  // Runs each time draftKey changes (null → user-key on login, or user-key →
  // different-key on account switch). Sets committedDraftKey at the end so
  // the autosave effect knows the restore cycle is complete for this key.
  //
  // Why committedDraftKey instead of a boolean flag: React effects run in
  // declaration order within the same render. The autosave effect below
  // captures committedDraftKey from the *current render's closure*, which
  // still holds the old value (≠ draftKey) during the render where draftKey
  // just changed. Only on the *next* render — after the restored state is
  // applied — does committedDraftKey === draftKey, allowing autosave to write
  // correct data. This prevents the default empty form from overwriting a
  // saved draft, and also isolates drafts across user accounts.

  useEffect(() => {
    if (!draftKey) return; // user not yet loaded or not signed in

    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as {
          form?: typeof form;
          agentType?: AgentType;
          localCityOption?: string;
        };
        if (draft.form) setForm(draft.form);
        if (draft.agentType) setAgentType(draft.agentType);
        if (draft.localCityOption) setLocalCityOption(draft.localCityOption);
        setDraftRestored(true);
      }
    } catch {
      // ignore corrupt / unparseable draft
    }

    setCommittedDraftKey(draftKey);
  }, [draftKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Draft: auto-save on change ────────────────────────────────────────────
  //
  // committedDraftKey !== draftKey means the restore cycle for this key has
  // not completed yet — skip to avoid writing stale defaults.

  useEffect(() => {
    if (!draftKey || committedDraftKey !== draftKey) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ form, agentType, localCityOption }));
    } catch {
      // ignore storage quota errors
    }
  }, [draftKey, committedDraftKey, form, agentType, localCityOption]);

  function clearDraft() {
    if (draftKey) {
      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
    }
  }

  function handleCountryChange(code: string) {
    const country = COUNTRIES.find(c => c.code === code);
    f({ countryCode: code, countryName: country?.name ?? code });
  }

  function handleLocalCitySelect(val: string) {
    setLocalCityOption(val);
    f({ city: val !== "Other" ? val : "" });
  }

  // ── ID file upload ─────────────────────────────────────────────────────────

  async function handleIdFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("File too large (max 10 MB)."); return; }
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) { toast.error("Only JPEG, PNG, WebP or PDF accepted."); return; }

    setIdFile(file);
    setIdUploading(true);
    setUploadProgress(10);
    try {
      const urlRes = await authedFetch("/api/storage/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (urlRes.status === 401) throw new Error("session_expired");
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json() as { uploadURL: string; objectPath: string };
      setUploadProgress(30);

      const uploadRes = await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!uploadRes.ok) throw new Error("Upload to storage failed");
      setUploadProgress(100);
      setIdUploadPath(objectPath);
      toast.success("Dukumiintigii waa la soo geliyay — ID uploaded successfully.");
    } catch (err) {
      const msg = (err as Error).message;
      if (msg === "session_expired") {
        toast.error("Fadhigaaga wuu dhacay — Your session has expired. Please sign in again.");
      } else {
        toast.error("ID upload failed. Please try again.");
      }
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

  // ── Form submit ────────────────────────────────────────────────────────────

  function failValidation(msg: string) {
    setError(msg);
    toast.error(msg, { duration: 5000 });
    // Give React one tick to render the error alert, then scroll to it
    setTimeout(() => {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Run all validation before touching loading state so the user
    // always sees a clear error message — never silent "nothing happens".
    if (!form.fullName.trim()) {
      failValidation("Magaca buuxa waa in la galiyo — Full name is required.");
      return;
    }
    if (!form.phoneE164) {
      failValidation(
        "Lambarka telefoonka waa in la galiyo oo sax ah — " +
        "A valid phone number is required. Please enter your number in the phone field above.",
      );
      return;
    }
    if (agentType === "local" && !form.city) {
      failValidation("Magaalada waa in la galiyo — City is required.");
      return;
    }
    if (agentType === "local" && !form.zaadNumber.trim()) {
      failValidation(
        "Lambarka ZAAD waa in la galiyo — " +
        "ZAAD number is required for local agents.",
      );
      return;
    }
    if (!form.agreedToTerms || !form.agreedToPrivacy) {
      failValidation(
        "Waa inaad aqbasho shurucudda iyo xeerka sirta — " +
        "You must agree to both the terms and the privacy policy before submitting.",
      );
      return;
    }

    setLoading(true);
    try {
      const res = await authedFetch("/api/agent/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          mobileNumber: form.phoneE164, // mobileNumber always populated with E.164
          zaadNumber: agentType === "local" ? (form.zaadNumber || undefined) : undefined,
          edarahabNumber: form.edarahabNumber || undefined,
          whatsappNumber: form.whatsappE164 || undefined,
          city: form.city,
          district: form.district || undefined,
          businessName: form.businessName || undefined,
          experience: form.experience || undefined,
          whyAgent: form.whyAgent || undefined,
          expectedCustomersMonthly: form.expectedCustomersMonthly
            ? parseInt(form.expectedCustomersMonthly, 10)
            : undefined,
          productCategories: form.productCategories.length ? form.productCategories : undefined,
          languagesSpoken: form.languagesSpoken.length ? form.languagesSpoken : undefined,
          agreedToTerms: form.agreedToTerms,
          agreedToPrivacy: form.agreedToPrivacy,
          idDocumentPath: idUploadPath ?? undefined,
          // International / diaspora fields
          agentLocationType: agentType,
          countryCode: form.countryCode,
          countryName: form.countryName,
          phoneE164: form.phoneE164,
          whatsappE164: form.whatsappE164 || undefined,
          serviceAreas: form.serviceAreas.length ? form.serviceAreas : undefined,
          preferredPayoutMethod: form.preferredPayoutMethod || undefined,
          connectionToSomaliland: form.connectionToSomaliland || undefined,
          payoutCountry: form.payoutCountry || undefined,
          payoutAccountHolder: form.payoutAccountHolder || undefined,
        }),
      });

      if (res.status === 401) {
        const msg = "Fadhigaaga wuu dhacay. Fadlan mar kale gal.\nYour session has expired. Please sign in again.";
        failValidation(msg);
        setLoading(false);
        return;
      }

      const body = await res.json() as { error?: string };
      if (!res.ok) throw new Error(body.error ?? "Submission failed");
      clearDraft();
      setSubmitted(true);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg, { duration: 6000 });
      setTimeout(() => {
        errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
    } finally {
      setLoading(false);
    }
  }

  // ── Guards ─────────────────────────────────────────────────────────────────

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

  // Show the status page for: pending applicants, just-submitted users, and newly-approved
  // agents (so they can see the Approved → Active progression before going to dashboard).
  if (submitted || user.role === "agent_pending" || user.role === "agent" || user.role === "senior_agent") {
    return (
      <AgentPendingStatus
        justSubmitted={submitted}
        onGoToOrders={() => setLocation("/orders")}
        onGoToDashboard={() => setLocation("/agent")}
      />
    );
  }

  // ── Type selector ──────────────────────────────────────────────────────────

  if (!agentType) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
          <div className="text-center space-y-3">
            <h1 className="text-2xl font-bold">Noqo Wakiil — Become an Agent</h1>
            <p className="text-muted-foreground text-sm">
              Waxaan soo dhoweynaynaa wakiillo gudaha Somaliland iyo qurbo-joogta.
            </p>
            <p className="text-muted-foreground text-sm">
              We welcome agents in Somaliland and across the diaspora.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Local Agent card */}
            <Card
              onClick={() => {
                setAgentType("local");
                f({ countryCode: "SL", countryName: "Somaliland" });
              }}
              className="cursor-pointer border-2 hover:border-primary hover:shadow-lg transition-all active:scale-[0.99]"
            >
              <CardContent className="p-6 space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Home className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-bold text-lg leading-tight">Wakiil Gudaha ah</p>
                  <p className="text-primary font-medium text-sm">Local Agent</p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Ku noolaan Somaliland oo gargaara macaamiisha deriskaaga inaay alaab dalbadaan oo la socoto.
                </p>
                <p className="text-xs text-muted-foreground">
                  Live in Somaliland and help local customers place and track orders.
                </p>
                <div className="pt-1">
                  <Badge className="bg-primary/10 text-primary border-primary/20">Somaliland 🇸🇴</Badge>
                </div>
                <Button className="w-full mt-2" variant="outline">
                  Noqo Wakiil Gudaha ah <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>

            {/* Diaspora Agent card */}
            <Card
              onClick={() => setAgentType("diaspora")}
              className="cursor-pointer border-2 hover:border-purple-400 hover:shadow-lg transition-all active:scale-[0.99]"
            >
              <CardContent className="p-6 space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-purple-100 flex items-center justify-center">
                  <Globe className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="font-bold text-lg leading-tight">Wakiil Qurbo-joog ah</p>
                  <p className="text-purple-600 font-medium text-sm">Diaspora Agent</p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Ku noolaan dibadda oo xiriiriya qoysaska Somaliland ee adduunka kala firirsan.
                </p>
                <p className="text-xs text-muted-foreground">
                  Live abroad and help Somaliland families, friends and businesses worldwide.
                </p>
                <div className="flex gap-1.5 flex-wrap pt-1">
                  <Badge className="bg-yellow-50 text-yellow-800 border-yellow-200 text-xs">Denmark 🇩🇰</Badge>
                  <Badge className="bg-blue-50 text-blue-800 border-blue-200 text-xs">UK 🇬🇧</Badge>
                  <Badge variant="outline" className="text-xs">+more</Badge>
                </div>
                <Button className="w-full mt-2" variant="outline">
                  Noqo Wakiil Qurbo-joog ah <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  // ── Application form ───────────────────────────────────────────────────────

  const isLocal = agentType === "local";
  const isDiaspora = agentType === "diaspora";
  const defaultPhoneCountry = isLocal ? "SL" : phoneCountryFor(form.countryCode);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Top nav */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { clearDraft(); setDraftRestored(false); setAgentType(null); }}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
          >
            ← Dib u noqo / Back
          </button>
          <Badge
            className={
              isLocal
                ? "bg-primary/10 text-primary border-primary/20"
                : "bg-purple-100 text-purple-800 border-purple-200"
            }
          >
            {isLocal ? "🏠 Wakiil Gudaha ah — Local Agent" : "🌍 Wakiil Qurbo-joog ah — Diaspora Agent"}
          </Badge>
        </div>

        <div>
          <h1 className="text-2xl font-bold">Codsi Wakiil — Agent Application</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Buuxi foomkaan oo dhan si codsigaagu loo eego. Fill in all required fields.
          </p>
        </div>

        {/* Diaspora purpose */}
        {isDiaspora && (
          <Alert className="border-purple-200 bg-purple-50">
            <Globe className="h-4 w-4 text-purple-600 mt-0.5 shrink-0" />
            <AlertDescription className="text-purple-800 space-y-1.5">
              <p className="text-sm font-medium leading-snug">
                Wakiilka qurbo-joogga ahi wuxuu caawin karaa qoysaska, saaxiibbada iyo ganacsatada Somaliland inay helaan alaab, fahmaan qiimaha, sameeyaan dalab, ama helaan taageero dibadda ah.
              </p>
              <p className="text-xs leading-relaxed">
                A diaspora agent can help families, friends and businesses in Somaliland find products, understand prices, submit orders and receive international support.
              </p>
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-8">
              {draftRestored && (
                <Alert className="border-emerald-200 bg-emerald-50">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <AlertDescription className="text-emerald-800 flex items-center justify-between gap-2">
                    <span className="text-sm">
                      Horumarka hore waa la soo celiyay — We saved your progress.
                    </span>
                    <button
                      type="button"
                      className="text-xs underline shrink-0"
                      onClick={() => { clearDraft(); setDraftRestored(false); }}
                    >
                      Start over
                    </button>
                  </AlertDescription>
                </Alert>
              )}

              {error && (
                <Alert ref={errorRef} variant="destructive">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <AlertDescription className="whitespace-pre-line text-sm">{error}</AlertDescription>
                </Alert>
              )}

              {/* ── 1. Personal info ── */}
              <section className="space-y-4">
                <SectionHeader so="Macluumaadka shakhsiga" en="Personal Information" />
                <FieldRow>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="fullName">Magaca buuxa sharciga * / Full Legal Name *</Label>
                    <Input
                      id="fullName"
                      value={form.fullName}
                      onChange={e => f({ fullName: e.target.value })}
                      placeholder="Magaca buuxa"
                    />
                  </div>
                </FieldRow>
              </section>

              {/* ── 2. Location ── */}
              <section className="space-y-4">
                <SectionHeader so="Goobta" en="Location" />

                {isLocal ? (
                  <FieldRow>
                    <div className="space-y-1.5">
                      <Label>Magaalada * / City *</Label>
                      <Select value={localCityOption} onValueChange={handleLocalCitySelect}>
                        <SelectTrigger>
                          <SelectValue placeholder="Dooro magaalada — Select city" />
                        </SelectTrigger>
                        <SelectContent>
                          {SL_CITIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {localCityOption === "Other" && (
                        <Input
                          className="mt-2"
                          value={form.city}
                          onChange={e => f({ city: e.target.value })}
                          placeholder="Geli magaalada — Enter city name"
                        />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="district">Degmada (ikhtiyaari) / District (optional)</Label>
                      <Input
                        id="district"
                        value={form.district}
                        onChange={e => f({ district: e.target.value })}
                        placeholder="Degmada"
                      />
                    </div>
                  </FieldRow>
                ) : (
                  <div className="space-y-4">
                    <FieldRow>
                      <div className="space-y-1.5">
                        <Label>Dalka aad ku noolaaneyso * / Country of Residence *</Label>
                        <Select value={form.countryCode} onValueChange={handleCountryChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Dooro dal — Select country" />
                          </SelectTrigger>
                          <SelectContent>
                            {COUNTRIES.map(c => (
                              <SelectItem key={c.code} value={c.code}>
                                <span className="flex items-center gap-2">{c.flag} {c.name}</span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="city-diaspora">Magaalada * / City *</Label>
                        <Input
                          id="city-diaspora"
                          value={form.city}
                          onChange={e => f({ city: e.target.value })}
                          placeholder="Copenhagen, London, Birmingham..."
                        />
                      </div>
                    </FieldRow>

                    {/* Service areas */}
                    <div className="space-y-2">
                      <Label>Magaalooyinka Somaliland ee aad u adeegeyso / Somaliland service areas</Label>
                      <p className="text-xs text-muted-foreground">
                        Dooro dhammaan — Select all areas you will serve
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {SL_CITIES.map(area => (
                          <ChipButton
                            key={area}
                            active={form.serviceAreas.includes(area)}
                            onClick={() => toggleList("serviceAreas", area)}
                          >
                            {area}
                          </ChipButton>
                        ))}
                      </div>
                    </div>

                    {/* Connection to Somaliland */}
                    <div className="space-y-1.5">
                      <Label htmlFor="connection">
                        Xiriirkaaga Somaliland / Your connection to Somaliland
                      </Label>
                      <Textarea
                        id="connection"
                        value={form.connectionToSomaliland}
                        onChange={e => f({ connectionToSomaliland: e.target.value })}
                        placeholder="Sharax sida aad ula xiriirsantahay Somaliland (qoyska, ganacsiga, saaxiibbada...) / Describe your connection to Somaliland (family, business, friends...)"
                        rows={3}
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* ── 3. Contact ── */}
              <section className="space-y-4">
                <SectionHeader so="Xiriirka" en="Contact" />
                <div className="space-y-1.5">
                  <Label>Lambarka telefoonka * / Phone Number *</Label>
                  <PhoneInput
                    value={form.phoneE164}
                    onChange={e164 => f({ phoneE164: e164 })}
                    defaultCountry={defaultPhoneCountry}
                    placeholder={
                      defaultPhoneCountry === "DK" ? "21 36 38 36"
                        : defaultPhoneCountry === "GB" ? "7911 123456"
                        : "63 001 234"
                    }
                  />
                  {form.phoneE164 && (
                    <p className="text-[11px] text-muted-foreground">
                      E.164: <span className="font-mono">{form.phoneE164}</span>
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>WhatsApp (ikhtiyaari) / WhatsApp (optional)</Label>
                  <PhoneInput
                    value={form.whatsappE164}
                    onChange={e164 => f({ whatsappE164: e164 })}
                    defaultCountry={defaultPhoneCountry}
                    placeholder={
                      defaultPhoneCountry === "DK" ? "21 36 38 36"
                        : defaultPhoneCountry === "GB" ? "7911 123456"
                        : "63 001 234"
                    }
                  />
                </div>
              </section>

              {/* ── 4. Payment ── */}
              <section className="space-y-4">
                <SectionHeader so="Lacag-qaadashada" en="Payment" />

                {isLocal ? (
                  <FieldRow>
                    <div className="space-y-1.5">
                      <Label htmlFor="zaad">Lambarka ZAAD * / ZAAD Number *</Label>
                      <Input
                        id="zaad"
                        value={form.zaadNumber}
                        onChange={e => f({ zaadNumber: e.target.value })}
                        placeholder="e.g. 3842995"
                        inputMode="numeric"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edahab">Lambarka E-Dahab (ikhtiyaari) / E-Dahab (optional)</Label>
                      <Input
                        id="edahab"
                        value={form.edarahabNumber}
                        onChange={e => f({ edarahabNumber: e.target.value })}
                        placeholder="e.g. 7654321"
                        inputMode="numeric"
                      />
                    </div>
                  </FieldRow>
                ) : (
                  <div className="space-y-4">
                    <Alert className="border-muted bg-muted/40">
                      <AlertDescription className="text-xs text-muted-foreground leading-relaxed">
                        Macluumaadka dhameystiran ee lacag-qaadashada ayaa la aruurin doonaa ka dib marka la ansixiyo.
                        {" "}Full payout details will be collected after approval.
                      </AlertDescription>
                    </Alert>
                    <div className="space-y-1.5">
                      <Label>Habka lacag-qaadashada aad doorbideyso / Preferred payout method</Label>
                      <Select
                        value={form.preferredPayoutMethod}
                        onValueChange={v => f({ preferredPayoutMethod: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Dooro hab — Select method" />
                        </SelectTrigger>
                        <SelectContent>
                          {DIASPORA_PAYOUT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <FieldRow>
                      <div className="space-y-1.5">
                        <Label htmlFor="payoutCountry">Dalka lacag-qaadashada / Payout country</Label>
                        <Input
                          id="payoutCountry"
                          value={form.payoutCountry}
                          onChange={e => f({ payoutCountry: e.target.value })}
                          placeholder="Denmark, United Kingdom..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="payoutName">Magaca koontada / Account holder name</Label>
                        <Input
                          id="payoutName"
                          value={form.payoutAccountHolder}
                          onChange={e => f({ payoutAccountHolder: e.target.value })}
                          placeholder="Magaca dhammaystiran"
                        />
                      </div>
                    </FieldRow>
                  </div>
                )}
              </section>

              {/* ── 5. Experience ── */}
              <section className="space-y-4">
                <SectionHeader so="Khibradda iyo ganacsiga" en="Experience" />
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="bizName">
                      Magaca ganacsiga (ikhtiyaari) / Business / Shop Name (optional)
                    </Label>
                    <Input
                      id="bizName"
                      value={form.businessName}
                      onChange={e => f({ businessName: e.target.value })}
                      placeholder="Magaca dukaanka ama ganacsiga"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="experience">
                      Khibradda ganacsiga hore / Previous business experience
                    </Label>
                    <Textarea
                      id="experience"
                      value={form.experience}
                      onChange={e => f({ experience: e.target.value })}
                      placeholder="Sharax khibradda ganacsiga, iibka, ama xiriirka macaamiisha... (Describe your business, sales, or customer service experience)"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="whyAgent">
                      Maxaad uga rabtaa inaad wakiil noqoto? * / Why do you want to become an agent? *
                    </Label>
                    <Textarea
                      id="whyAgent"
                      value={form.whyAgent}
                      onChange={e => f({ whyAgent: e.target.value })}
                      placeholder="Sharax sababta aad rabto inaad wakiil noqoto... (Explain why you want to become an agent)"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-1.5 max-w-xs">
                    <Label htmlFor="expectedCusts">
                      Macaamiisha la filayo (bishiiba) / Expected customers per month
                    </Label>
                    <Input
                      id="expectedCusts"
                      type="number"
                      min="0"
                      value={form.expectedCustomersMonthly}
                      onChange={e => f({ expectedCustomersMonthly: e.target.value })}
                      placeholder="e.g. 10"
                      inputMode="numeric"
                    />
                  </div>
                </div>

                {/* Languages */}
                <div className="space-y-2">
                  <Label>Luqadaha la hadlo / Languages spoken</Label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map(lang => (
                      <ChipButton
                        key={lang}
                        active={form.languagesSpoken.includes(lang)}
                        onClick={() => toggleList("languagesSpoken", lang)}
                      >
                        {lang}
                      </ChipButton>
                    ))}
                  </div>
                </div>

                {/* Categories */}
                <div className="space-y-2">
                  <Label>Noocyada alaabta aad garaneyso / Product categories</Label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(cat => (
                      <ChipButton
                        key={cat}
                        active={form.productCategories.includes(cat)}
                        onClick={() => toggleList("productCategories", cat)}
                      >
                        {cat}
                      </ChipButton>
                    ))}
                  </div>
                </div>
              </section>

              {/* ── 6. ID upload ── */}
              <section className="space-y-3">
                <SectionHeader so="Kaadhka aqoonsiga" en="Identity Document (optional)" />
                <p className="text-xs text-muted-foreground -mt-2">
                  JPEG, PNG or PDF · max 10 MB
                </p>
                {!idFile ? (
                  <div
                    className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/40 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p className="text-sm font-medium text-muted-foreground">
                      Riix si aad u soo geliso — Click to upload
                    </p>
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
                        {idUploading && <Progress value={uploadProgress} className="h-1.5 mt-1.5" />}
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
              </section>

              {/* ── 7. Terms ── */}
              <section className="space-y-3 border rounded-lg p-4 bg-muted/30">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="terms"
                    checked={form.agreedToTerms}
                    onCheckedChange={v => f({ agreedToTerms: !!v })}
                  />
                  <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
                    <span className="block font-medium">Waxaan aqbalay shurucudda</span>
                    <span className="text-xs text-muted-foreground">
                      I agree to the agent terms and conditions of Dalbo iyo Faa'iido.
                    </span>
                  </Label>
                </div>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="privacy"
                    checked={form.agreedToPrivacy}
                    onCheckedChange={v => f({ agreedToPrivacy: !!v })}
                  />
                  <Label htmlFor="privacy" className="text-sm leading-relaxed cursor-pointer">
                    <span className="block font-medium">Waxaan aqbalay xeerka sirta</span>
                    <span className="text-xs text-muted-foreground">
                      I agree to the privacy policy and data protection rules.
                    </span>
                  </Label>
                </div>
              </section>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={loading || idUploading}
              >
                {loading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Waa la gudbinayaa…</>
                ) : (
                  <>Dir codsiga — Submit Application <ArrowRight className="h-4 w-4 ml-2" /></>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

// ── Small reusable sub-components ────────────────────────────────────────────

function SectionHeader({ so, en }: { so: string; en: string }) {
  return (
    <div className="pb-1 border-b border-border/60">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        {so} <span className="font-normal normal-case">— {en}</span>
      </p>
    </div>
  );
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>;
}

function ChipButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
        active
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-background border-border text-muted-foreground hover:border-primary/60"
      }`}
    >
      {children}
    </button>
  );
}

