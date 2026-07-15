import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Layout } from '@/components/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AgentBadge } from '@/components/agent-badge';
import {
  Loader2, Trophy, Star, ShoppingBag, Globe, Home, MapPin, Medal, Users
} from 'lucide-react';

interface LeaderboardAgent {
  id: number;
  agentId: string;
  fullName: string | null;
  city: string | null;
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

interface LeaderboardData {
  topLocal: LeaderboardAgent[];
  topDiaspora: LeaderboardAgent[];
  highestRated: LeaderboardAgent[];
  mostOrders: LeaderboardAgent[];
}

const RANK_STYLE = [
  'bg-amber-400 text-white shadow-amber-200',     // 🥇 1st
  'bg-slate-400 text-white shadow-slate-200',     // 🥈 2nd
  'bg-amber-600 text-white shadow-amber-300',     // 🥉 3rd
];

function RankBadge({ rank }: { rank: number }) {
  if (rank <= 3) {
    return (
      <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold shadow-md shrink-0 ${RANK_STYLE[rank - 1]}`}>
        {rank}
      </div>
    );
  }
  return (
    <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground shrink-0">
      {rank}
    </div>
  );
}

function AgentRow({ agent, rank }: { agent: LeaderboardAgent; rank: number }) {
  const initials = agent.fullName
    ? agent.fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : agent.agentId.slice(-2);
  const isDiaspora = agent.agentLocationType === 'diaspora';
  const location = isDiaspora
    ? [agent.countryName, agent.city].filter(Boolean).join(', ') || 'Diaspora'
    : agent.city ?? 'Somaliland';
  const orders = agent.liveOrdersCompleted ?? agent.ordersCompleted;

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.05, duration: 0.3 }}
    >
      <Link href={`/agents/${agent.agentId}`}>
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer hover:bg-muted/60 hover:shadow-sm ${rank <= 3 ? 'bg-gradient-to-r from-primary/5 to-transparent border border-primary/10' : ''}`}>
          <RankBadge rank={rank} />

          {/* Avatar */}
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
            rank === 1 ? 'bg-amber-100 text-amber-700' :
            rank === 2 ? 'bg-slate-100 text-slate-700' :
            rank === 3 ? 'bg-amber-50 text-amber-600' :
            'bg-primary/10 text-primary'
          }`}>
            {initials}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-semibold text-sm truncate">{agent.fullName ?? agent.agentId}</p>
              <AgentBadge badge={agent.badge} size="sm" />
              {isDiaspora ? (
                <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                  <Globe className="h-2.5 w-2.5" />Diaspora
                </span>
              ) : (
                <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                  <Home className="h-2.5 w-2.5" />Local
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{location}</span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 shrink-0 text-right">
            <div className="hidden sm:block">
              <div className="flex items-center gap-1 justify-end">
                <Star className={`h-3.5 w-3.5 ${parseFloat(agent.rating) > 0 ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30'}`} />
                <span className="text-sm font-bold">
                  {parseFloat(agent.rating) > 0 ? parseFloat(agent.rating).toFixed(1) : '—'}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">Qiimeyn</p>
            </div>
            <div>
              <div className="flex items-center gap-1 justify-end">
                <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-sm font-bold">{orders}</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Dalabyo</p>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function AgentList({ agents, emptyMsg }: { agents: LeaderboardAgent[]; emptyMsg: string }) {
  if (agents.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <Trophy className="h-10 w-10 mx-auto mb-2 opacity-20" />
        <p className="text-sm">{emptyMsg}</p>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      {agents.map((agent, i) => (
        <AgentRow key={agent.id} agent={agent} rank={i + 1} />
      ))}
    </div>
  );
}

export default function AgentLeaderboard() {
  const { data, isLoading } = useQuery<LeaderboardData>({
    queryKey: ['agents-leaderboard'],
    queryFn: async () => {
      const r = await fetch('/api/agents/leaderboard');
      if (!r.ok) throw new Error('Failed to load');
      return r.json() as Promise<LeaderboardData>;
    },
    staleTime: 60_000,
  });

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center space-y-3"
        >
          <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-2 rounded-full text-sm font-semibold border border-amber-200">
            <Trophy className="h-4 w-4" />
            Wakiillada Ugu Wanaagsan — Top Agents
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Isbaaraha Wakiillada</h1>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            Agent Leaderboard — celebrating our highest-performing agents across Somaliland and the diaspora.
          </p>
        </motion.div>

        {/* Top 3 podium (from mostOrders) */}
        {!isLoading && data && data.mostOrders.length >= 1 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            className="grid grid-cols-3 gap-3"
          >
            {/* 2nd place */}
            {data.mostOrders[1] ? (
              <div className="flex flex-col items-center gap-2 pt-4">
                <div className="h-14 w-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-lg border-2 border-slate-300 shadow">
                  {(data.mostOrders[1].fullName ?? 'A').slice(0, 2).toUpperCase()}
                </div>
                <Medal className="h-5 w-5 text-slate-400" />
                <p className="text-xs font-semibold text-center leading-tight truncate w-full text-center">
                  {data.mostOrders[1].fullName ?? data.mostOrders[1].agentId}
                </p>
                <div className="bg-slate-200 rounded-xl py-4 w-full text-center">
                  <p className="text-lg font-bold">{data.mostOrders[1].liveOrdersCompleted}</p>
                  <p className="text-[10px] text-muted-foreground">dalabyo</p>
                </div>
              </div>
            ) : <div />}

            {/* 1st place */}
            <div className="flex flex-col items-center gap-2">
              <div className="h-16 w-16 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-xl border-2 border-amber-400 shadow-lg shadow-amber-200">
                {(data.mostOrders[0]?.fullName ?? 'A').slice(0, 2).toUpperCase()}
              </div>
              <Trophy className="h-5 w-5 text-amber-500" />
              <p className="text-xs font-bold text-center leading-tight truncate w-full text-center">
                {data.mostOrders[0]?.fullName ?? data.mostOrders[0]?.agentId}
              </p>
              <div className="bg-amber-100 rounded-xl py-6 w-full text-center border border-amber-200">
                <p className="text-2xl font-bold text-amber-700">{data.mostOrders[0]?.liveOrdersCompleted}</p>
                <p className="text-[10px] text-muted-foreground">dalabyo</p>
              </div>
            </div>

            {/* 3rd place */}
            {data.mostOrders[2] ? (
              <div className="flex flex-col items-center gap-2 pt-6">
                <div className="h-12 w-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 font-bold border-2 border-amber-200 shadow">
                  {(data.mostOrders[2].fullName ?? 'A').slice(0, 2).toUpperCase()}
                </div>
                <Medal className="h-5 w-5 text-amber-600" />
                <p className="text-xs font-semibold text-center leading-tight truncate w-full text-center">
                  {data.mostOrders[2].fullName ?? data.mostOrders[2].agentId}
                </p>
                <div className="bg-amber-50 rounded-xl py-3 w-full text-center border border-amber-100">
                  <p className="text-base font-bold">{data.mostOrders[2].liveOrdersCompleted}</p>
                  <p className="text-[10px] text-muted-foreground">dalabyo</p>
                </div>
              </div>
            ) : <div />}
          </motion.div>
        )}

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Card className="border-border/60">
            <CardContent className="p-0">
              <Tabs defaultValue="local">
                <div className="px-4 pt-4">
                  <TabsList className="w-full sm:w-auto">
                    <TabsTrigger value="local" className="gap-1.5">
                      <Home className="h-3.5 w-3.5" />Gudaha — Local
                    </TabsTrigger>
                    <TabsTrigger value="diaspora" className="gap-1.5">
                      <Globe className="h-3.5 w-3.5" />Qurbo-joog — Diaspora
                    </TabsTrigger>
                    <TabsTrigger value="rated" className="gap-1.5">
                      <Star className="h-3.5 w-3.5" />Qiimeynta — Rated
                    </TabsTrigger>
                    <TabsTrigger value="orders" className="gap-1.5">
                      <ShoppingBag className="h-3.5 w-3.5" />Dalabyo — Orders
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="local" className="px-2 pb-4 mt-2">
                  <div className="px-2">
                    <p className="text-xs text-muted-foreground mb-3 font-medium">Top local agents inside Somaliland</p>
                  </div>
                  <AgentList agents={data?.topLocal ?? []} emptyMsg="Wali wakiil gudaha la ansixin. No local agents yet." />
                </TabsContent>

                <TabsContent value="diaspora" className="px-2 pb-4 mt-2">
                  <div className="px-2">
                    <p className="text-xs text-muted-foreground mb-3 font-medium">Top diaspora agents around the world</p>
                  </div>
                  <AgentList agents={data?.topDiaspora ?? []} emptyMsg="Wali wakiil qurbo-joog la ansixin. No diaspora agents yet." />
                </TabsContent>

                <TabsContent value="rated" className="px-2 pb-4 mt-2">
                  <div className="px-2">
                    <p className="text-xs text-muted-foreground mb-3 font-medium">Highest customer ratings</p>
                  </div>
                  <AgentList agents={data?.highestRated ?? []} emptyMsg="Wali qiimeeyn la hayn. No ratings recorded yet." />
                </TabsContent>

                <TabsContent value="orders" className="px-2 pb-4 mt-2">
                  <div className="px-2">
                    <p className="text-xs text-muted-foreground mb-3 font-medium">Most completed orders overall</p>
                  </div>
                  <AgentList agents={data?.mostOrders ?? []} emptyMsg="Wali dalab dhameystiran ma jiro. No completed orders yet." />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* CTA */}
        <div className="text-center pt-2 pb-4 space-y-2">
          <p className="text-sm text-muted-foreground">
            Ma rabtaa inaaad wakiil noqoto? — Want to join the network?
          </p>
          <Link href="/become-agent">
            <span className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors cursor-pointer">
              <Users className="h-4 w-4" />
              Codso hadda — Apply now
            </span>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
