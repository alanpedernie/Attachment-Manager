import { useAuth } from "@workspace/replit-auth-web";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Ship, ShieldCheck, Clock, MapPin } from "lucide-react";
import { useEffect } from "react";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated) {
      setLocation("/orders");
    }
  }, [isAuthenticated, setLocation]);

  if (isLoading || isAuthenticated) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="container mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground p-2 rounded-lg">
            <Ship className="h-6 w-6" />
          </div>
          <span className="font-bold text-xl tracking-tight text-foreground">Sourcing Pro</span>
        </div>
        <Button asChild variant="outline" className="font-medium">
          <a href="/api/login">Log in</a>
        </Button>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col">
        <section className="flex-1 flex items-center py-20">
          <div className="container mx-auto px-6 max-w-5xl">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="flex flex-col gap-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary w-fit text-sm font-semibold">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                  Now serving Somaliland
                </div>
                <h1 className="text-5xl md:text-6xl font-bold text-foreground leading-[1.1] tracking-tight">
                  Global sourcing,<br />
                  <span className="text-primary">simplified.</span>
                </h1>
                <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
                  Order products from Alibaba, AliExpress, SHEIN, and Amazon without the hassle. Just upload screenshots of what you want, and we handle the purchasing, shipping, and local delivery to Somaliland.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <Button asChild size="lg" className="text-base h-14 px-8 shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform">
                    <a href="/api/login">
                      Start your order <ArrowRight className="ml-2 h-5 w-5" />
                    </a>
                  </Button>
                </div>
              </div>
              
              {/* Abstract Visual / Dashboard snippet */}
              <div className="relative h-[400px] w-full rounded-2xl bg-card border shadow-2xl shadow-black/5 overflow-hidden flex items-center justify-center p-8">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 to-transparent" />
                <div className="w-full space-y-4 relative z-10">
                  <div className="bg-background rounded-lg border p-4 shadow-sm flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="h-12 w-12 bg-secondary rounded flex items-center justify-center text-muted-foreground">
                      img
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="h-2 bg-muted rounded w-1/2"></div>
                      <div className="h-2 bg-muted rounded w-1/4"></div>
                    </div>
                    <div className="h-6 w-20 bg-primary/10 rounded-full"></div>
                  </div>
                  <div className="bg-background rounded-lg border p-4 shadow-sm flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-150">
                    <div className="h-12 w-12 bg-secondary rounded flex items-center justify-center text-muted-foreground">
                      img
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="h-2 bg-muted rounded w-2/3"></div>
                      <div className="h-2 bg-muted rounded w-1/3"></div>
                    </div>
                    <div className="h-6 w-20 bg-amber-500/10 rounded-full"></div>
                  </div>
                  <div className="bg-background rounded-lg border p-4 shadow-sm flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300">
                    <div className="h-12 w-12 bg-secondary rounded flex items-center justify-center text-muted-foreground">
                      img
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="h-2 bg-muted rounded w-1/2"></div>
                      <div className="h-2 bg-muted rounded w-1/4"></div>
                    </div>
                    <div className="h-6 w-20 bg-emerald-500/10 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-20 bg-card border-t">
          <div className="container mx-auto px-6 max-w-5xl">
            <div className="grid md:grid-cols-3 gap-10">
              <div className="space-y-4">
                <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold">Trusted Purchasing</h3>
                <p className="text-muted-foreground">We buy directly from suppliers ensuring you get exactly what you requested.</p>
              </div>
              <div className="space-y-4">
                <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                  <Clock className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold">Clear Timelines</h3>
                <p className="text-muted-foreground">Upfront quotes with exact pricing and reliable delivery estimates.</p>
              </div>
              <div className="space-y-4">
                <div className="h-12 w-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                  <MapPin className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold">Local Delivery</h3>
                <p className="text-muted-foreground">Pay locally with ZAAD and receive your items directly in Somaliland.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
