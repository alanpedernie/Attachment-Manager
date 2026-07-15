import { useQuery } from '@tanstack/react-query';
import { useRoute, Link } from 'wouter';
import { motion } from 'framer-motion';
import QRCode from 'react-qr-code';
import { Layout } from '@/components/layout';
import { Card, CardContent } from '@/components/ui/card';
import { AgentBadge } from '@/components/agent-badge';
import {
  Loader2, MapPin, Star, ShoppingBag, Calendar, Users,
  Globe, Home, ArrowLeft, Share2, CheckCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface PublicAgentProfile {
  id: number;
  agentId: string;
  fullName: string | null;
  city: string | null;
  status: string;
  rating: string;
  badge: string;
  ordersCompleted: number;
  customersHelped: number;
  approvedAt: string | null;
  agentLocationType: string | null;
  countryCode: string | null;
  countryName: string | null;
  serviceAreas: string[] | null;
  liveOrdersCompleted: number;
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i < full
              ? 'fill-amber-400 text-amber-400'
              : i === full && half
              ? 'fill-amber-200 text-amber-400'
              : 'text-muted-foreground/20'
          }`}
        />
      ))}
      {rating > 0 && (
        <span className="ml-1 text-sm font-semibold text-amber-600">
          {rating.toFixed(1)}
        </span>
      )}
    </span>
  );
}

export default function AgentProfile() {
  const [, params] = useRoute('/agents/:agentId');
  const agentId = params?.agentId ?? '';

  const profileUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/agents/${agentId}`
    : `https://dalboiyofaaiido.com/agents/${agentId}`;

  const { data, isLoading, error } = useQuery<{ agent: PublicAgentProfile }>({
    queryKey: ['agent-public-profile', agentId],
    queryFn: async () => {
      const r = await fetch(`/api/agents/${agentId}`);
      if (r.status === 404) throw new Error('not_found');
      if (!r.ok) throw new Error(`server_error_${r.status}`);
      return r.json() as Promise<{ agent: PublicAgentProfile }>;
    },
    enabled: !!agentId,
  });

  const agent = data?.agent;
  const isDiaspora = agent?.agentLocationType === 'diaspora';
  const location = isDiaspora
    ? [agent?.countryName, agent?.city].filter(Boolean).join(', ') || 'Diaspora'
    : agent?.city || null;

  const initials = agent?.fullName
    ? agent.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : agentId.slice(-2);

  const joinDate = agent?.approvedAt
    ? new Date(agent.approvedAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

  const orders = agent?.liveOrdersCompleted ?? agent?.ordersCompleted ?? 0;

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: `${agent?.fullName ?? agentId} — Dalbo iyo Faa'iido`, url: profileUrl });
    } else {
      navigator.clipboard.writeText(profileUrl);
      toast.success('Profile link copied!');
    }
  }

  if (isLoading) return (
    <Layout>
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    </Layout>
  );

  const isNotFound = !agent && (error as Error | null)?.message === 'not_found';
  const isServerError = !agent && (error as Error | null)?.message?.startsWith('server_error');

  if (error || !agent) return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        {isServerError ? (
          <>
            <p className="text-2xl font-bold">Something went wrong</p>
            <p className="text-muted-foreground">We couldn't load this agent profile. Please try again in a moment.</p>
          </>
        ) : isNotFound || !agent ? (
          <>
            <p className="text-2xl font-bold">Agent not found</p>
            <p className="text-muted-foreground">This agent profile does not exist or may have been removed.</p>
          </>
        ) : null}
        <Link href="/agents">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" />Back to agents
          </Button>
        </Link>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Back */}
        <Link href="/agents">
          <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Wakiillada — All Agents
          </button>
        </Link>

        {/* Profile card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Card className="overflow-hidden border-border/60 shadow-sm">
            {/* Banner gradient */}
            <div className={`h-28 ${isDiaspora
              ? 'bg-gradient-to-br from-violet-500 to-purple-700'
              : 'bg-gradient-to-br from-primary/80 to-primary'
            }`} />

            <CardContent className="p-6 -mt-14 space-y-4">
              {/* Avatar row */}
              <div className="flex items-end justify-between">
                <div className="h-20 w-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center text-primary font-bold text-2xl">
                  {initials}
                </div>
                <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5 mb-1">
                  <Share2 className="h-4 w-4" />Share
                </Button>
              </div>

              {/* Name + badges */}
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold">{agent.fullName ?? agentId}</h1>
                <div className="flex items-center gap-2 flex-wrap">
                  <AgentBadge badge={agent.badge} size="md" />
                  {isDiaspora ? (
                    <span className="inline-flex items-center gap-1 text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-medium">
                      <Globe className="h-3 w-3" />Diaspora Agent
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                      <Home className="h-3 w-3" />Local Agent
                    </span>
                  )}
                  <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                    {agent.agentId}
                  </span>
                </div>
              </div>

              {/* Location + join */}
              {(location || joinDate) && (
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  {location && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 shrink-0" />{location}
                    </span>
                  )}
                  {joinDate && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 shrink-0" />Member since {joinDate}
                    </span>
                  )}
                </div>
              )}

              {/* Rating */}
              {parseFloat(agent.rating) > 0 && (
                <StarRating rating={parseFloat(agent.rating)} />
              )}

              {/* Service areas */}
              {isDiaspora && agent.serviceAreas && agent.serviceAreas.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground font-medium">Serves customers in / Aagagga uu adeegsan yahay</p>
                  <div className="flex flex-wrap gap-1.5">
                    {agent.serviceAreas.map(area => (
                      <span key={area} className="text-xs bg-muted px-2 py-0.5 rounded-md border border-border/60">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Verification */}
              <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-100">
                <CheckCircle className="h-4 w-4 shrink-0" />
                <span className="text-xs font-medium">
                  Wakiil Xaqiijisan — Verified Agent · Dalbo iyo Faa'iido
                </span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stats grid */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { icon: ShoppingBag, value: orders, labelSo: 'Dalabyo', labelEn: 'Orders' },
            { icon: Users, value: agent.customersHelped, labelSo: 'Macaamiil', labelEn: 'Customers' },
            {
              icon: Star,
              value: parseFloat(agent.rating) > 0 ? parseFloat(agent.rating).toFixed(1) : '—',
              labelSo: 'Qiimeyn', labelEn: 'Rating'
            },
          ].map(({ icon: Icon, value, labelSo, labelEn }) => (
            <Card key={labelEn} className="border-border/60">
              <CardContent className="p-4 text-center">
                <Icon className="h-5 w-5 mx-auto text-muted-foreground mb-2" />
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs font-medium">{labelSo}</p>
                <p className="text-[10px] text-muted-foreground">{labelEn}</p>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        {/* QR code */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <Card className="border-border/60">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="bg-white p-3 rounded-xl border border-border/60 shadow-sm">
                  <QRCode value={profileUrl} size={120} level="M" />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <p className="font-semibold">Xaqiiji Wakiilka — Verify this Agent</p>
                  <p className="text-sm text-muted-foreground">
                    Scan this QR code to verify that this is an official Dalbo iyo Faa'iido agent.
                  </p>
                  <p className="text-xs text-muted-foreground font-mono break-all">{profileUrl}</p>
                  <Button size="sm" variant="outline" onClick={handleShare} className="gap-1.5 mt-1">
                    <Share2 className="h-3.5 w-3.5" />Share Profile
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Find agents CTA */}
        <div className="text-center pt-2 pb-4">
          <Link href="/agents">
            <Button variant="ghost" className="gap-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              See all agents
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
