import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { authedFetch } from "@/lib/authed-fetch";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2, TrendingUp, DollarSign, Clock, CheckCircle,
  ShoppingBag, ArrowRight, BarChart3, CalendarDays, Infinity
} from "lucide-react";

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

interface Totals {
  estimated: string;
  earned: string;
  availableForPayout: string;
  paid: string;
}

const STATUS_STYLES: Record<string, { cls: string; label: string }> = {
  estimated:          { cls: "bg-slate-100 text-slate-600 border-slate-200", label: "Estimated" },
  pending_verification: { cls: "bg-yellow-100 text-yellow-700 border-yellow-200", label: "Verifying" },
  earned:             { cls: "bg-emerald-100 text-emerald-700 border-emerald-200", label: "Earned" },
  approved_for_payout:{ cls: "bg-blue-100 text-blue-700 border-blue-200", label: "Approved" },
  paid:               { cls: "bg-green-200 text-green-900 border-green-300", label: "Paid" },
  reversed:           { cls: "bg-red-100 text-red-700 border-red-200", label: "Reversed" },
  disputed:           { cls: "bg-orange-100 text-orange-700 border-orange-200", label: "Disputed" },
};

function fmt(val: string | number | undefined) {
  return `$${parseFloat(String(val ?? 0)).toFixed(2)}`;
}

function getMonthlyEarnings(records: CommissionRecord[]): string {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const total = records
    .filter(r => {
      const d = new Date(r.createdAt);
      return d.getMonth() === month && d.getFullYear() === year && r.status !== 'reversed';
    })
    .reduce((s, r) => s + parseFloat(r.amount), 0);
  return total.toFixed(2);
}

function getLifetimeEarnings(records: CommissionRecord[]): string {
  const total = records
    .filter(r => r.status !== 'reversed')
    .reduce((s, r) => s + parseFloat(r.amount), 0);
  return total.toFixed(2);
}

export default function AgentEarnings() {
  const { data, isLoading } = useQuery<{ records: CommissionRecord[]; totals: Totals | null }>({
    queryKey: ["agent-earnings"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/earnings");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const { records = [], totals } = data ?? {};

  const monthlyEarnings = getMonthlyEarnings(records);
  const lifetimeEarnings = getLifetimeEarnings(records);
  const totalOrders = new Set(records.map(r => r.orderId)).size;

  const statCards = [
    {
      icon: ShoppingBag,
      labelSo: "Dalabaadka",
      labelEn: "Orders",
      value: totalOrders,
      isMoney: false,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
    {
      icon: Clock,
      labelSo: "La Qiyaasay",
      labelEn: "Pending Commission",
      value: totals?.estimated ?? "0",
      isMoney: true,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      icon: CheckCircle,
      labelSo: "La Bixiyay",
      labelEn: "Paid Commission",
      value: totals?.paid ?? "0",
      isMoney: true,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      icon: CalendarDays,
      labelSo: "Bishaan",
      labelEn: "Monthly Earnings",
      value: monthlyEarnings,
      isMoney: true,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      icon: Infinity,
      labelSo: "Guud ahaan",
      labelEn: "Lifetime Earnings",
      value: lifetimeEarnings,
      isMoney: true,
      color: "text-primary",
      bg: "bg-primary/5",
    },
    {
      icon: TrendingUp,
      labelSo: "La Bixin Karo",
      labelEn: "Available for Payout",
      value: totals?.availableForPayout ?? "0",
      isMoney: true,
      color: "text-green-600",
      bg: "bg-green-50",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <Bil so="Dakhliga" en="Earnings Dashboard" size="2xl" />
          <p className="text-sm text-muted-foreground mt-0.5">
            Aragtida buuxda ee dakhligaaga — Full earnings overview
          </p>
        </div>
        {totals && parseFloat(totals.availableForPayout) > 0 && (
          <Link href="/agent/payouts">
            <Button size="sm" className="gap-2">
              <DollarSign className="h-4 w-4" />
              <Bil so="Codso lacag-bixin" en="Request Payout" size="sm" className="flex-row gap-1" />
            </Button>
          </Link>
        )}
      </motion.div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {statCards.map(({ icon: Icon, labelSo, labelEn, value, isMoney, color, bg }, i) => (
          <motion.div
            key={labelEn}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.3 }}
          >
            <Card className="hover:shadow-md transition-shadow border-border/60 overflow-hidden">
              <CardContent className="p-4">
                <div className={`h-9 w-9 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                  <Icon className={`h-4.5 w-4.5 ${color}`} />
                </div>
                <p className="text-2xl font-bold tracking-tight">
                  {isMoney ? fmt(value as string) : value}
                </p>
                <p className="text-xs font-semibold mt-0.5">{labelSo}</p>
                <p className="text-[10px] text-muted-foreground">{labelEn}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Earned + payout bar */}
      {totals && (parseFloat(totals.earned) > 0 || parseFloat(totals.availableForPayout) > 0) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-border/60 bg-gradient-to-r from-emerald-50 to-green-50">
            <CardContent className="p-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-emerald-800">
                    Gunno la helay — Earned Commission
                  </p>
                  <p className="text-3xl font-bold text-emerald-700 mt-1">
                    {fmt(totals.earned)}
                  </p>
                  {parseFloat(totals.availableForPayout) > 0 && (
                    <p className="text-sm text-emerald-600 mt-1">
                      {fmt(totals.availableForPayout)} la bixin karo hadda — available for payout now
                    </p>
                  )}
                </div>
                {parseFloat(totals.availableForPayout) > 0 && (
                  <Link href="/agent/payouts">
                    <Button className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2">
                      Codso lacag-bixin <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Commission records */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.3 }}
      >
        <Card className="border-border/60">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
              <Bil so="Diiwaanka gunno" en="Commission Records" size="sm" />
            </CardTitle>
            {records.length > 0 && (
              <span className="text-xs text-muted-foreground">{records.length} record{records.length !== 1 ? "s" : ""}</span>
            )}
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : records.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <BarChart3 className="h-10 w-10 mx-auto text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">Wali gunno ma jiro. No commission records yet.</p>
                <p className="text-xs text-muted-foreground">Commission is recorded when your customers place orders.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {records.map((rec, i) => {
                  const style = STATUS_STYLES[rec.status] ?? { cls: "bg-gray-100 text-gray-700", label: rec.status };
                  return (
                    <motion.div
                      key={rec.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03, duration: 0.25 }}
                      className="flex items-start justify-between gap-4 p-3 rounded-xl border border-border/60 hover:bg-muted/30 hover:shadow-sm transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link href={`/orders/${rec.orderId}`}>
                            <span className="font-mono text-sm font-semibold hover:text-primary cursor-pointer transition-colors">
                              Order #{String(rec.orderId).padStart(5, "0")}
                            </span>
                          </Link>
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-2 py-0.5 border ${style.cls}`}
                          >
                            {style.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {rec.orderProductName ?? "—"}
                        </p>
                        {rec.calculationNote && (
                          <p className="text-[10px] text-muted-foreground font-mono mt-0.5 truncate">
                            {rec.calculationNote}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-sm text-emerald-700">
                          {fmt(rec.amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(rec.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
