import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Gift, Users, TrendingUp, Star, Loader2,
  Package, LogIn, UserPlus, MessageSquare,
  ShoppingBag, BarChart3, Megaphone, Trophy,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

// ─── Types ────────────────────────────────────────────────────────────────────

type UserRewardStat = {
  userId: string;
  totalEarned: number;
  totalRedeemed: number;
  balance: number;
};

type RewardsData = {
  stats: UserRewardStat[];
  totalPointsInCirculation: number;
};

// ─── Daily check-in schedule ─────────────────────────────────────────────────

const CHECKIN_DAYS = [
  { day: 1, points: 5, bonus: false },
  { day: 2, points: 5, bonus: false },
  { day: 3, points: 10, bonus: false },
  { day: 4, points: 10, bonus: false },
  { day: 5, points: 15, bonus: false },
  { day: 6, points: 20, bonus: false },
  { day: 7, points: 50, bonus: true },
];

// ─── How points are earned ───────────────────────────────────────────────────

const EARN_METHODS = [
  {
    emoji: "📦",
    icon: Package,
    titleSo: "Iibsiga",
    titleEn: "Purchase",
    desc: "Points awarded per order — set by admin per transaction.",
    color: "bg-blue-50 border-blue-200",
  },
  {
    emoji: "🔑",
    icon: LogIn,
    titleSo: "Gal-maalinlaha",
    titleEn: "Daily Login",
    desc: "5–50 pts/day based on 7-day streak. Miss a day and the streak resets.",
    color: "bg-amber-50 border-amber-200",
  },
  {
    emoji: "👥",
    icon: UserPlus,
    titleSo: "Qofka aad soo bandhigtay",
    titleEn: "Referral",
    desc: "Variable bonus when a referred user completes their first order.",
    color: "bg-green-50 border-green-200",
  },
  {
    emoji: "⭐",
    icon: MessageSquare,
    titleSo: "Tixgelinta",
    titleEn: "Review",
    desc: "Variable points for submitting a verified product review.",
    color: "bg-purple-50 border-purple-200",
  },
  {
    emoji: "🎯",
    icon: ShoppingBag,
    titleSo: "Dalabkii Koowaad",
    titleEn: "First Order",
    desc: "Bonus points awarded on completing your very first order.",
    color: "bg-pink-50 border-pink-200",
  },
  {
    emoji: "📈",
    icon: BarChart3,
    titleSo: "Dalab Weyn (>$100)",
    titleEn: "Large Order (>$100)",
    desc: "Bonus points for orders exceeding $100 total value.",
    color: "bg-orange-50 border-orange-200",
  },
  {
    emoji: "🎉",
    icon: Megaphone,
    titleSo: "Olole",
    titleEn: "Campaign",
    desc: "Variable points — manually awarded by admin during special campaigns.",
    color: "bg-cyan-50 border-cyan-200",
  },
];

// ─── Main Component ──────────────────────────────────────────────────────────

export default function AdminRewards() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Award form state
  const [awardForm, setAwardForm] = useState({
    userId: "",
    points: "",
    transactionType: "earned_campaign",
    description: "",
  });

  // ── Query ──
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "rewards"],
    enabled: user?.role === "admin",
    queryFn: async () => {
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/admin/rewards`);
      if (!res.ok) throw new Error("Failed to load rewards data");
      return res.json() as Promise<RewardsData>;
    },
  });

  // ── Award mutation ──
  const awardMutation = useMutation({
    mutationFn: async (payload: {
      userId: string;
      points: number;
      transactionType: string;
      description: string;
    }) => {
      const res = await authedFetch(`${import.meta.env.BASE_URL}api/admin/rewards/award`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(err.error ?? "Failed to award points");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Dhibcaha la gudbiyay! / Points awarded!");
      setAwardForm({ userId: "", points: "", transactionType: "earned_campaign", description: "" });
      queryClient.invalidateQueries({ queryKey: ["admin", "rewards"] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const handleAwardSubmit = () => {
    if (!awardForm.userId.trim()) {
      toast.error("Fadlan geli User ID.");
      return;
    }
    const pts = parseInt(awardForm.points, 10);
    if (isNaN(pts) || pts === 0) {
      toast.error("Fadlan geli dhibco sax ah (tiro ama tiro wax ka yar 0).");
      return;
    }
    awardMutation.mutate({
      userId: awardForm.userId.trim(),
      points: pts,
      transactionType: awardForm.transactionType,
      description: awardForm.description.trim(),
    });
  };

  const stats = data?.stats ?? [];
  const totalInCirculation = data?.totalPointsInCirculation ?? 0;
  const avgBalance =
    stats.length > 0 ? Math.round(totalInCirculation / stats.length) : 0;

  // Top 20 sorted by balance desc
  const topUsers = [...stats]
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 20);

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Gift className="h-7 w-7 text-primary" />
          Abaalmarinta Dhibcaha
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Rewards & Points Management</p>
      </div>

      {/* ── Stat cards (3) ── */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.1 } }, hidden: {} }}
      >
        {[
          {
            titleSo: "Dhibco Lacag-socodka ah",
            titleEn: "Total Points in Circulation",
            value: isLoading ? null : totalInCirculation.toLocaleString(),
            icon: TrendingUp,
            color: "text-blue-700 bg-blue-100",
          },
          {
            titleSo: "Isticmaalayaasha Dhibcaha",
            titleEn: "Users with Points",
            value: isLoading ? null : stats.length.toLocaleString(),
            icon: Users,
            color: "text-green-700 bg-green-100",
          },
          {
            titleSo: "Celceliska Dhibcaha",
            titleEn: "Average Balance",
            value: isLoading ? null : avgBalance.toLocaleString(),
            icon: BarChart3,
            color: "text-purple-700 bg-purple-100",
          },
        ].map((stat) => (
          <motion.div
            key={stat.titleEn}
            variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
          >
            <Card className="border-border shadow-sm h-full">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <p className="text-sm font-semibold">{stat.titleSo}</p>
                  <p className="text-xs text-muted-foreground">{stat.titleEn}</p>
                </div>
                <div className={`p-2 rounded-lg shrink-0 ${stat.color}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                {stat.value === null ? (
                  <Skeleton className="h-8 w-28" />
                ) : (
                  <div className="text-2xl font-bold">{stat.value}</div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Section 1: How Points Are Earned ── */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Sida Dhibcaha Loo Helo</h2>
          <p className="text-sm text-muted-foreground">How Points Are Earned</p>
        </div>

        <motion.div
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.07 } }, hidden: {} }}
        >
          {EARN_METHODS.map((method) => (
            <motion.div
              key={method.titleEn}
              variants={{ hidden: { opacity: 0, scale: 0.95 }, visible: { opacity: 1, scale: 1 } }}
            >
              <Card className={`border h-full ${method.color}`}>
                <CardContent className="pt-5 space-y-2">
                  <div className="text-3xl">{method.emoji}</div>
                  <div>
                    <p className="font-semibold text-sm leading-tight">{method.titleSo}</p>
                    <p className="text-xs text-muted-foreground">{method.titleEn}</p>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{method.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Section 2: Daily Check-In Schedule ── */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Jadwalka Gal-Maalinlaha</h2>
          <p className="text-sm text-muted-foreground">Daily Check-In Schedule</p>
        </div>

        <Card className="shadow-sm">
          <CardContent className="pt-6 space-y-4">
            {/* 7-day strip */}
            <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
              {CHECKIN_DAYS.map(({ day, points, bonus }) => (
                <div
                  key={day}
                  className={`flex-1 min-w-[72px] flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 py-4 px-2 transition-colors ${
                    bonus
                      ? "border-amber-400 bg-amber-50"
                      : "border-border bg-muted/30"
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      bonus ? "text-amber-600" : "text-muted-foreground"
                    }`}
                  >
                    Maalin {day}
                  </span>
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${
                      bonus
                        ? "bg-amber-400 text-white shadow-md"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {bonus ? "⭐" : day}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      bonus ? "text-amber-700" : "text-foreground"
                    }`}
                  >
                    {points} pts
                  </span>
                  {bonus && (
                    <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wide">
                      Bonus!
                    </span>
                  )}
                </div>
              ))}
            </div>

            <Separator />

            {/* Streak explanation */}
            <div className="flex items-start gap-3 bg-muted/30 rounded-lg p-3">
              <span className="text-xl mt-0.5">⚠️</span>
              <div>
                <p className="text-sm font-semibold">Silsilada waa dib u bilowdaa / Streak Reset</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Haddaad maalin ka maqnaatid, silsiladaadu waxay dib ugu bilaabataa Maalin 1.
                  Tababaro joogso inaad maalin walba soo gasho.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  If you miss a day, your streak resets back to Day 1. Keep logging in every day to reach the Day 7 bonus (50 pts ⭐).
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* ── Section 3: Top Users by Balance ── */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Isticmaalayaasha Ugu Sarreeya</h2>
          <p className="text-sm text-muted-foreground">Top Users by Balance</p>
        </div>

        <Card className="shadow-sm">
          {isLoading ? (
            <CardContent className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-md" />
              ))}
            </CardContent>
          ) : topUsers.length === 0 ? (
            <CardContent className="py-16 text-center text-muted-foreground">
              Weli dhibco la helin / No reward data yet.
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="pl-5 w-16">
                    <span className="font-semibold">#</span>
                  </TableHead>
                  <TableHead>
                    <span className="font-semibold">Isticmaalaha</span>
                    <span className="block text-[10px] text-muted-foreground font-normal">User ID</span>
                  </TableHead>
                  <TableHead className="text-right">
                    <span className="font-semibold">Dhibco</span>
                    <span className="block text-[10px] text-muted-foreground font-normal">Balance</span>
                  </TableHead>
                  <TableHead className="text-right">
                    <span className="font-semibold">Guud Helay</span>
                    <span className="block text-[10px] text-muted-foreground font-normal">Total Earned</span>
                  </TableHead>
                  <TableHead className="text-right pr-5">
                    <span className="font-semibold">La Isticmaalay</span>
                    <span className="block text-[10px] text-muted-foreground font-normal">Total Redeemed</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topUsers.map((u, idx) => {
                  const rank = idx + 1;
                  const rowBg =
                    rank === 1
                      ? "bg-amber-50 hover:bg-amber-100/60"
                      : rank === 2
                      ? "bg-gray-100 hover:bg-gray-200/60"
                      : rank === 3
                      ? "bg-orange-50 hover:bg-orange-100/60"
                      : "hover:bg-muted/50";

                  return (
                    <TableRow key={u.userId} className={rowBg}>
                      <TableCell className="pl-5 font-bold text-sm">
                        {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-sm text-muted-foreground">
                          {u.userId.length > 12 ? `${u.userId.slice(0, 12)}…` : u.userId}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-bold text-sm">
                        {u.balance.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {u.totalEarned.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right pr-5 text-sm text-muted-foreground">
                        {u.totalRedeemed.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      {/* ── Section 4: Award Points Form ── */}
      <section className="space-y-4">
        <Card className="shadow-sm">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <div>
                <p className="font-bold">Siinta Dhibcaha</p>
                <p className="text-xs font-normal text-muted-foreground">Award Points</p>
              </div>
            </CardTitle>
            <CardDescription>
              Si gaar ah u sii dhibco isticmaale, ama ka jar (tiro taban).
              <br />
              <span className="text-xs">Award points to a specific user (use a negative number to deduct).</span>
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-6">
            <div className="space-y-4 max-w-lg">
              {/* User ID */}
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">User ID *</span>
                  <span className="block text-xs text-muted-foreground">Aqoonsiga isticmaalaha</span>
                </Label>
                <Input
                  value={awardForm.userId}
                  onChange={(e) => setAwardForm((f) => ({ ...f, userId: e.target.value }))}
                  placeholder="User ID"
                  className="font-mono"
                />
              </div>

              {/* Points */}
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Dhibcaha *</span>
                  <span className="block text-xs text-muted-foreground">
                    Points (positive = add, negative = deduct)
                  </span>
                </Label>
                <Input
                  type="number"
                  value={awardForm.points}
                  onChange={(e) => setAwardForm((f) => ({ ...f, points: e.target.value }))}
                  placeholder="+100 ama -50"
                />
              </div>

              {/* Transaction type */}
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Nooca Macaamalka</span>
                  <span className="block text-xs text-muted-foreground">Transaction Type</span>
                </Label>
                <Select
                  value={awardForm.transactionType}
                  onValueChange={(v) => setAwardForm((f) => ({ ...f, transactionType: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="earned_campaign">
                      Olole / Campaign Award
                    </SelectItem>
                    <SelectItem value="adjusted">
                      Hagaajin / Manual Adjustment
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label>
                  <span className="font-semibold">Sharaxaad</span>
                  <span className="block text-xs text-muted-foreground">Description (optional)</span>
                </Label>
                <Textarea
                  value={awardForm.description}
                  onChange={(e) => setAwardForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Sababta dhibcaha… / Reason for awarding points…"
                  rows={2}
                />
              </div>

              {/* Submit */}
              <Button
                onClick={handleAwardSubmit}
                disabled={awardMutation.isPending}
                className="w-full gap-2"
              >
                {awardMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Sii Dhibcaha / Award Points
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
