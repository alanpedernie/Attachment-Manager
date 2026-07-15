import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2, MapPin, Star, ShoppingBag, Calendar, Users,
  ArrowRight, Globe, Home,
} from "lucide-react";

interface PublicAgent {
  id: number;
  agentId: string;
  fullName: string | null;
  city: string | null;
  status: string;
  rating: string;
  approvedAt: string | null;
  ordersCompleted: number;
  agentLocationType?: string | null;
  countryName?: string | null;
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${
            i < full
              ? "fill-amber-400 text-amber-400"
              : i === full && half
              ? "fill-amber-200 text-amber-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}
      {rating > 0 && (
        <span className="ml-1 text-xs text-muted-foreground">
          {parseFloat(String(rating)).toFixed(1)}
        </span>
      )}
    </span>
  );
}

function AgentCard({ agent }: { agent: PublicAgent }) {
  const initials = agent.fullName
    ? agent.fullName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : agent.agentId.slice(-2);

  const joinYear = agent.approvedAt ? new Date(agent.approvedAt).getFullYear() : null;
  const joinDate = agent.approvedAt
    ? new Date(agent.approvedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : null;

  const isDiaspora = agent.agentLocationType === "diaspora";
  const location = isDiaspora
    ? [agent.countryName, agent.city].filter(Boolean).join(", ") || "Diaspora"
    : agent.city ?? "Somaliland";

  return (
    <Card className="group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 border border-border/60">
      <CardContent className="p-5 space-y-4">
        {/* Avatar + header */}
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0 border border-primary/20">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-base leading-tight truncate">
              {agent.fullName ?? agent.agentId}
            </p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] px-2 py-0.5 font-medium">
                ✓ Wakiil Xaqiijisan — Verified
              </Badge>
              {isDiaspora ? (
                <Badge className="bg-purple-100 text-purple-800 border-purple-200 text-[10px] px-2 py-0.5">
                  <Globe className="h-2.5 w-2.5 mr-0.5 inline" />Diaspora
                </Badge>
              ) : (
                <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] px-2 py-0.5">
                  <Home className="h-2.5 w-2.5 mr-0.5 inline" />Local
                </Badge>
              )}
              <span className="font-mono text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {agent.agentId}
              </span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-muted/40 rounded-xl p-2.5">
            <ShoppingBag className="h-3 w-3 mx-auto text-muted-foreground mb-0.5" />
            <p className="text-lg font-bold leading-tight">{agent.ordersCompleted}</p>
            <p className="text-[10px] text-muted-foreground">Dalabyo</p>
          </div>
          <div className="bg-muted/40 rounded-xl p-2.5">
            <Star className="h-3 w-3 mx-auto text-muted-foreground mb-0.5" />
            <p className="text-lg font-bold leading-tight">
              {parseFloat(agent.rating) > 0 ? parseFloat(agent.rating).toFixed(1) : "—"}
            </p>
            <p className="text-[10px] text-muted-foreground">Qiimeyn</p>
          </div>
          <div className="bg-muted/40 rounded-xl p-2.5">
            <Calendar className="h-3 w-3 mx-auto text-muted-foreground mb-0.5" />
            <p className="text-lg font-bold leading-tight">{joinYear ?? "—"}</p>
            <p className="text-[10px] text-muted-foreground">Sanad</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-1 border-t border-border/40">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{location}</span>
            {joinDate && (
              <span className="text-muted-foreground/50 hidden sm:inline">· {joinDate}</span>
            )}
          </div>
          {parseFloat(agent.rating) > 0 && <StarRating rating={parseFloat(agent.rating)} />}
        </div>
      </CardContent>
    </Card>
  );
}

export default function AgentsPage() {
  const { data, isLoading } = useQuery<{ agents: PublicAgent[] }>({
    queryKey: ["public-agents"],
    queryFn: async () => {
      const r = await fetch("/api/agents");
      if (!r.ok) throw new Error("Failed to load agents");
      return r.json() as Promise<{ agents: PublicAgent[] }>;
    },
    staleTime: 60_000,
  });

  const agents = data?.agents ?? [];

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

        {/* Hero */}
        <div className="text-center space-y-3 py-4">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium mb-2">
            <Users className="h-3.5 w-3.5" />
            <span>Dalbo iyo Faa'iido Network</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Wakiilladeena — Our Agents
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-sm leading-relaxed font-medium">
            Waxaan soo dhoweynaynaa wakiillo gudaha Somaliland iyo qurbo-joogta.
          </p>
          <p className="text-muted-foreground max-w-xl mx-auto text-sm leading-relaxed">
            We welcome agents in Somaliland and across the diaspora.
          </p>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Empty */}
        {!isLoading && agents.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center space-y-3">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/40" />
              <p className="font-medium text-muted-foreground">
                Wali wakiil la ansixin. No approved agents yet.
              </p>
              <p className="text-sm text-muted-foreground">
                Check back soon — agents are being onboarded.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Grid */}
        {agents.length > 0 && (
          <>
            <div className="flex items-center gap-4">
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{agents.length}</span>{" "}
                wakiil firfircoon — active agent{agents.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {agents.map(agent => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
          </>
        )}

        {/* Dual CTA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
          <div className="border rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10 p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Home className="h-5 w-5 text-primary" />
            </div>
            <p className="font-bold">Noqo Wakiil Gudaha ah</p>
            <p className="text-sm text-muted-foreground">
              Become a Local Agent and earn commission helping customers across Somaliland.
            </p>
            <Link href="/become-agent">
              <Button variant="outline" className="gap-2">
                Codso — Apply <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <div className="border rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100/60 p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <Globe className="h-5 w-5 text-purple-600" />
            </div>
            <p className="font-bold">Noqo Wakiil Qurbo-joog ah</p>
            <p className="text-sm text-muted-foreground">
              Become a Diaspora Agent from Denmark, UK or anywhere abroad.
            </p>
            <Link href="/become-agent">
              <Button variant="outline" className="gap-2 border-purple-200 text-purple-700 hover:bg-purple-50">
                Codso — Apply <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
