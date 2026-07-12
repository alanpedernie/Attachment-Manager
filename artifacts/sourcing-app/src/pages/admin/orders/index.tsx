import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import {
  useListAllOrders,
  getListAllOrdersQueryKey,
  AdminOrder
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Loader2, Search, ArrowRight } from "lucide-react";
import { Bil } from "@/components/bil";
import { t } from "@/lib/i18n";

export default function AdminOrders() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const params: { status?: string; platform?: string } = {};
  if (statusFilter !== "all") params.status = statusFilter;
  if (platformFilter !== "all") params.platform = platformFilter;

  const { data: orders, isLoading } = useListAllOrders(params, {
    query: {
      enabled: user?.role === "admin",
      queryKey: getListAllOrdersQueryKey(params)
    }
  });

  if (!user || user.role !== "admin") {
    return <div className="p-8 text-center text-destructive">Unauthorized access</div>;
  }

  const filteredOrders = orders?.filter(order =>
    searchQuery === "" ||
    order.id.toString().includes(searchQuery) ||
    order.customerEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.productName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            {(filteredOrders ?? []).map((order: AdminOrder) => (
              <Link key={order.id} href={`/admin/orders/${order.id}`}>
                <div className="bg-card border rounded-xl p-4 shadow-sm active:opacity-70 transition-opacity">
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
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <PlatformBadge platform={order.platform} />
                    <span className="text-xs text-muted-foreground">Tirada: {order.quantity}</span>
                  </div>
                </div>
              </Link>
            ))}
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
                {(filteredOrders ?? []).map((order: AdminOrder) => (
                  <TableRow key={order.id} className="group transition-colors">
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
                    <TableCell><StatusBadge status={order.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm" className="group-hover:bg-primary group-hover:text-primary-foreground">
                        <Link href={`/admin/orders/${order.id}`}>
                          Fiiri <ArrowRight className="ml-1 h-4 w-4" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {(filteredOrders?.length ?? 0) === 0 && (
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
