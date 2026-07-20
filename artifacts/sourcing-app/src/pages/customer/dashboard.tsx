import { useAuth } from "@/hooks/useAuth";
import { useListMyOrders } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  Plus, PackageSearch, ArrowRight, Loader2, Store, UserCheck,
  MessageSquare, User, Clock, CheckCircle2, TrendingUp, Bell,
  ImageIcon, Camera, Bookmark,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { Bil } from "@/components/bil";
import { format } from "date-fns";
import { authedFetch } from "@/lib/authed-fetch";
import { ProtectedImage } from "@/components/ProtectedImage";

interface AgentLink {
  agentId: string;
  agentName: string | null;
  city: string | null;
  badge: string;
  whatsappNumber: string | null;
}

interface LinkedImageOrder {
  id: number;
  ref: string | null;
  customerName: string | null;
  status: string;
  finalPrice: string | null;
  createdAt: string;
  files: { id: number; objectPath: string; uploadedBy: string }[];
  messages: { id: number; senderRole: string; content: string; createdAt: string }[];
}

const IR_STATUS_LABELS: Record<string, string> = {
  pending_review:    "Under Review",
  info_requested:    "Waiting for You",
  quoted:            "Quotation Ready",
  accepted:          "Accepted",
  payment_submitted: "Payment Submitted",
  payment_verified:  "Payment Confirmed",
  ordered:           "Ordered",
  shipped:           "Shipped",
  delivered:         "Delivered",
  cancelled:         "Closed",
  rejected:          "Not Available",
};

const ORDER_STATUS_STEP: Record<string, number> = {
  pending_review: 1, info_requested: 1, quoted: 2,
  accepted: 3, payment_submitted: 3, partial_payment: 3,
  payment_verified: 4, ordered: 4, shipped: 5, delivered: 6,
};

function MiniProgress({ status }: { status: string }) {
  const step = ORDER_STATUS_STEP[status] ?? 0;
  const pct = Math.round((step / 6) * 100);
  const isTerminal = status === "cancelled" || status === "rejected";
  return (
    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mt-2">
      <div
        className={`h-full rounded-full transition-all ${isTerminal ? "bg-red-400" : "bg-primary"}`}
        style={{ width: `${isTerminal ? 0 : pct}%` }}
      />
    </div>
  );
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { data: orders, isLoading } = useListMyOrders();

  const { data: agentLink } = useQuery<AgentLink | null>({
    queryKey: ["my-agent-link"],
    queryFn: async () => {
      try {
        const r = await authedFetch("/api/orders/my-agent");
        if (!r.ok) return null;
        return r.json();
      } catch {
        return null;
      }
    },
  });

  // Fetch image orders linked to this account (guest submissions now unified in orders)
  const { data: imageRequests = [] } = useQuery<LinkedImageOrder[]>({
    queryKey: ["my-image-orders"],
    queryFn: async () => {
      try {
        const r = await authedFetch("/api/orders/my");
        if (!r.ok) return [];
        return r.json();
      } catch {
        return [];
      }
    },
    staleTime: 30_000,
  });

  const activeOrders = orders?.filter(o =>
    !["delivered", "cancelled", "rejected"].includes(o.status)
  ) ?? [];
  const recentOrders = orders?.slice(0, 5) ?? [];

  const firstName = user?.firstName || user?.email?.split("@")[0] || "there";

  const stats = [
    {
      icon: Clock,
      label: "Active Orders",
      labelSo: "Dalabaadka Firfircoon",
      value: activeOrders.length,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      icon: CheckCircle2,
      label: "Delivered",
      labelSo: "La Geeyey",
      value: orders?.filter(o => o.status === "delivered").length ?? 0,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      icon: TrendingUp,
      label: "Total Orders",
      labelSo: "Dalabaad Guud",
      value: orders?.length ?? 0,
      color: "text-purple-600",
      bg: "bg-purple-50 dark:bg-purple-950/30",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-24 md:pb-8 space-y-6">

      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <p className="text-sm text-muted-foreground font-medium">Ku soo dhowow — Welcome back</p>
          <h1 className="text-2xl font-bold tracking-tight capitalize">{firstName} 👋</h1>
        </div>
        <Button asChild size="sm" className="gap-2">
          <Link href="/gallery">
            <Store className="h-4 w-4" />
            <span>Shop Now</span>
          </Link>
        </Button>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {stats.map(({ icon: Icon, label, labelSo, value, color, bg }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.3 }}
          >
            <Card className="border-border/60">
              <CardContent className="p-3 flex flex-col gap-1.5">
                <div className={`h-7 w-7 rounded-lg ${bg} flex items-center justify-center`}>
                  <Icon className={`h-3.5 w-3.5 ${color}`} />
                </div>
                <p className="text-xl font-bold">{value}</p>
                <p className="text-[11px] text-muted-foreground leading-tight">{labelSo}</p>
                <p className="text-[10px] text-muted-foreground/70 leading-tight">{label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Store, label: "Shop", labelSo: "Dukaan", href: "/gallery", primary: true },
          { icon: PackageSearch, label: "My Orders", labelSo: "Dalabaadkayga", href: "/my-orders" },
          { icon: Bookmark, label: "Saved", labelSo: "Kaydsan", href: "/saved" },
          { icon: UserCheck, label: "Find Agents", labelSo: "Wakiillada", href: "/agents" },
        ].map(({ icon: Icon, label, labelSo, href, primary }) => (
          <Link key={href} href={href}>
            <Card className={`border cursor-pointer hover:shadow-md transition-shadow ${primary ? "border-primary/30 bg-primary/5" : "border-border/60"}`}>
              <CardContent className="p-3 flex flex-col items-center text-center gap-1.5">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${primary ? "bg-primary/10" : "bg-muted"}`}>
                  <Icon className={`h-4 w-4 ${primary ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <p className="text-xs font-medium leading-tight">{labelSo}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">{label}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Active Orders */}
      {activeOrders.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.3 }}
        >
          <Card className="border-border/60">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-500" />
                <Bil so="Dalabaadka Firfircoon" en="Active Orders" size="sm" />
              </CardTitle>
              <Link href="/my-orders">
                <Button size="sm" variant="ghost" className="text-xs gap-1">
                  All <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {activeOrders.slice(0, 3).map(order => (
                <Link key={order.id} href={`/orders/${order.id}`}>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/60 border border-border/40 transition-colors cursor-pointer gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          #{order.id.toString().padStart(5, "0")}
                        </span>
                        <PlatformBadge platform={order.platform} />
                      </div>
                      <p className="text-sm font-medium truncate">
                        {order.productName || "Product"}
                      </p>
                      <MiniProgress status={order.status} />
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* ── Dalbo Inbox: linked image requests ──────────────────────────────── */}
      {imageRequests.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.3 }}
        >
          <Card className="border-border/60">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Camera className="h-4 w-4 text-violet-500" />
                <span>Dalbo Inbox — Image Requests</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {imageRequests.map(ir => {
                const thumb = ir.files.find(f => f.uploadedBy === "customer");
                const lastMsg = ir.messages[ir.messages.length - 1];
                const statusLabel = IR_STATUS_LABELS[ir.status] ?? ir.status;
                const hasUpdate = ir.messages.some(m => m.senderRole === "admin" || m.senderRole === "isp");
                return (
                  <Link key={ir.id} href={`/track/${ir.ref}`}>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/60 border border-border/40 transition-colors cursor-pointer">
                      {/* Thumbnail — uses ProtectedImage to send Bearer token */}
                      <div className="h-10 w-10 shrink-0 rounded-lg overflow-hidden border bg-muted">
                        {thumb ? (
                          <ProtectedImage
                            objectPath={thumb.objectPath}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="h-4 w-4 text-muted-foreground/40" />
                          </div>
                        )}
                      </div>
                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-mono text-[10px] font-bold text-primary">{ir.ref}</span>
                          {hasUpdate && (
                            <Badge variant="secondary" className="text-[9px] px-1 py-0 bg-violet-100 text-violet-700">
                              Update
                            </Badge>
                          )}
                        </div>
                        {lastMsg ? (
                          <p className="text-xs text-muted-foreground truncate">
                            {lastMsg.senderRole === "admin" || lastMsg.senderRole === "isp"
                              ? "Dalbo Team: "
                              : "You: "}
                            {lastMsg.content}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">{statusLabel}</p>
                        )}
                        {ir.finalPrice && (
                          <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                            Quotation: {ir.finalPrice}
                          </p>
                        )}
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Assigned Agent Card */}
      {agentLink && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.3 }}
        >
          <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center shrink-0">
                  <UserCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-300" />
                </div>
                <div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                    Wakiilkaaga — Your Agent
                  </p>
                  <p className="font-semibold text-sm">{agentLink.agentName || agentLink.agentId}</p>
                  {agentLink.city && (
                    <p className="text-xs text-muted-foreground">{agentLink.city}</p>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <Link href={`/agents/${agentLink.agentId}`}>
                  <Button size="sm" variant="outline" className="text-xs gap-1 border-emerald-300">
                    View Profile
                  </Button>
                </Link>
                {agentLink.whatsappNumber && (
                  <a
                    href={`https://wa.me/${agentLink.whatsappNumber.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button size="sm" variant="ghost" className="text-xs gap-1 text-emerald-700 w-full">
                      <MessageSquare className="h-3 w-3" /> WhatsApp
                    </Button>
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Empty state */}
      {(orders?.length === 0) && imageRequests.length === 0 && (
        <Card className="border-2 border-dashed border-primary/30 bg-primary/5">
          <CardContent className="p-8 text-center">
            <div className="mx-auto w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <PackageSearch className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-lg font-bold mb-1">Wali dalab ma samayn — No orders yet</h3>
            <p className="text-sm text-muted-foreground mb-5">
              Ku soo bilow dalbashada alaabta aad rabto.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg">
                <Link href="/gallery">
                  <Store className="mr-2 h-5 w-5" />
                  Browse Products
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/gallery">
                  <Plus className="mr-2 h-5 w-5" />
                  Alaab Raadi — Browse
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent order history */}
      {orders && orders.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.3 }}
        >
          <Card className="border-border/60">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">
                <Bil so="Taariikhda Dalabaadka" en="Order History" size="sm" />
              </CardTitle>
              <Link href="/my-orders">
                <Button size="sm" variant="ghost" className="text-xs gap-1">
                  All <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {recentOrders.map(order => (
                <Link key={order.id} href={`/orders/${order.id}`}>
                  <div className="flex items-center justify-between hover:bg-muted/50 rounded-lg px-2 py-2 transition-colors cursor-pointer">
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      <PlatformBadge platform={order.platform} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {order.productName || "Product"}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {format(new Date(order.createdAt), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Profile & Settings */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.3 }}
      >
        <Card className="border-border/60">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                <User className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="font-semibold text-sm">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <Link href="/my-orders">
              <Button size="sm" variant="outline" className="text-xs">
                My Orders
              </Button>
            </Link>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
