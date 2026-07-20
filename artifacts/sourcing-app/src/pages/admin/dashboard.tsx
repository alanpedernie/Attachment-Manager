import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import {
  PackageSearch, Clock, CreditCard, CheckCircle2,
  ArrowRight, TrendingUp, Activity, ShieldAlert,
  ShoppingCart, Users, UserCheck, Box, Banknote, Mail,
  Tag, Gift, Image, Settings, FileText, AlertTriangle, Timer,
  Send, Loader2, Handshake,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { format } from "date-fns";
import { Bil } from "@/components/bil";
import { authedFetch } from "@/lib/authed-fetch";
import { toast } from "sonner";

export default function AdminDashboard() {
  const { user } = useAuth();
  const [sendingDigest, setSendingDigest] = useState(false);
  const [digestSent, setDigestSent] = useState(false);

  const handleSendDigest = async () => {
    setSendingDigest(true);
    try {
      const res = await authedFetch("/api/admin/send-digest", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      if (data.staleCount === 0) {
        toast.success("No stale orders — digest not sent.");
      } else {
        toast.success(`Digest sent — ${data.staleCount} stale order${data.staleCount !== 1 ? "s" : ""}`);
        setDigestSent(true);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to send digest");
    } finally {
      setSendingDigest(false);
    }
  };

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

  const s = summary as any;

  const overviewCards = [
    {
      titleSo: "Macaamiisha",
      titleEn: "Customers",
      value: s.totalCustomers ?? "—",
      icon: Users,
      color: "text-sky-600 bg-sky-100 dark:bg-sky-900/30 dark:text-sky-400",
      href: "/admin/users",
    },
    {
      titleSo: "Wakiillada Firfircoon",
      titleEn: "Active Agents",
      value: s.activeAgents ?? s.totalAgents ?? "—",
      icon: UserCheck,
      color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400",
      href: "/admin/agents",
    },
    {
      titleSo: "Codsiyada Sugaysa",
      titleEn: "Pending Applications",
      value: s.pendingApplications ?? "—",
      icon: FileText,
      color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400",
      href: "/admin/agents",
    },
    {
      titleSo: "Dalabaadka Oo Dhan",
      titleEn: "Total Orders",
      value: s.totalOrders ?? "—",
      icon: ShoppingCart,
      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400",
      href: "/admin/orders",
    },
    {
      titleSo: "Dib-u-eegis sugaya",
      titleEn: "Pending Review",
      value: s.pendingReview ?? 0,
      icon: Clock,
      color: "text-violet-600 bg-violet-100 dark:bg-violet-900/30 dark:text-violet-400",
      href: "/admin/orders",
    },
    {
      titleSo: "Lacag-bixin sugaysa",
      titleEn: "Awaiting Payment",
      value: s.quoted ?? 0,
      icon: CreditCard,
      color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400",
      href: "/admin/orders",
    },
    {
      titleSo: "Lacag-bixinta Gudbiyey",
      titleEn: "Payments Submitted",
      value: s.pendingPayments ?? s.paymentPending ?? 0,
      icon: Banknote,
      color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400",
      href: "/admin/money-center",
    },
    {
      titleSo: "Email-ka Fashilmay",
      titleEn: "Email Failures",
      value: s.emailFailures ?? 0,
      icon: AlertTriangle,
      color: "text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400",
      href: "/admin/email-failures",
    },
    {
      titleSo: "Dalabaadka Joogsan",
      titleEn: "Stale Orders",
      value: s.staleOrders ?? 0,
      icon: Timer,
      color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400",
      href: "/admin/orders?stale=true",
      alert: (s.staleOrders ?? 0) > 0,
    },
  ];

  const quickActions = [
    { label: "Orders", labelSo: "Dalabaadka", icon: ShoppingCart, href: "/admin/orders" },
    { label: "Users", labelSo: "Macaamiisha", icon: Users, href: "/admin/users" },
    { label: "Agents", labelSo: "Wakiillada", icon: UserCheck, href: "/admin/agents" },
    { label: "Products", labelSo: "Alaabta", icon: Box, href: "/admin/products" },
    { label: "Money Center", labelSo: "Lacagta", icon: Banknote, href: "/admin/money-center" },
    { label: "Discounts", labelSo: "Dhimis", icon: Tag, href: "/admin/discounts" },
    { label: "Rewards", labelSo: "Abaal", icon: Gift, href: "/admin/rewards" },
    { label: "Banners", labelSo: "Xayeysiis", icon: Image, href: "/admin/banners" },
    { label: "Partners", labelSo: "Saaxiibada", icon: Handshake, href: "/admin/partners" },
    { label: "Settings", labelSo: "Dejimaha", icon: Settings, href: "/admin/settings/payment" },
    { label: "Email Failures", labelSo: "Email Fashil", icon: Mail, href: "/admin/email-failures" },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* ADMIN BANNER — unmistakable visual treatment */}
      <div className="bg-red-700 text-white px-4 py-3 rounded-xl flex items-center gap-3 shadow-lg">
        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <ShieldAlert className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-sm">ADMIN DASHBOARD — MAAMULKA</p>
          <p className="text-red-200 text-xs">Xogta sir ah — Admin only access. Not visible to customers or agents.</p>
        </div>
        <div className="hidden sm:flex items-center gap-1 bg-white/10 rounded-lg px-3 py-1.5">
          <span className="text-xs font-mono">
            {user.email}
          </span>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Guddi — Admin Dashboard</h1>
        <p className="text-muted-foreground mt-0.5 text-sm">Dulmar guud ee howlaha dalabaadka iyo nidaamka.</p>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Ficilada Degdega ah — Quick Actions</h2>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <Button key={action.href} asChild variant="outline" size="sm" className="flex items-center gap-1.5 h-8">
              <Link href={action.href}>
                <action.icon className="h-3.5 w-3.5" />
                <span className="font-medium text-xs">{action.label}</span>
              </Link>
            </Button>
          ))}
          <Button
            variant="outline"
            size="sm"
            className={`flex items-center gap-1.5 h-8 ${digestSent ? "border-emerald-500 text-emerald-700" : ""}`}
            onClick={handleSendDigest}
            disabled={sendingDigest}
            title="Email admin a list of stale orders"
          >
            {sendingDigest
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Send className="h-3.5 w-3.5" />}
            <span className="font-medium text-xs">{digestSent ? "Digest Sent!" : "Send Digest"}</span>
          </Button>
        </div>
      </div>

      {/* Overview Cards — 2 cols mobile, 4 cols md+ */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Dulmarka Guud — Overview</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {overviewCards.map((card) => (
            <Link key={card.titleEn} href={card.href}>
              <Card className={`shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full ${(card as any).alert ? "border-amber-400 dark:border-amber-600 ring-1 ring-amber-300 dark:ring-amber-700" : "border-border"}`}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-4">
                  <CardTitle className="text-xs font-medium text-muted-foreground leading-tight">
                    <span className="block">{card.titleSo}</span>
                    <span className="block text-[10px] text-muted-foreground/70">{card.titleEn}</span>
                  </CardTitle>
                  <div className={`p-2 rounded-lg shrink-0 ${card.color}`}>
                    <card.icon className="h-3.5 w-3.5" />
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="text-2xl font-bold">{card.value}</div>
                  {(card as any).alert && (
                    <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5 font-medium">Needs attention</p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Platform breakdown */}
      {summary.platforms && summary.platforms.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              <Bil so="Platform-ka alaabta" en="Orders by Platform" size="sm" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {summary.platforms.map((p: { platform: string; count: number }) => (
                <div key={p.platform} className="text-center p-3 bg-muted/30 rounded-lg border">
                  <div className="text-xl font-bold">{p.count}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{p.platform}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent orders */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <PackageSearch className="h-4 w-4 text-primary" />
            <Bil so="Dalabaadyada ugu dambeeyay" en="Recent Orders" size="sm" />
          </CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/orders">
              <Bil so="Dhamaan" en="View all" size="xs" className="items-end" />
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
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

      {/* Admin Nav Grid */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">Xarumaha Maaraynta — Admin Sections</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: "Product Management", labelSo: "Maareynta Alaabta", icon: Box, href: "/admin/products" },
            { label: "User Management", labelSo: "Maareynta Isticmaalayaasha", icon: Users, href: "/admin/users" },
            { label: "Agent Commission", labelSo: "Gunno Wakiillada", icon: UserCheck, href: "/admin/agents" },
            { label: "Discounts", labelSo: "Dhimista & Kuuban", icon: Tag, href: "/admin/discounts" },
            { label: "Rewards", labelSo: "Abaalmarinta", icon: Gift, href: "/admin/rewards" },
            { label: "Money Center", labelSo: "Xarunta Lacagta", icon: Banknote, href: "/admin/money-center" },
            { label: "Banners", labelSo: "Xayeysiisyada", icon: Image, href: "/admin/banners" },
            { label: "Payment Settings", labelSo: "Dejimaha Lacagta", icon: CreditCard, href: "/admin/settings/payment" },
            { label: "Email Failures", labelSo: "Emailka Fashilmay", icon: Mail, href: "/admin/email-failures" },
            { label: "Settlements", labelSo: "Xisaabiyeyaasha", icon: CheckCircle2, href: "/admin/money-center" },
          ].map(({ label, labelSo, icon: Icon, href }) => (
            <Link key={href + label} href={href}>
              <Card className="border-border/60 hover:shadow-md transition-shadow cursor-pointer h-full hover:border-red-200">
                <CardContent className="p-3 flex flex-col items-start gap-2">
                  <div className="h-7 w-7 rounded-lg bg-red-50 dark:bg-red-950/30 flex items-center justify-center">
                    <Icon className="h-3.5 w-3.5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium leading-tight">{labelSo}</p>
                    <p className="text-[10px] text-muted-foreground leading-tight">{label}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
