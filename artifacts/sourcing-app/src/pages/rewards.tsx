import { useState } from "react";
import { Link } from "wouter";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Star, Zap, Gift, Calendar, TrendingUp, CheckCircle2, Loader2, ShoppingBag,
  ArrowRight, Flame, Truck, Percent, Sparkles, Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { authedFetch } from "@/lib/authed-fetch";
import { useAuth } from "@/hooks/useAuth";
import { ProtectedImage } from "@/components/ProtectedImage";

// Points schedule (days 1-7)
const CHECKIN_SCHEDULE = [5, 5, 10, 10, 15, 20, 50];

// Tier thresholds — cosmetic only, progress toward discount is admin-configured
const TIERS = [
  { name: "Bronze",  nameSo: "Naxaas",   min: 0,    max: 499,  color: "text-amber-700",  bg: "bg-amber-100",  border: "border-amber-300",  emoji: "🥉" },
  { name: "Silver",  nameSo: "Lacag",    min: 500,  max: 1499, color: "text-slate-600",  bg: "bg-slate-100",  border: "border-slate-300",  emoji: "🥈" },
  { name: "Gold",    nameSo: "Dahab",    min: 1500, max: 3999, color: "text-yellow-600", bg: "bg-yellow-50",  border: "border-yellow-300", emoji: "🥇" },
  { name: "Diamond", nameSo: "Almaasin", min: 4000, max: 99999,color: "text-blue-600",   bg: "bg-blue-50",    border: "border-blue-300",   emoji: "💎" },
];

function getTier(points: number) {
  return TIERS.find((t) => points >= t.min && points <= t.max) ?? TIERS[0];
}

interface SpecialOffer {
  title: string;
  titleSo?: string;
  emoji?: string;
  description?: string;
}

interface RewardsData {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  purchasePoints: number;
  recentTransactions: {
    id: number;
    points: number;
    transactionType: string;
    description: string | null;
    createdAt: string;
  }[];
  config: {
    pointsPerOrderDollar: number;
    discountThresholdPoints: number;
    discountPercent: number;
    reducedShippingThresholdPoints: number;
    freeShippingThresholdPoints: number;
  };
  discountProgress: {
    points: number;
    threshold: number;
    percent: number;
    unlocked: boolean;
    progressPct: number;
  };
  shippingStatus: {
    points: number;
    reducedThreshold: number;
    freeThreshold: number;
    hasReducedShipping: boolean;
    hasFreeShipping: boolean;
  };
  specialOffers: SpecialOffer[];
}

interface CheckinStatus {
  checkedInToday: boolean;
  streakDay: number;
  currentStreak: number;
}

interface Recommendation {
  id: number;
  slug: string;
  name: string;
  nameSo: string | null;
  category: string | null;
  price: string | null;
  currency: string | null;
  imageObjectPath: string | null;
}

export default function RewardsPage() {
  usePageMeta({ title: "Abaalmarinta — Rewards & Discounts", description: "Earn points for every order. Track progress toward discounts, shipping rewards and personalised offers.", path: "/rewards" });
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: rewards, isLoading: rewardsLoading } = useQuery<RewardsData>({
    queryKey: ["rewards-me"],
    queryFn: async () => {
      const res = await authedFetch("/api/rewards/me");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!user,
  });

  const { data: checkin } = useQuery<CheckinStatus>({
    queryKey: ["checkin-status"],
    queryFn: async () => {
      const res = await authedFetch("/api/checkin/status");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!user,
  });

  const { data: recsData } = useQuery<{ recommendations: Recommendation[] }>({
    queryKey: ["rewards-recommendations"],
    queryFn: async () => {
      const res = await authedFetch("/api/rewards/recommendations");
      if (!res.ok) return { recommendations: [] };
      return res.json();
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const checkinMutation = useMutation({
    mutationFn: async () => {
      const res = await authedFetch("/api/checkin", { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      if (data.alreadyCheckedIn) {
        toast.info("Maanta horey u soo gashay! / Already checked in today.");
      } else {
        toast.success(`✅ +${data.pointsEarned} dhibco! Maalin ${data.streakDay} / Day ${data.streakDay} streak`);
      }
      queryClient.invalidateQueries({ queryKey: ["rewards-me"] });
      queryClient.invalidateQueries({ queryKey: ["checkin-status"] });
    },
    onError: () => toast.error("Khalad ayaa dhacay / Check-in failed"),
  });

  const balance = rewards?.balance ?? 0;
  const tier = getTier(balance);
  const nextTier = TIERS.find((t) => t.min > tier.min);
  const tierProgress = nextTier
    ? Math.min(100, Math.round(((balance - tier.min) / (nextTier.min - tier.min)) * 100))
    : 100;

  const streakDay = checkin?.streakDay ?? checkin?.currentStreak ?? 0;
  const checkedInToday = checkin?.checkedInToday ?? false;
  const nextCheckinPoints = CHECKIN_SCHEDULE[Math.min(streakDay, 6)];

  const discountProgress = rewards?.discountProgress;
  const shippingStatus = rewards?.shippingStatus;
  const specialOffers = rewards?.specialOffers ?? [];
  const recommendations = recsData?.recommendations ?? [];

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <Gift className="w-16 h-16 text-amber-300" />
        <div>
          <h1 className="text-2xl font-extrabold">Abaalmarinta & Qiimo-dhimis / Rewards & Discounts</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Gal si aad u aragto dhibcahaaga, qiimo-dhimista, iyo abaalmarintooda.
          </p>
          <p className="text-xs text-muted-foreground">Log in to see your points, discounts and shipping rewards.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/login?next=/rewards">
            <Button className="rounded-full">Gal / Log In</Button>
          </Link>
          <Link href="/register?next=/rewards">
            <Button variant="outline" className="rounded-full">Samee Akoon / Sign Up</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* ── Hero banner with points + tier ─────────────────────────────── */}
      <div className="bg-gradient-to-br from-[#1e2d5a] via-[#243568] to-[#1a274f] text-white px-5 pt-10 pb-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-56 h-56 rounded-full bg-amber-400 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full bg-blue-400 blur-3xl" />
        </div>
        <div className="relative max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-12 h-12 rounded-2xl ${tier.bg} flex items-center justify-center text-2xl border-2 ${tier.border}`}>
              {tier.emoji}
            </div>
            <div>
              <p className="text-white/60 text-xs">Heerkaaga / Your tier</p>
              <p className="font-bold text-base text-amber-300">
                {tier.nameSo} / {tier.name}
              </p>
            </div>
          </div>

          {rewardsLoading ? (
            <div className="h-14 flex items-center"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <p className="text-5xl font-extrabold tracking-tight">{balance.toLocaleString()}</p>
              <p className="text-white/70 text-sm mt-1">Dhibco / Points</p>
            </motion.div>
          )}

          {/* Tier progress */}
          {nextTier && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-white/60 mb-1">
                <span>{tier.name}</span>
                <span>{nextTier.emoji} {nextTier.name} — {(nextTier.min - balance).toLocaleString()} more pts</span>
              </div>
              <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-amber-400 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${tierProgress}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-6 space-y-6">

        {/* ── Purchase progress toward discount ───────────────────────── */}
        {discountProgress && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border-2 p-5 ${discountProgress.unlocked ? "border-green-300 bg-green-50 dark:bg-green-950/20" : "border-primary/20 bg-primary/5"}`}
          >
            <div className="flex items-center gap-2 mb-2">
              <Percent className={`w-4 h-4 ${discountProgress.unlocked ? "text-green-600" : "text-primary"}`} />
              <p className="font-bold text-sm">
                {discountProgress.unlocked
                  ? `🎉 ${discountProgress.percent}% Qiimo-dhimis La Xidlay! / Discount Unlocked!`
                  : `Socodka Qiimo-dhimista / Discount Progress`}
              </p>
            </div>
            {discountProgress.unlocked ? (
              <p className="text-sm text-green-700 dark:text-green-400 mb-2">
                Haddaad codsato alaabta xigta, ku xusi in aad leedahay {discountProgress.percent}% qiimo-dhimis.
                <br />
                <span className="text-xs text-muted-foreground">Mention your {discountProgress.percent}% discount on your next order request.</span>
              </p>
            ) : (
              <p className="text-xs text-muted-foreground mb-3">
                {(discountProgress.threshold - balance).toLocaleString()} more points to unlock {discountProgress.percent}% off your next order
              </p>
            )}
            <div className="h-3 bg-muted rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${discountProgress.unlocked ? "bg-green-500" : "bg-primary"}`}
                initial={{ width: 0 }}
                animate={{ width: `${discountProgress.progressPct}%` }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
              <span>{balance.toLocaleString()} pts</span>
              <span>{discountProgress.threshold.toLocaleString()} pts</span>
            </div>
          </motion.div>
        )}

        {/* ── Shipping rewards ────────────────────────────────────────── */}
        {shippingStatus && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border/60 bg-card p-5 space-y-3"
          >
            <div className="flex items-center gap-2 mb-1">
              <Truck className="w-4 h-4 text-blue-500" />
              <p className="font-bold text-sm">Abaalmarinta Gashaandhigga / Shipping Rewards</p>
            </div>

            {/* Reduced shipping */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Gashaandhig Yar / Reduced Shipping</span>
                {shippingStatus.hasReducedShipping
                  ? <Badge className="text-[10px] bg-green-100 text-green-700 hover:bg-green-100">✓ Unlocked</Badge>
                  : <span className="text-muted-foreground">{(shippingStatus.reducedThreshold - balance).toLocaleString()} pts away</span>}
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${shippingStatus.hasReducedShipping ? "bg-green-500" : "bg-blue-400"}`}
                  style={{ width: `${Math.min(100, Math.round((balance / shippingStatus.reducedThreshold) * 100))}%` }}
                />
              </div>
            </div>

            {/* Free shipping */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Gashaandhig Bilaash ah / Free Shipping</span>
                {shippingStatus.hasFreeShipping
                  ? <Badge className="text-[10px] bg-blue-100 text-blue-700 hover:bg-blue-100">✓ Unlocked</Badge>
                  : <span className="text-muted-foreground">{(shippingStatus.freeThreshold - balance).toLocaleString()} pts away</span>}
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${shippingStatus.hasFreeShipping ? "bg-blue-500" : "bg-blue-300"}`}
                  style={{ width: `${Math.min(100, Math.round((balance / shippingStatus.freeThreshold) * 100))}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Special offers from admin ────────────────────────────────── */}
        {specialOffers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-base font-extrabold mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-500" />
              Qiimooyin Gaarka ah / Special Offers
            </h2>
            <div className="space-y-2">
              {specialOffers.map((offer, i) => (
                <div key={i} className="flex items-start gap-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border border-purple-200 dark:border-purple-800 rounded-2xl px-4 py-3">
                  {offer.emoji && <span className="text-2xl shrink-0 mt-0.5">{offer.emoji}</span>}
                  <div>
                    <p className="font-bold text-sm">{offer.titleSo ?? offer.title}</p>
                    {offer.titleSo && <p className="text-xs text-muted-foreground">{offer.title}</p>}
                    {offer.description && (
                      <p className="text-xs text-muted-foreground mt-0.5">{offer.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Daily check-in ───────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl border-2 p-5 ${checkedInToday ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Flame className={`w-4 h-4 ${streakDay > 0 ? "text-orange-500" : "text-muted-foreground"}`} />
                <p className="font-bold text-sm">
                  {checkedInToday
                    ? `Maanta waa soo gashay! Silsiladda: ${streakDay} maalin`
                    : "Maalinlaha soo gal — Kasbo Dhibco"}
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                {checkedInToday
                  ? `Today's check-in done! Streak: day ${streakDay}`
                  : `Daily check-in — Earn points. Streak: ${streakDay} days`}
              </p>

              {/* 7-day streak dots */}
              <div className="flex gap-1.5 mt-3">
                {CHECKIN_SCHEDULE.map((pts, i) => {
                  const dayNum = i + 1;
                  const done = streakDay >= dayNum;
                  const isToday = streakDay + 1 === dayNum && !checkedInToday;
                  return (
                    <div key={i} className="flex flex-col items-center gap-0.5">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border-2 ${
                          done
                            ? "bg-green-500 border-green-600 text-white"
                            : isToday
                            ? "bg-amber-400 border-amber-500 text-black"
                            : "bg-white border-gray-200 text-gray-400"
                        }`}
                      >
                        {done ? "✓" : isToday ? "!" : dayNum}
                      </div>
                      <span className="text-[9px] text-muted-foreground">+{pts}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex-shrink-0">
              {checkedInToday ? (
                <div className="flex flex-col items-center gap-1">
                  <CheckCircle2 className="w-8 h-8 text-green-500" />
                  <span className="text-xs text-green-700 font-semibold">Done!</span>
                </div>
              ) : (
                <Button
                  size="sm"
                  className="rounded-full bg-amber-500 hover:bg-amber-600 text-black font-bold gap-1"
                  onClick={() => checkinMutation.mutate()}
                  disabled={checkinMutation.isPending}
                >
                  {checkinMutation.isPending
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <Zap className="w-3.5 h-3.5" />}
                  +{nextCheckinPoints} pts
                </Button>
              )}
            </div>
          </div>
        </motion.div>

        {/* ── Stats ───────────────────────────────────────────────────── */}
        {rewards && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/30 border border-border/40 rounded-2xl p-4 text-center">
              <Star className="w-5 h-5 text-amber-500 mx-auto mb-1" />
              <p className="text-2xl font-extrabold">{rewards.totalEarned.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Dhamaan / Total earned</p>
            </div>
            <div className="bg-muted/30 border border-border/40 rounded-2xl p-4 text-center">
              <Gift className="w-5 h-5 text-purple-500 mx-auto mb-1" />
              <p className="text-2xl font-extrabold">{rewards.totalSpent.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">La adeegsaday / Spent</p>
            </div>
          </div>
        )}

        {/* ── How to earn ─────────────────────────────────────────────── */}
        <div>
          <h2 className="text-base font-extrabold mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-500" />
            Sidee dhibco loogu helaa? / How to earn points
          </h2>
          <div className="space-y-2">
            {[
              { icon: "📦", so: "Dalab gudbi", en: "Place an order", pts: "50" },
              { icon: "✅", so: "Dalabka la dhammeeyay", en: "Complete a delivery", pts: `${rewards?.config.pointsPerOrderDollar ?? 10}pts/$` },
              { icon: "📅", so: "Maalinlaha soo gal", en: "Daily check-in", pts: "5–50" },
              { icon: "⭐", so: "Faallo soo dir", en: "Submit a review", pts: "10–30" },
              { icon: "🎉", so: "Codsiga koowaad", en: "First order bonus", pts: "25" },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between bg-muted/30 rounded-xl px-4 py-2.5 border border-border/40">
                <div className="flex items-center gap-3">
                  <span className="text-lg">{item.icon}</span>
                  <div>
                    <p className="text-sm font-semibold">{item.so}</p>
                    <p className="text-xs text-muted-foreground">{item.en}</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-amber-600">+{item.pts}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Personalized recommendations ────────────────────────────── */}
        {recommendations.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="text-base font-extrabold mb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-emerald-500" />
              Ku Saleysan Taariikhda / Recommended for You
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {recommendations.map(rec => (
                <Link key={rec.id} href={`/gallery/${rec.slug}`}>
                  <div className="border border-border/50 rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer bg-card">
                    <div className="h-28 bg-muted overflow-hidden">
                      {rec.imageObjectPath ? (
                        <ProtectedImage
                          objectPath={rec.imageObjectPath}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                          <ShoppingBag className="w-8 h-8" />
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-semibold line-clamp-2 leading-tight">{rec.nameSo ?? rec.name}</p>
                      {rec.price && (
                        <p className="text-xs text-primary font-bold mt-1">
                          {rec.currency ?? "$"}{parseFloat(rec.price).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <Link href="/gallery">
              <Button variant="outline" size="sm" className="w-full mt-2 gap-1.5 rounded-full">
                Dhammaan Alaabta / Browse All
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </motion.div>
        )}

        {/* ── Recent transactions ─────────────────────────────────────── */}
        {rewards?.recentTransactions && rewards.recentTransactions.length > 0 && (
          <div>
            <h2 className="text-base font-extrabold mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              Dhaqdhaqaaqyada / Recent Activity
            </h2>
            <div className="space-y-2">
              {rewards.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between bg-white dark:bg-muted/20 border border-border/40 rounded-xl px-4 py-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{tx.description || tx.transactionType}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(tx.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <span className={`text-sm font-bold flex-shrink-0 ml-3 ${tx.points > 0 ? "text-green-600" : "text-red-500"}`}>
                    {tx.points > 0 ? "+" : ""}{tx.points}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TikTok Community ────────────────────────────────────────── */}
        <div className="bg-gradient-to-br from-black to-gray-900 text-white rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-[#EE1D52]/30 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full bg-[#69C9D0]/30 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-xl">🎵</div>
              <div>
                <p className="font-extrabold text-base">TikTok Community</p>
                <p className="text-white/60 text-xs">Ku soo biir bulshadayada</p>
              </div>
            </div>
            <p className="text-sm text-white/80 mb-4 leading-relaxed">
              Raac TikTok-kayaga si aad u aragto alaabta cusub, qiimooyinka, iyo abaalmarinta gaarka ah.{" "}
              <em className="text-white/60">Follow us for exclusive deals and community rewards.</em>
            </p>
            <div className="flex flex-wrap gap-2">
              <a href="https://www.tiktok.com/@dalboiyofaido" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 rounded-xl px-4 py-2 text-sm font-semibold transition-colors border border-white/20">
                <span>🎵</span> Raac / Follow
              </a>
              <a href="https://www.tiktok.com/@dalboiyofaido" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 bg-[#EE1D52]/80 hover:bg-[#EE1D52] rounded-xl px-4 py-2 text-sm font-semibold transition-colors">
                <span>❤️</span> @dalboiyofaido
              </a>
            </div>
            <p className="text-xs text-white/40 mt-3">
              Community members get early access to deals and bonus points.
            </p>
          </div>
        </div>

        {/* ── Empty state ─────────────────────────────────────────────── */}
        {rewards?.recentTransactions?.length === 0 && !rewardsLoading && (
          <div className="flex flex-col items-center py-10 gap-3 text-center">
            <ShoppingBag className="w-12 h-12 text-gray-200" />
            <div>
              <p className="font-bold text-sm">Wali dhibco ma lihid</p>
              <p className="text-xs text-muted-foreground">No points yet — start earning by placing an order!</p>
            </div>
            <Link href="/gallery">
              <Button size="sm" className="rounded-full gap-1.5 mt-1">
                Browse Products
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
