import { useListMyOrders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { Plus, PackageSearch, ArrowRight, Loader2, Store } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Bil } from "@/components/bil";
import { t } from "@/lib/i18n";

const ORDER_STEPS = [
  { key: "pending_review", label: "Request" },
  { key: "quoted", label: "Quote" },
  { key: "accepted", label: "Approved" },
  { key: "payment_submitted", label: "Payment" },
  { key: "ordered", label: "Purchased" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

function getStepIndex(status: string): number {
  const map: Record<string, number> = {
    pending_review: 0,
    info_requested: 0,
    quoted: 1,
    accepted: 2,
    payment_submitted: 3,
    partial_payment: 3,
    payment_verified: 4,
    ordered: 4,
    shipped: 5,
    delivered: 6,
    rejected: 0,
    cancelled: 0,
    cancellation_requested: 0,
  };
  return map[status] ?? 0;
}

function OrderProgressBar({ status }: { status: string }) {
  const currentStep = getStepIndex(status);
  const isCancelled = status === "cancelled" || status === "rejected";
  const totalSteps = ORDER_STEPS.length - 1;
  const progressPct = isCancelled ? 0 : Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="mt-3">
      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
        <span>{ORDER_STEPS[0].label}</span>
        <span>{ORDER_STEPS[Math.min(currentStep, totalSteps)].label}</span>
        <span>{ORDER_STEPS[totalSteps].label}</span>
      </div>
      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${isCancelled ? "bg-red-400" : "bg-primary"}`}
          style={{ width: `${progressPct}%` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        {ORDER_STEPS.map((step, i) => (
          <div
            key={step.key}
            className={`h-1.5 w-1.5 rounded-full ${
              isCancelled
                ? "bg-muted-foreground/30"
                : i <= currentStep
                ? "bg-primary"
                : "bg-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default function MyOrders() {
  const { data: orders, isLoading, error } = useListMyOrders();

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive mb-2">Dalabaadyada lama soo qaadi karin.</p>
        <p className="text-muted-foreground text-sm">Failed to load orders.</p>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="max-w-2xl mx-auto mt-12 text-center border rounded-xl bg-card p-12 shadow-sm">
        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
          <PackageSearch className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold mb-1">{t("order.list.empty").so}</h2>
        <p className="text-sm text-muted-foreground mb-1">{t("order.list.empty").en}</p>
        <p className="text-muted-foreground mb-8 text-sm leading-relaxed">
          Ku soo bilow dalbashada alaabta aad rabto. Soo geli sawirro platform-ka alaabta ka.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild size="lg">
            <Link href="/orders/new">
              <Plus className="mr-2 h-5 w-5" />
              <Bil k="nav.newOrder" size="sm" className="items-start" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/gallery">
              <Store className="mr-2 h-5 w-5" />
              <span>Browse Products — Alaabta Eeg</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dalabaadyadayda — My Orders</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">{t("nav.myOrders").en}</p>
        </div>
        <Button asChild>
          <Link href="/gallery">
            <Plus className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Alaab Raadi — </span>Browse Products
          </Link>
        </Button>
      </div>

      {/* Card-based order list */}
      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id} className="border rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-mono text-xs text-muted-foreground">
                      #{order.id.toString().padStart(5, "0")}
                    </span>
                    <PlatformBadge platform={order.platform} />
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(order.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                  <p className="font-semibold text-base truncate">
                    {order.productName || "Alaab la'aanta magaca"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <StatusBadge status={order.status} />
                </div>
              </div>

              {/* Progress bar */}
              <OrderProgressBar status={order.status} />

              {/* Footer row */}
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-muted-foreground">
                  Tirada: {order.quantity}
                </span>
                <Button asChild variant="ghost" size="sm" className="text-xs gap-1 h-7 px-2">
                  <Link href={`/orders/${order.id}`}>
                    Fiiri — View <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
