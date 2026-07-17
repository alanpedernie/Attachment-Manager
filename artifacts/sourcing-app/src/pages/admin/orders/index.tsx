import { useState } from "react";
import { Link, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  useListAllOrders,
  getListAllOrdersQueryKey,
  AdminOrder
} from "@workspace/api-client-react";
import { authedFetch } from "@/lib/authed-fetch";
import { format } from "date-fns";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Loader2, Search, ArrowRight, Clock } from "lucide-react";
import { Bil } from "@/components/bil";
import { t } from "@/lib/i18n";

type ImageRequestRow = {
  id: number;
  ref: string;
  customerName: string;
  phoneNumber: string;
  city: string;
  quantity: number | null;
  description: string | null;
  status: string;
  createdAt: string;
  files: { id: number; objectPath: string }[];
};

const STALE_DAYS = 3;
const TERMINAL_STATUSES = new Set(["delivered", "cancelled", "rejected"]);

function isStaleOrder(order: AdminOrder): boolean {
  if (TERMINAL_STATUSES.has(order.status)) return false;
  const updatedAt = order.updatedAt ? new Date(order.updatedAt) : new Date(order.createdAt);
  const diffMs = Date.now() - updatedAt.getTime();
  return diffMs > STALE_DAYS * 24 * 60 * 60 * 1000;
}

export default function AdminOrders() {
  const { user } = useAuth();
  const searchStr = useSearch();
  const urlParams = new URLSearchParams(searchStr);
  const staleFromUrl = urlParams.get("stale") === "true";

  const [statusFilter, setStatusFilter] = useState<string>(staleFromUrl ? "stale" : "all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const params: { status?: string; platform?: string } = {};
  // "stale" is a client-side filter; don't pass it to API
  if (statusFilter !== "all" && statusFilter !== "stale") params.status = statusFilter;
  if (platformFilter !== "all") params.platform = platformFilter;

  const { data: orders, isLoading: ordersLoading } = useListAllOrders(params, {
    query: {
      enabled: user?.role === "admin",
      queryKey: getListAllOrdersQueryKey(params)
    }
  });

  // Fetch image requests — only shown when no platform/status filter is active
  // (image requests live outside the platform taxonomy and use their own status values)
  const { data: imageRequests = [], isLoading: irLoading } = useQuery<ImageRequestRow[]>({
    queryKey: ["admin-image-requests"],
    queryFn: async () => {
      const r = await authedFetch("/api/admin/image-requests");
      if (!r.ok) return [];
      const data = await r.json();
      return Array.isArray(data) ? data : [];
    },
    enabled: user?.role === "admin",
    staleTime: 0,
  });

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized access</div>;
  }

  const isLoading = ordersLoading || irLoading;

  // Image requests only appear when neither filter is active (they have no platform,
  // and their status values don't correspond to order status values)
  const showImageRequests = platformFilter === "all" && statusFilter === "all";

  const q = searchQuery.toLowerCase();

  const filteredOrders = (orders ?? []).filter(order => {
    if (statusFilter === "stale" && !isStaleOrder(order)) return false;
    return (
      q === "" ||
      order.id.toString().includes(q) ||
      order.customerEmail?.toLowerCase().includes(q) ||
      order.productName?.toLowerCase().includes(q)
    );
  });

  const filteredIRs = showImageRequests && statusFilter !== "stale"
    ? imageRequests.filter(ir =>
        q === "" ||
        ir.ref.toLowerCase().includes(q) ||
        ir.customerName.toLowerCase().includes(q) ||
        ir.phoneNumber.includes(q)
      )
    : [];

  // Merge and sort newest first
  type Row =
    | { kind: "order"; order: AdminOrder }
    | { kind: "ir"; ir: ImageRequestRow };

  const merged: Row[] = [
    ...filteredOrders.map(o => ({ kind: "order" as const, order: o })),
    ...filteredIRs.map(ir => ({ kind: "ir" as const, ir })),
  ].sort((a, b) => {
    const ta = a.kind === "order" ? a.order.createdAt : a.ir.createdAt;
    const tb = b.kind === "order" ? b.order.createdAt : b.ir.createdAt;
    return new Date(tb).getTime() - new Date(ta).getTime();
  });

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("admin.orders.heading").so}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t("admin.orders.heading").en} — Dib-u-eeg, qiimee oo u dir macaamiisha</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border rounded-xl shadow-sm mb-6 p-4 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Raadi ID, email, ama magaca alaabta… (Search by ID, email, or product)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 w-full bg-background"
          />
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-[200px] bg-background">
              <SelectValue placeholder="Xaaladda — Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Dhammaan — All</SelectItem>
              <SelectItem value="stale">⚠ Joogsan ({STALE_DAYS}d+) — Stale</SelectItem>
              <SelectItem value="pending_review">Dib-u-eegis sugaya</SelectItem>
              <SelectItem value="info_requested">Macluumaad baa laga rabaa</SelectItem>
              <SelectItem value="quoted">Qiimaha waa la diray</SelectItem>
              <SelectItem value="accepted">Lacag-bixin sugaysa</SelectItem>
              <SelectItem value="payment_submitted">Lacag-bixinta waa la gudbiyey</SelectItem>
              <SelectItem value="partial_payment">Qayb lacag ah</SelectItem>
              <SelectItem value="payment_verified">Lacag-bixinta xaqiijiyey</SelectItem>
              <SelectItem value="ordered">Alaabta waa la iibsaday</SelectItem>
              <SelectItem value="shipped">Safar ayey ku jirtaa</SelectItem>
              <SelectItem value="delivered">Waa la geeyey</SelectItem>
              <SelectItem value="cancelled">Macmiilku wuu joojiyey</SelectItem>
              <SelectItem value="cancellation_requested">Joojinta waa la codsaday</SelectItem>
            </SelectContent>
          </Select>

          <Select value={platformFilter} onValueChange={setPlatformFilter}>
            <SelectTrigger className="w-full md:w-[160px] bg-background">
              <SelectValue placeholder="Platform" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Dhammaan — All</SelectItem>
              <SelectItem value="Alibaba">Alibaba</SelectItem>
              <SelectItem value="AliExpress">AliExpress</SelectItem>
              <SelectItem value="SHEIN">SHEIN</SelectItem>
              <SelectItem value="Amazon">Amazon</SelectItem>
              <SelectItem value="Other">Kale (Other)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="md:hidden space-y-3">
            {merged.map((row) => {
              if (row.kind === "order") {
                const order = row.order;
                const stale = isStaleOrder(order);
                return (
                  <Link key={`o-${order.id}`} href={`/admin/orders/${order.id}`}>
                    <div className={`bg-card border rounded-xl p-4 shadow-sm active:opacity-70 transition-opacity ${stale ? "border-amber-400 dark:border-amber-600" : ""}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate">{order.productName || "—"}</p>
                          <p className="text-xs text-muted-foreground">
                            #{order.id.toString().padStart(5, "0")} · {order.customerEmail}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {format(new Date(order.createdAt), "MMM d, yyyy")}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {stale && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-[10px] font-semibold px-2 py-0.5 leading-none">
                              <Clock className="h-2.5 w-2.5" /> Stale
                            </span>
                          )}
                          <StatusBadge status={order.status} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <PlatformBadge platform={order.platform} />
                        <span className="text-xs text-muted-foreground">Tirada: {order.quantity}</span>
                      </div>
                    </div>
                  </Link>
                );
              }

              // Image request card
              const ir = row.ir;
              return (
                <Link key={`ir-${ir.id}`} href="/admin/image-requests">
                  <div className="bg-card border rounded-xl p-4 shadow-sm active:opacity-70 transition-opacity">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{ir.customerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {ir.ref} · {ir.phoneNumber}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {format(new Date(ir.createdAt), "MMM d, yyyy")}
                        </p>
                      </div>
                      <StatusBadge status={ir.status} />
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="text-[11px]">Image Request</Badge>
                      {ir.quantity != null && (
                        <span className="text-xs text-muted-foreground">Tirada: {ir.quantity}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block border rounded-xl bg-card overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead><Bil so="Dalabka #" en="Order #" size="xs" /></TableHead>
                  <TableHead><Bil so="Macmiilka" en="Customer" size="xs" /></TableHead>
                  <TableHead><Bil k="product.name" size="xs" /></TableHead>
                  <TableHead><Bil k="product.platform" size="xs" /></TableHead>
                  <TableHead><Bil so="Taariikhda" en="Date" size="xs" /></TableHead>
                  <TableHead><Bil so="Xaaladda" en="Status" size="xs" /></TableHead>
                  <TableHead className="text-right"><Bil so="Fiiri" en="View" size="xs" className="items-end" /></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {merged.map((row) => {
                  if (row.kind === "order") {
                    const order = row.order;
                    const stale = isStaleOrder(order);
                    return (
                      <TableRow key={`o-${order.id}`} className={`group transition-colors ${stale ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}`}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          #{order.id.toString().padStart(5, "0")}
                        </TableCell>
                        <TableCell className="text-sm">
                          <div className="font-medium">{order.customerName || "—"}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-[180px]">{order.customerEmail}</div>
                        </TableCell>
                        <TableCell className="font-medium max-w-[160px] truncate">
                          {order.productName || "—"}
                          <div className="text-xs text-muted-foreground font-normal">
                            {t("product.quantity").so}: {order.quantity}
                          </div>
                        </TableCell>
                        <TableCell><PlatformBadge platform={order.platform} /></TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {format(new Date(order.createdAt), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <StatusBadge status={order.status} />
                            {stale && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 text-[10px] font-semibold px-2 py-0.5 leading-none w-fit">
                                <Clock className="h-2.5 w-2.5" /> Stale {STALE_DAYS}d+
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild variant="ghost" size="sm" className="group-hover:bg-primary group-hover:text-primary-foreground">
                            <Link href={`/admin/orders/${order.id}`}>
                              Fiiri <ArrowRight className="ml-1 h-4 w-4" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  }

                  // Image request row
                  const ir = row.ir;
                  return (
                    <TableRow key={`ir-${ir.id}`} className="group transition-colors">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {ir.ref}
                      </TableCell>
                      <TableCell className="text-sm">
                        <div className="font-medium">{ir.customerName}</div>
                        <div className="text-xs text-muted-foreground">{ir.phoneNumber} · {ir.city}</div>
                      </TableCell>
                      <TableCell className="max-w-[160px]">
                        <div className="truncate text-sm">{ir.description || "—"}</div>
                        {ir.quantity != null && (
                          <div className="text-xs text-muted-foreground font-normal">
                            {t("product.quantity").so}: {ir.quantity}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[11px] whitespace-nowrap">Image Request</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(ir.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell><StatusBadge status={ir.status} /></TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="ghost" size="sm" className="group-hover:bg-primary group-hover:text-primary-foreground">
                          <Link href="/admin/image-requests">
                            Fiiri <ArrowRight className="ml-1 h-4 w-4" />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {merged.length === 0 && (
              <div className="py-12 text-center text-muted-foreground">
                <p className="font-medium">Dalabaad la'aan</p>
                <p className="text-sm">No orders match the current filters.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
