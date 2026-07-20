import { useState } from "react";
import { Link, Redirect, useLocation, useSearch } from "wouter";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { getPostLoginPath } from "@/contexts/auth-context";
import { t } from "@/lib/i18n";

export default function Login() {
  // All hooks must be unconditional and at the top — Rules of Hooks.
  const { login, user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const params = new URLSearchParams(search);
  const nextPath = params.get("next") || null;

  // Already authenticated — go straight to the right dashboard.
  // (placed after all hooks to avoid hook-order violations)
  if (!isLoading && user) {
    const dest = nextPath && nextPath.startsWith("/") ? nextPath : getPostLoginPath(user.role);
    return <Redirect to={dest} />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const user = await login(email, password);
      // Honour ?next= (e.g. from RequireAuth redirect) — but only allow
      // paths that start with "/" to prevent open redirects.
      if (nextPath && nextPath.startsWith("/")) {
        setLocation(nextPath);
      } else {
        setLocation(getPostLoginPath(user.role));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Galitaanku wuu fashilmay. Isku day mar kale.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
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

      {/* Form */}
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
                {t("auth.login.heading").so}
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {t("auth.login.heading").en}
              </p>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                {t("auth.login.description").so}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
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

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  <span className="block">{t("field.password").so}</span>
                  <span className="block text-xs text-muted-foreground font-normal">{t("field.password").en}</span>
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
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

              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3">
                  {error}
                </div>
              )}

              <div className="text-right">
                <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                  Fur-sirta Ilowday? — Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full h-11 text-base"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("auth.login.signingIn").so}
                  </>
                ) : (
                  <>
                    <span className="font-semibold">{t("auth.login.button").so}</span>
                    <span className="ml-1.5 text-sm font-normal opacity-80">— {t("auth.login.button").en}</span>
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {t("auth.login.noAccount").so}{" "}
              <Link href="/register" className="text-primary font-medium hover:underline">
                {t("auth.login.createOne").so}
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
