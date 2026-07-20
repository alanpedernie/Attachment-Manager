import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Loader2, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";

type Phase = "waiting" | "ready" | "submitting" | "done" | "error";

export default function ResetPassword() {
  const [, setLocation] = useLocation();
  const [phase, setPhase] = useState<Phase>("waiting");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // detectSessionInUrl: true in supabase.ts processes the URL hash automatically.
    // When the user lands here after clicking the recovery link, Supabase fires
    // PASSWORD_RECOVERY event.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setPhase("ready");
      }
    });

    // Also check if we already have a session (user refreshed the page)
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setPhase("ready");
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Furaha sirta ah waa inuu ka badnaadaa 8 xaraf. (Min 8 characters.)");
      return;
    }
    if (password !== confirm) {
      setError("Furahahaagu kuma habboonayn. (Passwords do not match.)");
      return;
    }

    setPhase("submitting");
    const { error: sbErr } = await supabase.auth.updateUser({ password });
    if (sbErr) {
      setError(sbErr.message);
      setPhase("ready");
      return;
    }

    setPhase("done");
    // Redirect to login after a short delay so the user can see the success message.
    setTimeout(() => setLocation("/login"), 2000);
  }

  if (phase === "waiting") {
    return (
      <PageShell>
        <div className="text-center space-y-4 py-8">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">
            Link-ka la xaqiijinaayo… (Verifying link…)
          </p>
          <p className="text-sm text-muted-foreground">
            If this takes too long, the link may have expired.{" "}
            <a href="/forgot-password" className="text-primary underline">
              Request a new one.
            </a>
          </p>
        </div>
      </PageShell>
    );
  }

  if (phase === "done") {
    return (
      <PageShell>
        <div className="text-center space-y-4 py-8">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
          <h2 className="text-xl font-bold">Fur-sirta Waa La Beddelay! Password Changed!</h2>
          <p className="text-muted-foreground text-sm">
            Waxaad u wareegaysan tahay hawlgalkaaga… (Redirecting to your orders…)
          </p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mb-7">
        <h1 className="text-2xl font-bold tracking-tight">Fur-sirta Cusub — New Password</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Fur-sirta cusub geli. (Enter your new password.)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label className="text-sm font-medium">
            <span className="block">Fur-sirta Cusub — New Password</span>
          </Label>
          <div className="relative">
            <Input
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
          <Label className="text-sm font-medium">
            <span className="block">Xaqiiji Fur-sirta — Confirm Password</span>
          </Label>
          <Input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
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
          className="w-full h-11"
          disabled={phase === "submitting"}
        >
          {phase === "submitting" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <span className="font-semibold">Fur-sirta Badel</span>
          <span className="ml-1.5 text-sm font-normal opacity-80">— Change Password</span>
        </Button>
      </form>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="container mx-auto px-6 h-20 flex items-center">
        <a href="/" className="flex items-center gap-3">
          <span className="flex items-center justify-center bg-black rounded-xl p-2">
            <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-10 w-10 object-contain" />
          </span>
          <span className="flex flex-col">
            <span className="font-bold text-lg leading-tight">Dalbo iyo Faa&apos;iido</span>
            <span className="text-xs text-muted-foreground">Gaarsiin Bilaash Ah</span>
          </span>
        </a>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-card border rounded-2xl shadow-xl shadow-black/5 p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
