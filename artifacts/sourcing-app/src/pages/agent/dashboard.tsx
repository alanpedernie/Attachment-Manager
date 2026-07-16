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
  pending_review: "bg-yellow-100 text-yellow-800",
  quoted: "bg-blue-100 text-blue-800",
  payment_confirmed: "bg-green-100 text-green-800",
  completed: "bg-green-200 text-green-900",
  rejected: "bg-red-100 text-red-800",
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
    { icon: Users, label: "Macaamiisha", enLabel: "Customers", value: stats.totalCustomers, color: "text-blue-600", bg: "bg-blue-50" },
    { icon: ShoppingBag, label: "Dalabaadka", enLabel: "Total Orders", value: stats.totalOrders, color: "text-purple-600", bg: "bg-purple-50" },
    { icon: TrendingUp, label: "La Qiyaasay", enLabel: "Estimated", value: `$${parseFloat(stats.estimatedCommission).toFixed(2)}`, color: "text-amber-600", bg: "bg-amber-50" },
    { icon: DollarSign, label: "La Bixin Karo", enLabel: "Available", value: `$${parseFloat(stats.availableForPayout).toFixed(2)}`, color: "text-emerald-600", bg: "bg-emerald-50" },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Bil so="Guddiga Wakiilka" en="Agent Dashboard" size="2xl" />
            {/* Role badge — unmistakable AGENT identifier */}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
              👤 WAKIIL — AGENT
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-sm text-muted-foreground font-mono">{profile.agentId}</span>
            <Badge variant={profile.status === "active" ? "default" : "destructive"} className="text-xs">
              {profile.status === "active" ? "Firfircoon — Active" : profile.status}
            </Badge>
            <AgentBadge badge={profile.badge ?? "new_agent"} size="sm" />
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/agent/orders/new">
            <Button size="sm"><Bil so="Dalab cusub" en="New Assisted Order" size="sm" className="flex-row gap-1" /></Button>
          </Link>
          {parseFloat(stats.availableForPayout) > 0 && (
            <Link href="/agent/payouts">
              <Button size="sm" variant="outline">
                <Bil so="Codso lacag-bixin" en="Request Payout" size="sm" className="flex-row gap-1" />
              </Button>
            </Link>
          )}
        </div>
      </motion.div>

      {/* Agreement alert */}
      {agreementStatus === "pending" && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-2">
            <span>Heshiiskaaga waa la sugayaa ansixintaada — Your agreement awaits your acceptance.</span>
            <Link href="/agent/agreement">
              <Button size="sm" variant="outline">
                <FileText className="h-3 w-3 mr-1" />
                <Bil so="Eeg heshiiska" en="View Agreement" size="sm" className="flex-row gap-1" />
              </Button>
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats — 2×2 on mobile, 4 across on sm+ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
          <Card className="lg:col-span-1 border-border/60 h-full">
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
          {/* Commission plan */}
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
                <div className="pt-2 border-t grid grid-cols-2 gap-2">
                  <div className="bg-muted/40 rounded-lg p-2">
                    <p className="text-[10px] text-muted-foreground">Guud ahaan La Helay</p>
                    <p className="font-bold text-sm">${parseFloat(stats.earnedCommission).toFixed(2)}</p>
                  </div>
                  <div className="bg-muted/40 rounded-lg p-2">
                    <p className="text-[10px] text-muted-foreground">Guud ahaan La Bixiyay</p>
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
    </div>
  );
}
