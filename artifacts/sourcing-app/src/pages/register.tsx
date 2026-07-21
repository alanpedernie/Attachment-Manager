import { useState } from "react";
import { Link, Redirect, useLocation, useSearch } from "wouter";
import { Loader2, Eye, EyeOff, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { getPostLoginPath } from "@/contexts/auth-context";
import { authedFetch } from "@/lib/authed-fetch";
import { t } from "@/lib/i18n";

export default function Register() {
  // All hooks must be unconditional and at the top — Rules of Hooks.
  const { register, user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  const nextPath = new URLSearchParams(search).get("next") || null;

  // Already authenticated — honour ?next= then fall back to role dashboard.
  // (placed after all hooks to avoid hook-order violations)
  if (!isLoading && user) {
    const dest = nextPath && nextPath.startsWith("/") ? nextPath : getPostLoginPath(user.role);
    return <Redirect to={dest} />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Furaha sirta ah waa inuu ka badnaadaa 8 xaraf. (Password must be at least 8 characters.)");
      return;
    }
    if (password !== confirmPassword) {
      setError("Furahahaagu kuma habboonayn. (Passwords do not match.)");
      return;
    }

    setIsSubmitting(true);
    try {
      // Build extras — split full name into first/last
      const nameParts = fullName.trim().split(/\s+/);
      const firstName = nameParts[0] || undefined;
      // lastName is everything after the first word (may be empty)
      // We pass both as separate fields
      const phone = phoneNumber.trim() || undefined;

      await register(email, password, { firstName, phone });

      // If a phone number was provided, link any previous image requests made with that number
      if (phone) {
        try {
          await authedFetch("/api/orders/link", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNumber: phone }),
          });
        } catch {
          // Non-fatal — don't block registration if linking fails
        }
      }

      // Honour ?next= (e.g. from product save prompt) — otherwise go to dashboard
      const dest = nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard";
      setLocation(dest);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "";
      // Map known Supabase / server error strings to bilingual messages
      if (/rate.limit|too many/i.test(raw)) {
        setError("Xaddiga emailka waa la gaartay. Fadlan isku day daqiiqado yar kadib. (Email rate limit reached — please try again in a few minutes.)");
      } else if (/already exists|already registered/i.test(raw)) {
        setError("Email-kan horey ayaa koonto loogu furay. Fadlan gal. (An account with this email already exists — please sign in.)");
      } else {
        setError(raw || "Diiwaan-galinta waxay ku guul-darraysan tahay. Isku day mar kale. (Registration failed — please try again.)");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const AuthHeader = () => (
    <header className="container mx-auto px-6 h-20 flex items-center">
      <Link href="/" className="flex items-center gap-3">
        <span className="flex items-center justify-center bg-black rounded-xl p-2">
          <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-10 w-10 object-contain" />
        </span>
        <span className="flex flex-col">
          <span className="font-bold text-lg leading-tight text-foreground">Dalbo iyo Faa&apos;iido</span>
          <span className="text-xs text-muted-foreground">Gaarsiin Bilaash Ah</span>
        </span>
      </Link>
    </header>
  );

  if (registered) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <AuthHeader />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="text-center space-y-4 max-w-sm">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto">
              <CheckCircle className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">{t("auth.register.success.heading").so}</h1>
            <p className="text-sm text-muted-foreground">{t("auth.register.success.heading").en}</p>
            <p className="text-muted-foreground leading-relaxed text-sm">
              {t("auth.register.success.body").so}
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/login">{t("auth.register.success.cta").so} — {t("auth.register.success.cta").en}</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AuthHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-card border rounded-2xl shadow-xl shadow-black/5 p-8">

            {/* Logo on card */}
            <div className="flex justify-center mb-6">
              <div className="flex items-center justify-center bg-black rounded-2xl p-4 shadow-lg">
                <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-24 w-auto max-w-[180px] object-contain" />
              </div>
            </div>

            <div className="mb-7 text-center">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                {t("auth.register.heading").so}
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {t("auth.register.heading").en}
              </p>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                {t("auth.register.description").so}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Full name — optional but helps personalise the experience */}
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium">
                  <span className="block">Magacaaga — Full name</span>
                  <span className="block text-xs text-muted-foreground font-normal">
                    Optional — helps us personalise your experience
                  </span>
                </Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="e.g. Fadumo Cali"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  <span className="block">{t("field.email").so}</span>
                  <span className="block text-xs text-muted-foreground font-normal">{t("field.email").en}</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="h-11"
                />
              </div>

              {/* Phone — used to auto-link previous image requests */}
              <div className="space-y-2">
                <Label htmlFor="phoneNumber" className="text-sm font-medium">
                  <span className="block">Lambarka Telefoonka</span>
                  <span className="block text-xs text-muted-foreground font-normal">
                    Phone number — optional, links your image requests
                  </span>
                </Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="+252 6x xxx xxxx"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  autoComplete="tel"
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  <span className="block">{t("field.password").so}</span>
                  <span className="block text-xs text-muted-foreground font-normal">
                    {t("field.password").en} {t("field.password.min").en}
                  </span>
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="h-11 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-medium">
                  <span className="block">{t("field.confirmPassword").so}</span>
                  <span className="block text-xs text-muted-foreground font-normal">{t("field.confirmPassword").en}</span>
                </Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="h-11"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 text-base"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("auth.register.creating").so}
                  </>
                ) : (
                  <>
                    <span className="font-semibold">{t("auth.register.button").so}</span>
                    <span className="ml-1.5 text-sm font-normal opacity-80">— {t("auth.register.button").en}</span>
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {t("auth.register.hasAccount").so}{" "}
              <Link href="/login" className="text-primary font-medium hover:underline">
                {t("auth.register.signIn").so}
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
