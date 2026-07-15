import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { authedFetch } from "@/lib/authed-fetch";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2, DollarSign, AlertTriangle, TrendingUp, ShoppingBag,
  Truck, Package, Users, BarChart3, Lock, FileDown, RefreshCw,
  ArrowUpRight, ArrowDownRight, Info, Warehouse, CreditCard,
  Receipt, PieChart
} from "lucide-react";

interface MoneyCenterData {
  summary: {
    totalCustomerPaymentsRecorded: number;
    outstandingCustomerBalance: number;
    supplierFundsReserved: number;
    shippingFundsReserved: number;
    localDeliveryFundsReserved: number;
    agentCommissionPending: number;
    agentCommissionEarned: number;
    agentCommissionPaid: number;
    platformRevenueEarned: number;
    platformRevenueReceived: number;
    outstandingSupplierPayments: number;
    outstandingShippingPayments: number;
    availableOperationalBalance: number;
    grossPlatformRevenue: number;
    directCosts: number;
    grossProfit: number;
    operatingExpenses: number;
    estimatedNetProfit: number;
  };
  allocationBreakdown: {
    supplierReserve: number;
    shippingReserve: number;
    localDeliveryReserve: number;
    agentCommissionReserve: number;
    platformRevenueAlloc: number;
    refundReserve: number;
    otherReserve: number;
    processingFeeAlloc: number;
  };
  currency: string;
  generatedAt: string;
}

function Money({ value, colored = false, size = "2xl" }: { value: number; colored?: boolean; size?: string }) {
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(value);
  const colorClass = colored
    ? value >= 0 ? "text-emerald-600" : "text-destructive"
    : "";
  return <span className={`font-bold tabular-nums text-${size} ${colorClass}`}>{fmt}</span>;
}

const REPORT_TYPES = [
  { value: "customer_payments", label: "Customer Payments" },
  { value: "supplier_reserve", label: "Supplier Reserve" },
  { value: "shipping_reserve", label: "Shipping Reserve" },
  { value: "shipping_settlement", label: "Shipping Settlements" },
  { value: "agent_commission", label: "Agent Commissions" },
  { value: "platform_revenue", label: "Platform Revenue" },
  { value: "business_expenses", label: "Business Expenses" },
  { value: "allocations", label: "All Allocations" },
];

export default function AdminMoneyCenter() {
  const [reportType, setReportType] = useState("customer_payments");
  const [reportFrom, setReportFrom] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split("T")[0];
  });
  const [reportTo, setReportTo] = useState(() => new Date().toISOString().split("T")[0]);

  const { data, isLoading, refetch, isFetching } = useQuery<MoneyCenterData>({
    queryKey: ["admin-money-center"],
    queryFn: async () => {
      const r = await authedFetch("/api/admin/money-center");
      if (!r.ok) throw new Error("Failed to load Money Center");
      return r.json();
    },
    staleTime: 30_000,
  });

  function downloadReport() {
    const url = `/api/admin/finance/reports/${reportType}?from=${reportFrom}&to=${reportTo}&format=csv`;
    window.open(url, "_blank");
  }

  if (isLoading) return (
    <div className="flex h-64 items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
  if (!data) return <div className="p-6 text-destructive">Failed to load Money Center.</div>;

  const s = data.summary;
  const ab = data.allocationBreakdown;

  const totalReserved = ab.supplierReserve + ab.shippingReserve + ab.localDeliveryReserve + ab.agentCommissionReserve + ab.refundReserve + ab.otherReserve;

  const summaryCards = [
    {
      group: "customer",
      label: "Lacagaha Macaamiisha", en: "Customer Payments Recorded",
      value: s.totalCustomerPaymentsRecorded,
      icon: CreditCard, color: "text-blue-600", bg: "bg-blue-50",
    },
    {
      group: "customer",
      label: "Haraagga Lacagta", en: "Outstanding Customer Balance",
      value: s.outstandingCustomerBalance,
      icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50",
    },
    {
      group: "reserves",
      label: "Kaydka Alaabta", en: "Supplier Funds Reserved",
      value: s.supplierFundsReserved,
      icon: Package, color: "text-purple-600", bg: "bg-purple-50",
      reserved: true,
    },
    {
      group: "reserves",
      label: "Kaydka Raritaanka", en: "Shipping Funds Reserved",
      value: s.shippingFundsReserved,
      icon: Truck, color: "text-cyan-600", bg: "bg-cyan-50",
      reserved: true,
    },
    {
      group: "reserves",
      label: "Kaydka Gaarsiinta", en: "Local Delivery Reserved",
      value: s.localDeliveryFundsReserved,
      icon: Warehouse, color: "text-teal-600", bg: "bg-teal-50",
      reserved: true,
    },
    {
      group: "agents",
      label: "Gunno Sugaysa", en: "Agent Commission Pending",
      value: s.agentCommissionPending,
      icon: Users, color: "text-amber-600", bg: "bg-amber-50",
      reserved: true,
    },
    {
      group: "agents",
      label: "Gunno La Ansixiyay", en: "Agent Commission Approved",
      value: s.agentCommissionEarned,
      icon: Users, color: "text-amber-500", bg: "bg-amber-50",
      reserved: true,
    },
    {
      group: "agents",
      label: "Gunno La Bixiyay", en: "Agent Commission Paid",
      value: s.agentCommissionPaid,
      icon: Users, color: "text-green-600", bg: "bg-green-50",
    },
    {
      group: "platform",
      label: "Dakhliga la Helay", en: "Platform Revenue Earned",
      value: s.platformRevenueEarned,
      icon: TrendingUp, color: "text-emerald-600", bg: "bg-emerald-50",
    },
    {
      group: "platform",
      label: "Dakhliga la Qaatay", en: "Platform Revenue Received",
      value: s.platformRevenueReceived,
      icon: TrendingUp, color: "text-green-700", bg: "bg-green-50",
    },
    {
      group: "outstanding",
      label: "Wixii ku aadan Alaabada", en: "Outstanding Supplier Payments",
      value: s.outstandingSupplierPayments,
      icon: Package, color: "text-red-600", bg: "bg-red-50",
    },
    {
      group: "outstanding",
      label: "Wixii ku aadan Raritaanka", en: "Outstanding Shipping Payments",
      value: s.outstandingShippingPayments,
      icon: Truck, color: "text-red-500", bg: "bg-red-50",
    },
    {
      group: "available",
      label: "Miisaanka la Heli Karo", en: "Available Operational Balance",
      value: s.availableOperationalBalance,
      icon: DollarSign, color: "text-emerald-700", bg: "bg-emerald-50",
      highlight: true,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <Bil so="Xarunta Lacagta" en="Money Center" size="2xl" />
          <p className="text-sm text-muted-foreground mt-1">
            Accounting & settlement ledger — Somaliland Shilling / USD · {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${isFetching ? "animate-spin" : ""}`} />
            Cusboone — Refresh
          </Button>
          <Link href="/admin/supplier-settlements">
            <Button variant="outline" size="sm"><Package className="h-3.5 w-3.5 mr-1" />Suppliers</Button>
          </Link>
          <Link href="/admin/shipping-settlements">
            <Button variant="outline" size="sm"><Truck className="h-3.5 w-3.5 mr-1" />Shipping</Button>
          </Link>
        </div>
      </motion.div>

      {/* Reserved funds warning */}
      <Alert className="border-amber-200 bg-amber-50">
        <Lock className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800 text-sm font-medium">
          <span className="block">Lacagaha kaydsan ma aha faa'iidada shirkadda — Reserved funds are not company profit.</span>
          <span className="text-xs font-normal">
            Total reserved: <strong>${totalReserved.toFixed(2)}</strong> (supplier + shipping + delivery + agent commission + dispute reserves) — this money belongs to suppliers, agents, and shipping partners.
          </span>
        </AlertDescription>
      </Alert>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {summaryCards.map(({ label, en, value, icon: Icon, color, bg, reserved, highlight }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.25 }}
          >
            <Card className={`border-border/60 hover:shadow-md transition-shadow ${highlight ? "ring-2 ring-emerald-500 ring-offset-1" : ""}`}>
              <CardContent className="p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className={`h-7 w-7 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                    <Icon className={`h-3.5 w-3.5 ${color}`} />
                  </div>
                  {reserved && (
                    <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                      RESERVED
                    </span>
                  )}
                  {highlight && (
                    <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-medium">
                      AVAILABLE
                    </span>
                  )}
                </div>
                <p className="text-xl font-bold tabular-nums">${value.toFixed(2)}</p>
                <p className="text-xs font-medium leading-tight">{label}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">{en}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Profit & Revenue section */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <PieChart className="h-4 w-4 text-muted-foreground" />
            <Bil so="Qiyaasta Faa'iidada" en="Estimated Profit Breakdown" size="sm" />
            <span className="ml-auto text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded">Estimated — not audited</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { label: "Gross Platform Revenue", value: s.grossPlatformRevenue, type: "revenue" },
              { label: "− Direct Costs", value: -s.directCosts, type: "cost" },
              { label: "= Gross Profit", value: s.grossProfit, type: "subtotal", bold: true },
              { label: "− Operating Expenses", value: -s.operatingExpenses, type: "cost" },
              { label: "= Estimated Net Profit", value: s.estimatedNetProfit, type: "total", bold: true },
            ].map(row => (
              <div key={row.label} className={`flex items-center justify-between ${row.bold ? "border-t pt-2 mt-1" : ""}`}>
                <span className={`text-sm ${row.bold ? "font-semibold" : "text-muted-foreground"}`}>{row.label}</span>
                <span className={`font-mono text-sm tabular-nums font-bold ${row.value >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                  ${Math.abs(row.value).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground mt-3">
            * Reserved supplier and shipping funds are excluded from all profit calculations.
            Figures are estimated until all expenses and taxes are entered.
          </p>
          <div className="flex gap-2 mt-3">
            <Link href="/admin/money-center/expenses">
              <Button size="sm" variant="outline"><Receipt className="h-3 w-3 mr-1" />Add Expense</Button>
            </Link>
            <Link href="/admin/money-center/revenue">
              <Button size="sm" variant="outline"><TrendingUp className="h-3 w-3 mr-1" />Add Revenue</Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Allocation breakdown */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
            <Bil so="Qeybinta Lacagta" en="Active Payment Allocations" size="sm" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { label: "Supplier Reserve", value: ab.supplierReserve, tag: "reserved" },
              { label: "Shipping Reserve", value: ab.shippingReserve, tag: "reserved" },
              { label: "Local Delivery Reserve", value: ab.localDeliveryReserve, tag: "reserved" },
              { label: "Agent Commission", value: ab.agentCommissionReserve, tag: "reserved" },
              { label: "Platform Revenue", value: ab.platformRevenueAlloc, tag: "company" },
              { label: "Processing Fee", value: ab.processingFeeAlloc, tag: "company" },
              { label: "Refund / Dispute Reserve", value: ab.refundReserve, tag: "reserved" },
              { label: "Other Reserve", value: ab.otherReserve, tag: "reserved" },
            ].filter(r => r.value > 0).map(row => {
              const pct = totalReserved > 0 ? (row.value / totalReserved) * 100 : 0;
              return (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5">
                      {row.label}
                      {row.tag === "reserved" && (
                        <span className="text-[9px] bg-amber-100 text-amber-700 px-1 py-0.5 rounded">NOT PROFIT</span>
                      )}
                    </span>
                    <span className="font-mono font-bold">${row.value.toFixed(2)}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.tag === "company" ? "bg-emerald-500" : "bg-amber-400"}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Reports & Export */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileDown className="h-4 w-4 text-muted-foreground" />
            <Bil so="Warbixinnada" en="Reports & Export" size="sm" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground font-medium">Report Type</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="h-8 w-[200px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map(r => (
                    <SelectItem key={r.value} value={r.value} className="text-xs">{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground font-medium">From</label>
              <input
                type="date"
                value={reportFrom}
                onChange={e => setReportFrom(e.target.value)}
                className="h-8 px-2 rounded-md border text-xs bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground font-medium">To</label>
              <input
                type="date"
                value={reportTo}
                onChange={e => setReportTo(e.target.value)}
                className="h-8 px-2 rounded-md border text-xs bg-background"
              />
            </div>
            <Button size="sm" onClick={downloadReport}>
              <FileDown className="h-3.5 w-3.5 mr-1" />Export CSV
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Reports are exported as CSV. All amounts are in USD unless otherwise noted.
            Historical exchange rates are never auto-changed.
          </p>
        </CardContent>
      </Card>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/admin/supplier-settlements", icon: Package, label: "Bixinta Alaabada", en: "Supplier Settlements" },
          { href: "/admin/shipping-settlements", icon: Truck, label: "Bixinta Raritaanka", en: "Shipping Settlements" },
          { href: "/admin/agents", icon: Users, label: "Gunno Wakiilada", en: "Agent Commissions" },
          { href: "/admin/orders", icon: ShoppingBag, label: "Dalabaadka", en: "All Orders" },
        ].map(({ href, icon: Icon, label, en }) => (
          <Link key={href} href={href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer border-border/60 h-full">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-tight">{label}</p>
                  <p className="text-[10px] text-muted-foreground">{en}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
