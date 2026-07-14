import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, TrendingUp, DollarSign, Clock, CheckCircle } from "lucide-react";

interface CommissionRecord {
  id: number;
  orderId: number;
  status: string;
  amount: string;
  model: string;
  calculationNote: string | null;
  earnedAt: string | null;
  createdAt: string;
  orderProductName: string | null;
  orderStatus: string | null;
}

interface Totals { estimated: string; earned: string; availableForPayout: string; paid: string; }

const STATUS_COLOR: Record<string, string> = {
  estimated: "bg-gray-100 text-gray-700",
  pending_verification: "bg-yellow-100 text-yellow-700",
  earned: "bg-green-100 text-green-700",
  approved_for_payout: "bg-blue-100 text-blue-700",
  paid: "bg-green-200 text-green-900",
  reversed: "bg-red-100 text-red-700",
  disputed: "bg-orange-100 text-orange-700",
};

export default function AgentEarnings() {
  const { data, isLoading } = useQuery<{ records: CommissionRecord[]; totals: Totals | null }>({
    queryKey: ["agent-earnings"],
    queryFn: async () => {
      const r = await fetch("/api/agent/earnings");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const { records = [], totals } = data ?? {};

  const statCards = [
    { icon: Clock, label: "Gunno La Qiyaasay", en: "Estimated", value: totals?.estimated ?? "0", color: "text-amber-600" },
    { icon: TrendingUp, label: "Gunno La Helay", en: "Earned", value: totals?.earned ?? "0", color: "text-green-600" },
    { icon: DollarSign, label: "La Bixin Karo", en: "Available for Payout", value: totals?.availableForPayout ?? "0", color: "text-blue-600" },
    { icon: CheckCircle, label: "Guud ahaan La Bixiyay", en: "Total Paid", value: totals?.paid ?? "0", color: "text-purple-600" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Bil so="Dakhliga" en="Earnings" size="2xl" />
        {totals && parseFloat(totals.availableForPayout) > 0 && (
          <Link href="/agent/payouts"><Button size="sm"><Bil so="Codso lacag-bixin" en="Request Payout" size="sm" className="flex-row gap-1" /></Button></Link>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map(({ icon: Icon, label, en: enLabel, value, color }) => (
          <Card key={label}>
            <CardContent className="p-4">
              <Icon className={`h-4 w-4 ${color} mb-2`} />
              <p className="text-xl font-bold">${parseFloat(value).toFixed(2)}</p>
              <p className="text-xs font-medium">{label}</p>
              <p className="text-[10px] text-muted-foreground">{enLabel}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm"><Bil so="Diiwaanka gunno" en="Commission Records" size="sm" /></CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : records.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">Wali gunno ma jiro. No commission records yet.</p>
          ) : (
            <div className="space-y-2">
              {records.map(rec => (
                <div key={rec.id} className="flex items-start justify-between gap-4 p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link href={`/orders/${rec.orderId}`}><span className="font-mono text-sm font-medium hover:text-primary cursor-pointer">Order #{String(rec.orderId).padStart(5, "0")}</span></Link>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${STATUS_COLOR[rec.status] ?? "bg-gray-100"}`}>{rec.status.replace(/_/g, " ")}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{rec.orderProductName ?? "—"}</p>
                    {rec.calculationNote && <p className="text-[10px] text-muted-foreground font-mono mt-0.5 truncate">{rec.calculationNote}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm">${parseFloat(rec.amount).toFixed(4)}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(rec.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
