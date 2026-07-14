import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Users, ShoppingBag, TrendingUp, DollarSign, AlertCircle, FileText } from "lucide-react";

interface DashboardData {
  profile: { agentId: string; status: string; city: string | null; approvedAt: string | null };
  stats: {
    totalCustomers: number;
    totalOrders: number;
    estimatedCommission: string;
    earnedCommission: string;
    availableForPayout: string;
    totalPaid: string;
  };
  recentOrders: Array<{ id: number; platform: string; status: string; productName: string | null; quantity: number; createdAt: string; customerEmail: string | null }>;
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
      const r = await fetch("/api/agent/dashboard");
      if (!r.ok) throw new Error("Failed to load dashboard");
      return r.json();
    },
  });

  if (isLoading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (error || !data) return <div className="p-6 text-destructive">Failed to load agent dashboard.</div>;

  const { profile, stats, recentOrders, agreementStatus, commissionPlanSummary } = data;

  const statCards = [
    { icon: Users, label: "Macaamiisha", enLabel: "Customers", value: stats.totalCustomers, color: "text-blue-600" },
    { icon: ShoppingBag, label: "Dalabaadka", enLabel: "Total Orders", value: stats.totalOrders, color: "text-purple-600" },
    { icon: TrendingUp, label: "Gunno La Qiyaasay", enLabel: "Estimated", value: `$${parseFloat(stats.estimatedCommission).toFixed(2)}`, color: "text-amber-600" },
    { icon: DollarSign, label: "Lacag La Bixin Karo", enLabel: "Available", value: `$${parseFloat(stats.availableForPayout).toFixed(2)}`, color: "text-green-600" },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Bil so="Guddiga Wakiilka" en="Agent Dashboard" size="2xl" />
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-muted-foreground font-mono">{profile.agentId}</span>
            <Badge variant={profile.status === "active" ? "default" : "destructive"} className="text-xs">
              {profile.status === "active" ? "Firfircoon — Active" : profile.status}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/agent/orders/new"><Button size="sm"><Bil so="Dalab cusub" en="New Assisted Order" size="sm" className="flex-row gap-1" /></Button></Link>
          {parseFloat(stats.availableForPayout) > 0 && (
            <Link href="/agent/payouts"><Button size="sm" variant="outline"><Bil so="Codso lacag-bixin" en="Request Payout" size="sm" className="flex-row gap-1" /></Button></Link>
          )}
        </div>
      </div>

      {/* Agreement alert */}
      {agreementStatus === "pending" && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-2">
            <span>Heshiiskaaga waa la sugayaa ansixintaada — Your agreement awaits your acceptance.</span>
            <Link href="/agent/agreement"><Button size="sm" variant="outline"><FileText className="h-3 w-3 mr-1" /><Bil so="Eeg heshiiska" en="View Agreement" size="sm" className="flex-row gap-1" /></Button></Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statCards.map(({ icon: Icon, label, enLabel, value, color }) => (
          <Card key={label}>
            <CardContent className="p-4 flex flex-col gap-1">
              <Icon className={`h-5 w-5 ${color}`} />
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs font-medium">{label}</p>
              <p className="text-[10px] text-muted-foreground">{enLabel}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Commission plan + recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Commission plan summary */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2"><CardTitle className="text-sm"><Bil so="Qorshaha gunno" en="Commission Plan" size="sm" /></CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {commissionPlanSummary ? (
              <>
                <p className="font-mono text-sm bg-muted rounded px-2 py-1">{commissionPlanSummary.model.replace(/_/g, " ")}</p>
                <p className="text-xs text-muted-foreground">Jadwalka lacag-bixinta: <span className="font-medium capitalize">{commissionPlanSummary.payoutSchedule}</span></p>
                <Link href="/agent/earnings"><Button size="sm" variant="outline" className="w-full"><Bil so="Dakhliga" en="View Earnings" size="sm" className="flex-row gap-1" /></Button></Link>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">Qorshe gunno weli lama dejiyin. No commission plan set yet.</p>
            )}
            <div className="pt-2 border-t space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Guud ahaan La Helay</span>
                <span className="font-medium">${parseFloat(stats.earnedCommission).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Guud ahaan La Bixiyay</span>
                <span className="font-medium">${parseFloat(stats.totalPaid).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent orders */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm"><Bil so="Dalabaadkii ugu dambeeyey" en="Recent Orders" size="sm" /></CardTitle>
            <Link href="/agent/orders"><Button size="sm" variant="ghost" className="text-xs">Dhamaan — All</Button></Link>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">Wali dalab ma jiro. No orders yet.</p>
            ) : (
              <div className="space-y-2">
                {recentOrders.map(order => (
                  <Link key={order.id} href={`/orders/${order.id}`}>
                    <div className="flex items-center justify-between hover:bg-muted/50 rounded-md px-2 py-1.5 transition-colors cursor-pointer">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">#{String(order.id).padStart(5, "0")} {order.productName || order.platform}</p>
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
      </div>
    </div>
  );
}
