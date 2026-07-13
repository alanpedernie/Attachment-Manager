import { useState } from "react";
import { Link } from "wouter";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      // Supabase sends a recovery email. The link in the email will redirect to
      // https://dalboiyofaido.com/reset-password once the Supabase project
      // Site URL is updated to https://dalboiyofaido.com in the Supabase
      // Dashboard → Authentication → URL Configuration.
      const { error: sbErr } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (sbErr) throw new Error(sbErr.message);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="container mx-auto px-6 h-20 flex items-center">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex items-center justify-center bg-black rounded-xl p-2">
            <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-10 w-10 object-contain" />
          </span>
          <span className="flex flex-col">
            <span className="font-bold text-lg leading-tight">Dalbo iyo Faa&apos;iido</span>
            <span className="text-xs text-muted-foreground">Gaarsiin Bilaash Ah</span>
          </span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="bg-card border rounded-2xl shadow-xl shadow-black/5 p-8">

            {sent ? (
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="bg-green-100 dark:bg-green-900/40 rounded-full p-4">
                    <MailCheck className="h-10 w-10 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <h2 className="text-xl font-bold">Emailka La Diray!</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Haddii email-kan koonto leh, waxaad heli doontaa xiriir aad ku bedeli karto furaha sirta ah.
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  If an account exists for <strong>{email}</strong>, you will receive a password reset link shortly. Check your inbox and spam folder.
                </p>
                <Link href="/login">
                  <Button variant="outline" className="w-full mt-2">Ku laabo galitaanka — Back to Login</Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-7">
                  <h1 className="text-2xl font-bold tracking-tight">
                    Fur-sirta Ilowday
                  </h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Forgot your password? Enter your email and we&apos;ll send a reset link.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">
                      <span className="block">Emailkaaga — Your email</span>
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

                  {error && (
                    <div className="rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3">
                      {error}
                    </div>
                  )}

                  <Button type="submit" className="w-full h-11" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <span className="font-semibold">Fur-sirta Dib u Deji</span>
                    <span className="ml-1.5 text-sm font-normal opacity-80">— Send Reset Link</span>
                  </Button>
                </form>

                <div className="mt-6 text-center text-sm text-muted-foreground">
                  <Link href="/login" className="text-primary font-medium hover:underline">
                    ← Ku laabo galitaanka — Back to Login
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
