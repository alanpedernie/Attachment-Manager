import { useAuth } from "@workspace/replit-auth-web";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { 
  PackageSearch, 
  Clock, 
  CreditCard, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  Activity
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { format } from "date-fns";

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
    return <div className="p-8">Loading dashboard...</div>;
  }

  const statCards = [
    {
      title: "Pending Review",
      value: summary.pendingReview,
      icon: Clock,
      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400"
    },
    {
      title: "Awaiting Payment",
      value: summary.quoted,
      icon: CreditCard,
      color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400"
    },
    {
      title: "Payment Submitted",
      value: summary.paymentPending,
      icon: Activity,
      color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400"
    },
    {
      title: "Completed",
      value: summary.completed,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400"
    }
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of all sourcing operations.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title} className="border-border shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${stat.color}`}>
                <stat.icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent Orders</h2>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/orders">View All</Link>
            </Button>
          </div>
          
          <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
            <div className="divide-y">
              {summary.recentOrders?.slice(0, 5).map(order => (
                <div key={order.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-secondary rounded-lg flex items-center justify-center">
                      <PackageSearch className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">#{order.id.toString().padStart(5, '0')}</span>
                        <PlatformBadge platform={order.platform} className="text-[10px] h-5 px-1.5" />
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">
                        {order.customerEmail} • {format(new Date(order.createdAt), "MMM d")}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={order.status} />
                    <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                      <Link href={`/admin/orders/${order.id}`}>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
              {(!summary.recentOrders || summary.recentOrders.length === 0) && (
                <div className="p-8 text-center text-muted-foreground">
                  No recent orders
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-bold">Platform Breakdown</h2>
          <Card className="shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="text-muted-foreground font-medium">Total Orders</span>
                <span className="text-2xl font-bold">{summary.totalOrders}</span>
              </div>
              
              <div className="space-y-4">
                {summary.platforms.map(p => {
                  const percentage = summary.totalOrders > 0 
                    ? Math.round((p.count / summary.totalOrders) * 100) 
                    : 0;
                    
                  return (
                    <div key={p.platform}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{p.platform}</span>
                        <span className="text-muted-foreground">{p.count} ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-primary h-full rounded-full" 
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
