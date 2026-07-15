import { authedFetch } from "@/lib/authed-fetch";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Bil } from "@/components/bil";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Package, ArrowRight, Sparkles } from "lucide-react";

interface AgentOrder {
  id: number;
  platform: string;
  status: string;
  productName: string | null;
  quantity: number;
  isAssisted: boolean;
  createdAt: string;
  customerEmail: string | null;
  commissionStatus: string | null;
  commissionAmount: string | null;
}

const ORDER_STATUS_COLOR: Record<string, string> = {
  pending_review: "bg-yellow-100 text-yellow-800 border-yellow-200",
  quoted: "bg-blue-100 text-blue-800 border-blue-200",
  payment_pending: "bg-orange-100 text-orange-800 border-orange-200",
  payment_confirmed: "bg-green-100 text-green-800 border-green-200",
  in_transit: "bg-purple-100 text-purple-800 border-purple-200",
  completed: "bg-green-200 text-green-900 border-green-300",
  rejected: "bg-red-100 text-red-800 border-red-200",
};

const COMMISSION_COLOR: Record<string, string> = {
  estimated: "bg-gray-100 text-gray-700",
  earned: "bg-green-100 text-green-700",
  approved_for_payout: "bg-blue-100 text-blue-700",
  paid: "bg-green-200 text-green-900",
  reversed: "bg-red-100 text-red-700",
};

export default function AgentOrders() {
  const { data, isLoading } = useQuery<{ orders: AgentOrder[] }>({
    queryKey: ["agent-orders"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/orders");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const orders = data?.orders ?? [];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Bil so="Dalabaadkayda" en="My Orders" size="2xl" />
        <Link href="/agent/orders/new"><Button size="sm"><Bil so="Dalab cusub" en="New Assisted Order" size="sm" className="flex-row gap-1" /><ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : orders.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Wali dalab ma jiro</p>
          <p className="text-sm">No orders linked to your customers yet.</p>
          <Link href="/agent/orders/new"><Button className="mt-4" size="sm"><Bil so="Samee dalab" en="Create Assisted Order" size="sm" className="flex-row gap-1" /></Button></Link>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {orders.map(order => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-medium">#{String(order.id).padStart(5, "0")}</span>
                      {order.isAssisted && <span className="flex items-center gap-1 text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full"><Sparkles className="h-3 w-3" />Caawimo</span>}
                      <Badge variant="outline" className={`text-[10px] ${ORDER_STATUS_COLOR[order.status] ?? ""}`}>
                        {order.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm mt-0.5 truncate">{order.productName || order.platform} · Qty {order.quantity}</p>
                    <p className="text-xs text-muted-foreground truncate">{order.customerEmail} · {new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  {order.commissionStatus && (
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">${order.commissionAmount ? parseFloat(order.commissionAmount).toFixed(2) : "—"}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${COMMISSION_COLOR[order.commissionStatus] ?? "bg-gray-100"}`}>{order.commissionStatus.replace(/_/g, " ")}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
