import { useAuth } from "@/hooks/useAuth";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import {
  PackageSearch, Clock, CreditCard, CheckCircle2,
  ArrowRight, TrendingUp, Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { format } from "date-fns";
import { Bil } from "@/components/bil";

export default function AdminDashboard() {
  const { user } = useAuth();

  const { data: summary, isLoading } = useGetDashboardSummary({
    query: {
      enabled: user?.role === "admin",
      queryKey: getGetDashboardSummaryQueryKey()
    }
  });

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized access</div>;
  }

  if (isLoading || !summary) {
    return (
      <div className="p-8 flex items-center gap-2 text-muted-foreground">
        <Activity className="h-4 w-4 animate-pulse" />
        Waa la shidayaa… Loading dashboard…
      </div>
    );
  }

  const statCards = [
    {
      titleSo: "Dib-u-eegis sugaya",
      titleEn: "Pending Review",
      value: summary.pendingReview,
      icon: Clock,
      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400"
    },
    {
      titleSo: "Lacag-bixin sugaysa",
      titleEn: "Awaiting Payment",
      value: summary.quoted,
      icon: CreditCard,
      color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400"
    },
    {
      titleSo: "Lacag-bixinta waa la gudbiyey",
      titleEn: "Payment Submitted",
      value: summary.paymentPending,
      icon: Activity,
      color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400"
    },
    {
      titleSo: "Dhammaystay",
      titleEn: "Completed",
      value: summary.completed,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400"
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Guddi — Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-sm">Dulmar guud ee howlaha dalabaadka.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.titleEn} className="border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                <Bil so={stat.titleSo} en={stat.titleEn} size="sm" />
              </CardTitle>
              <div className={`p-2 rounded-lg shrink-0 ${stat.color}`}>
                <stat.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Platform breakdown */}
      {summary.platforms && summary.platforms.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <Bil so="Platform-ka alaabta" en="Orders by Platform" size="lg" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {summary.platforms.map((p: { platform: string; count: number }) => (
                <div key={p.platform} className="text-center p-3 bg-muted/30 rounded-lg border">
                  <div className="text-2xl font-bold">{p.count}</div>
                  <div className="text-xs text-muted-foreground mt-1">{p.platform}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent orders */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <PackageSearch className="h-5 w-5 text-primary" />
            <Bil so="Dalabaadyada ugu dambeeyay" en="Recent Orders" size="lg" />
          </CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/orders">
              <Bil so="Dhamaan" en="View all" size="xs" className="items-end" />
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(summary.recentOrders ?? []).map((order: any) => (
              <Link key={order.id} href={`/admin/orders/${order.id}`}>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/60 border transition-colors cursor-pointer gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs text-muted-foreground">
                        #{order.id.toString().padStart(5, "0")}
                      </span>
                      <PlatformBadge platform={order.platform} />
                    </div>
                    <p className="text-sm font-medium mt-0.5 truncate">
                      {order.productName || "—"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {order.customerEmail} · {format(new Date(order.createdAt), "MMM d, HH:mm")}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
