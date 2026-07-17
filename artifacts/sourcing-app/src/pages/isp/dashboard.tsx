import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Loader2, PackageSearch, Globe, ShieldCheck, Search, ExternalLink,
  ClipboardList, ChevronRight, Lock,
} from "lucide-react";
import { format } from "date-fns";

type IspOrder = {
  id: number;
  customerId: string;
  platform: string;
  status: string;
  productName: string | null;
  quantity: number;
  color: string | null;
  size: string | null;
  model: string | null;
  supplierName: string | null;
  supplierLink: string | null;
  internalSourcingNotes: string | null;
  createdAt: string;
  updatedAt: string;
  imageCount: number;
  customerEmail: string | null;
  customerName: string | null;
};

async function fetchIspOrders(): Promise<IspOrder[]> {
  const res = await authedFetch("/api/isp/orders");
  if (!res.ok) throw new Error("Failed to load orders");
  return res.json();
}

export default function IspDashboard() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["isp-orders"],
    queryFn: fetchIspOrders,
  });

  const filtered = orders.filter((o) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      o.id.toString().includes(q) ||
      o.productName?.toLowerCase().includes(q) ||
      o.customerEmail?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.status.includes(q) ||
      o.platform.toLowerCase().includes(q)
    );
  });

  const activeCount = orders.filter(
    (o) => !["delivered", "cancelled", "rejected"].includes(o.status)
  ).length;
  const needsSourceCount = orders.filter(
    (o) => !o.supplierName && !["delivered", "cancelled", "rejected"].includes(o.status)
  ).length;

  return (
    <div className="max-w-6xl mx-auto pb-16 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center">
              <Globe className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            </div>
            <span className="text-xs font-semibold tracking-wider uppercase text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-900/40 px-2 py-0.5 rounded-full">
              ISP Portal
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {user?.firstName ? `Welcome, ${user.firstName}` : "Sourcing Dashboard"}
          </h1>
          <p className="text-muted-foreground mt-1">
            International Sourcing Partner — manage your assigned sourcing orders
          </p>
        </div>
      </div>

      {/* Confidentiality notice */}
      <div className="flex items-start gap-3 bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-700 rounded-xl p-4">
        <Lock className="h-5 w-5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-sm text-violet-900 dark:text-violet-200">
            Confidentiality requirement
          </p>
          <p className="text-xs text-violet-700 dark:text-violet-300 mt-0.5 leading-relaxed">
            All supplier information (names, links, WeChat IDs, emails, factory contacts)
            is strictly confidential. Customers must never see these details — they are
            only visible to you and the admin.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-primary">{orders.length}</div>
            <div className="text-sm text-muted-foreground mt-1">Assigned Orders</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-amber-600">{activeCount}</div>
            <div className="text-sm text-muted-foreground mt-1">Active / In Progress</div>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent className="pt-6">
            <div className="text-3xl font-bold text-rose-500">{needsSourceCount}</div>
            <div className="text-sm text-muted-foreground mt-1">Awaiting Supplier Info</div>
          </CardContent>
        </Card>
      </div>

      {/* Orders list */}
      <Card>
        <CardHeader className="pb-4 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                My Assigned Orders
              </CardTitle>
              <CardDescription>
                Only orders assigned to you by admin are shown here
              </CardDescription>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search orders…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 w-full sm:w-64"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-8">
              <PackageSearch className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="font-medium text-muted-foreground">
                {search ? "No orders match your search" : "No orders assigned to you yet"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {search ? "Try a different search term" : "The admin will assign orders as they come in"}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((order) => (
                <Link key={order.id} href={`/isp/orders/${order.id}`}>
                  <div className="flex items-start justify-between gap-4 p-4 hover:bg-muted/30 transition-colors cursor-pointer group">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-muted-foreground">
                          #{order.id.toString().padStart(5, "0")}
                        </span>
                        <PlatformBadge platform={order.platform} />
                        <StatusBadge status={order.status} />
                        {!order.supplierName && !["delivered", "cancelled", "rejected"].includes(order.status) && (
                          <Badge variant="outline" className="text-rose-600 border-rose-300 bg-rose-50 dark:bg-rose-950/20 text-xs">
                            Needs supplier
                          </Badge>
                        )}
                        {order.supplierName && (
                          <Badge variant="outline" className="text-emerald-600 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20 text-xs flex items-center gap-1">
                            <ShieldCheck className="h-3 w-3" />
                            Supplier set
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium truncate">
                        {order.productName || `${order.platform} — ${order.quantity} unit${order.quantity !== 1 ? "s" : ""}`}
                      </p>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                        <span>Qty: {order.quantity}</span>
                        {order.customerName && <span>Customer: {order.customerName}</span>}
                        {order.supplierName && (
                          <span className="flex items-center gap-1 text-violet-600 dark:text-violet-400">
                            <Lock className="h-3 w-3" />
                            {order.supplierName}
                          </span>
                        )}
                        <span>Updated {format(new Date(order.updatedAt), "MMM d, yyyy")}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0 mt-1 group-hover:text-primary transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Role explanation */}
      <div className="grid sm:grid-cols-3 gap-4 text-sm">
        {[
          { icon: <Globe className="h-5 w-5 text-violet-500" />, title: "Source Products", body: "Find suppliers on Alibaba, 1688, or other markets. Set supplier name and link on each order." },
          { icon: <ShieldCheck className="h-5 w-5 text-emerald-500" />, title: "Quality Check", body: "Verify product quality before shipment and record your findings in internal notes." },
          { icon: <PackageSearch className="h-5 w-5 text-blue-500" />, title: "Customer Chat", body: "Communicate with customers through the order chat — only share what they need to know." },
        ].map((item) => (
          <Card key={item.title}>
            <CardContent className="pt-5">
              <div className="mb-2">{item.icon}</div>
              <p className="font-semibold mb-1">{item.title}</p>
              <p className="text-muted-foreground text-xs leading-relaxed">{item.body}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
