import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import QRCode from "react-qr-code";
import { useAuth } from "@/hooks/useAuth";
import { authedFetch } from "@/lib/authed-fetch";
import { Bil } from "@/components/bil";
import { AgentBadge } from "@/components/agent-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2, Users, ShoppingBag, TrendingUp, DollarSign,
  AlertCircle, FileText, QrCode, Share2, ExternalLink, Plus,
  BookOpen, MessageSquare, Award, Star, BarChart3, CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

interface DashboardData {
  profile: {
    agentId: string;
    status: string;
    city: string | null;
    approvedAt: string | null;
    badge: string;
    ordersCompleted: number;
    customersHelped: number;
    agentLocationType: string | null;
    countryName: string | null;
  };
  stats: {
    totalCustomers: number;
    totalOrders: number;
    estimatedCommission: string;
    earnedCommission: string;
    availableForPayout: string;
    totalPaid: string;
  };
  recentOrders: Array<{
    id: number;
    platform: string;
    status: string;
    productName: string | null;
    quantity: number;
    createdAt: string;
    customerEmail: string | null;
  }>;
  agreementStatus: string | null;
  commissionPlanSummary: { model: string; payoutSchedule: string } | null;
}

const STATUS_COLOR: Record<string, string> = {
  pending_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  quoted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  payment_confirmed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  completed: "bg-green-200 text-green-900 dark:bg-green-900/30 dark:text-green-400",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  delivered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
};

export default function AgentDashboard() {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery<DashboardData>({
    queryKey: ["agent-dashboard"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/dashboard");
      if (!r.ok) throw new Error("Failed to load dashboard");
      return r.json();
    },
  });

  if (isLoading) return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
  if (error || !data) return (
    <div className="p-6 text-destructive">Failed to load agent dashboard.</div>
  );

  const { profile, stats, recentOrders, agreementStatus, commissionPlanSummary } = data;

  const profileUrl = typeof window !== "undefined"
    ? `${window.location.origin}/agents/${profile.agentId}`
    : `https://dalboiyofaaiido.com/agents/${profile.agentId}`;

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: `${profile.agentId} — Dalbo iyo Faa'iido`, url: profileUrl });
    } else {
      navigator.clipboard.writeText(profileUrl);
      toast.success("Profile link copied!");
    }
  }

  const statCards = [
    { icon: Users, label: "Macaamiisha", enLabel: "Customers", value: stats.totalCustomers, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950/30" },
    { icon: ShoppingBag, label: "Dalabaadka", enLabel: "Total Orders", value: stats.totalOrders, color: "text-purple-600", bg: "bg-purple-50 dark:bg-purple-950/30" },
    { icon: TrendingUp, label: "La Qiyaasay", enLabel: "Estimated", value: `$${parseFloat(stats.estimatedCommission).toFixed(2)}`, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950/30" },
    { icon: DollarSign, label: "La Bixin Karo", enLabel: "Available", value: `$${parseFloat(stats.availableForPayout).toFixed(2)}`, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950/30" },
  ];

  const pendingEarnings = parseFloat(stats.earnedCommission) - parseFloat(stats.availableForPayout);
  const completedCount = profile.ordersCompleted ?? recentOrders.filter(o => o.status === "delivered").length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-24 md:pb-6 space-y-6">

      {/* Agent Identity Card — unmistakable AGENT role header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Card className="border-2 border-emerald-300 dark:border-emerald-700 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                {/* Role badge */}
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-xs font-bold mb-2">
                  <Star className="h-3 w-3" />
                  WAKIIL — AGENT
                </div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 className="text-xl font-bold text-emerald-900 dark:text-emerald-100">
                    {user?.firstName} {user?.lastName}
                  </h1>
                  <AgentBadge badge={profile.badge ?? "new_agent"} size="sm" />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-mono text-emerald-700 dark:text-emerald-400">{profile.agentId}</span>
                  <Badge
                    variant={profile.status === "active" ? "default" : "destructive"}
                    className="text-[10px] h-5"
                  >
                    {profile.status === "active" ? "Firfircoon — Active" : profile.status}
                  </Badge>
                </div>
                {profile.city && (
                  <p className="text-xs text-muted-foreground mt-1">📍 {profile.city}{profile.countryName ? `, ${profile.countryName}` : ""}</p>
                )}
              </div>
              <div className="flex gap-2 flex-wrap">
                <Link href="/agent/orders/new">
                  <Button size="sm" className="bg-emerald-700 hover:bg-emerald-800 text-white gap-1">
                    <Plus className="h-3.5 w-3.5" />
                    <Bil so="Dalab cusub" en="New Assisted Order" size="sm" className="flex-row gap-1" />
                  </Button>
                </Link>
                {parseFloat(stats.availableForPayout) > 0 && (
                  <Link href="/agent/payouts">
                    <Button size="sm" variant="outline" className="border-emerald-300 gap-1">
                      <Bil so="Codso lacag-bixin" en="Request Payout" size="sm" className="flex-row gap-1" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Agreement alert */}
      {agreementStatus === "pending" && (
        <Alert className="border-amber-300 bg-amber-50 dark:bg-amber-950/20">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-amber-800 dark:text-amber-300">
              Heshiiskaaga waa la sugayaa ansixintaada — Your agreement awaits your acceptance.
            </span>
            <Link href="/agent/agreement">
              <Button size="sm" variant="outline" className="border-amber-300">
                <FileText className="h-3 w-3 mr-1" />
                <Bil so="Eeg heshiiska" en="View Agreement" size="sm" className="flex-row gap-1" />
              </Button>
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats — 2×2 on mobile, 4 across on sm+ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map(({ icon: Icon, label, enLabel, value, color, bg }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.3 }}
          >
            <Card className="hover:shadow-md transition-shadow border-border/60">
              <CardContent className="p-4 flex flex-col gap-1">
                <div className={`h-8 w-8 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs font-medium">{label}</p>
                <p className="text-[10px] text-muted-foreground">{enLabel}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* New Assisted Order CTA — shown when no orders exist */}
      {recentOrders.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.3 }}
        >
          <Card className="border-2 border-dashed border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-800">
            <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <ShoppingBag className="h-6 w-6 text-emerald-700" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-emerald-900 dark:text-emerald-100">
                  Wali dalab ma jiro — No orders yet
                </p>
                <p className="text-sm text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Gaadhsiiso macaamiilkaaga kuna caawin dalbashada alaabta.
                  Help your first customer place an order today.
                </p>
              </div>
              <Link href="/agent/orders/new">
                <Button className="bg-emerald-700 hover:bg-emerald-800 text-white gap-2 shrink-0">
                  <Plus className="h-4 w-4" />
                  New Assisted Order
                </Button>
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* QR code + public profile */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3, duration: 0.35 }}
        >
          <Card className="border-border/60 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <QrCode className="h-4 w-4 text-muted-foreground" />
                <Bil so="Boggaaga Dadweynaha" en="Your Public Profile" size="sm" />
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-center">
                <div className="bg-white p-2.5 rounded-xl border border-border/60 shadow-sm">
                  <QRCode value={profileUrl} size={110} level="M" />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                Xaaladda qaadkaan si macaamiishu u hubiiyaan in aad wakiil rasmiga ah tahay.
              </p>
              <p className="text-[11px] text-muted-foreground text-center">
                Share this QR so customers can verify you are an official agent.
              </p>
              <div className="space-y-2">
                <Button size="sm" variant="outline" className="w-full gap-2" onClick={handleShare}>
                  <Share2 className="h-3.5 w-3.5" />Share Profile Link
                </Button>
                <Link href={`/agents/${profile.agentId}`}>
                  <Button size="sm" variant="ghost" className="w-full gap-2 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" />View Public Profile
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Commission plan + recent orders */}
        <div className="lg:col-span-2 space-y-4">
          {/* Commission / Earnings breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.3 }}
          >
            <Card className="border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  <Bil so="Qorshaha gunno" en="Commission Plan" size="sm" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {commissionPlanSummary ? (
                  <>
                    <p className="font-mono text-sm bg-muted rounded px-2 py-1 w-fit">
                      {commissionPlanSummary.model.replace(/_/g, " ")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Jadwalka lacag-bixinta:{" "}
                      <span className="font-medium capitalize">{commissionPlanSummary.payoutSchedule}</span>
                    </p>
                    <Link href="/agent/earnings">
                      <Button size="sm" variant="outline" className="w-full">
                        <Bil so="Dakhliga" en="View Full Earnings" size="sm" className="flex-row gap-1" />
                      </Button>
                    </Link>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Qorshe gunno weli lama dejiyin. No commission plan set yet.
                  </p>
                )}
                <div className="pt-2 border-t grid grid-cols-3 gap-2">
                  <div className="bg-amber-50 dark:bg-amber-950/20 rounded-lg p-2">
                    <p className="text-[10px] text-muted-foreground">La Qiyaasay</p>
                    <p className="font-bold text-sm">${parseFloat(stats.estimatedCommission).toFixed(2)}</p>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950/20 rounded-lg p-2">
                    <p className="text-[10px] text-muted-foreground">Sugaysa Bixin</p>
                    <p className="font-bold text-sm">${pendingEarnings > 0 ? pendingEarnings.toFixed(2) : "0.00"}</p>
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-lg p-2">
                    <p className="text-[10px] text-muted-foreground">La Bixiyay</p>
                    <p className="font-bold text-sm">${parseFloat(stats.totalPaid).toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent orders */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.3 }}
          >
            <Card className="border-border/60">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">
                  <Bil so="Dalabaadkii ugu dambeeyey" en="Recent Orders" size="sm" />
                </CardTitle>
                <Link href="/agent/orders">
                  <Button size="sm" variant="ghost" className="text-xs">Dhamaan — All</Button>
                </Link>
              </CardHeader>
              <CardContent>
                {recentOrders.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    Wali dalab ma jiro. No orders yet.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {recentOrders.map(order => (
                      <Link key={order.id} href={`/orders/${order.id}`}>
                        <div className="flex items-center justify-between hover:bg-muted/50 rounded-xl px-3 py-2 transition-colors cursor-pointer">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">
                              #{String(order.id).padStart(5, "0")} {order.productName || order.platform}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">{order.customerEmail}</p>
                          </div>
                          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ml-2 whitespace-nowrap ${STATUS_COLOR[order.status] ?? "bg-gray-100 text-gray-800"}`}>
                            {order.status.replace(/_/g, " ")}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      {/* Performance Summary */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.3 }}
      >
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
              <Bil so="Waxqabadka" en="Performance Summary" size="sm" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="text-center p-3 bg-muted/30 rounded-lg border">
                <Award className="h-5 w-5 mx-auto mb-1 text-amber-500" />
                <p className="font-bold text-lg">{profile.badge?.replace(/_/g, " ") || "New Agent"}</p>
                <p className="text-[10px] text-muted-foreground">Darajada — Level</p>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg border">
                <CheckCircle2 className="h-5 w-5 mx-auto mb-1 text-emerald-500" />
                <p className="font-bold text-lg">{completedCount}</p>
                <p className="text-[10px] text-muted-foreground">Dhamaysatay — Completed</p>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg border">
                <Users className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                <p className="font-bold text-lg">{stats.totalCustomers}</p>
                <p className="text-[10px] text-muted-foreground">Macaamiil — Customers</p>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg border">
                <DollarSign className="h-5 w-5 mx-auto mb-1 text-purple-500" />
                <p className="font-bold text-lg">${parseFloat(stats.earnedCommission).toFixed(0)}</p>
                <p className="text-[10px] text-muted-foreground">Guud Gunno — Total Earned</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Support & Training */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.3 }}
      >
        <Card className="border-border/60 bg-muted/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              <Bil so="Taageero & Tababar" en="Support & Training" size="sm" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link href="/agent/agreement">
                <div className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow cursor-pointer">
                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Heshiiskaaga</p>
                    <p className="text-xs text-muted-foreground">Your Agreement</p>
                  </div>
                </div>
              </Link>
              <Link href="/agent/referral">
                <div className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow cursor-pointer">
                  <Share2 className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Xiriiriyaha</p>
                    <p className="text-xs text-muted-foreground">Referral Link</p>
                  </div>
                </div>
              </Link>
              <a href="https://wa.me/252634900000" target="_blank" rel="noreferrer">
                <div className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow cursor-pointer">
                  <MessageSquare className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Taageero WhatsApp</p>
                    <p className="text-xs text-muted-foreground">Agent Support</p>
                  </div>
                </div>
              </a>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
