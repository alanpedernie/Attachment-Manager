import { useListMyOrders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { Plus, PackageSearch, ArrowRight, Loader2 } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Bil } from "@/components/bil";
import { t } from "@/lib/i18n";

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
        <Button asChild size="lg">
          <Link href="/orders/new">
            <Plus className="mr-2 h-5 w-5" />
            <Bil k="nav.newOrder" size="sm" className="items-start" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("nav.myOrders").so}</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">{t("nav.myOrders").en}</p>
        </div>
        <Button asChild>
          <Link href="/orders/new">
            <Plus className="mr-2 h-4 w-4" />
            <Bil k="nav.newOrder" size="xs" className="items-start" />
          </Link>
        </Button>
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-3">
        {orders.map((order) => (
          <Link key={order.id} href={`/orders/${order.id}`}>
            <div className="bg-card border rounded-xl p-4 shadow-sm active:opacity-70 transition-opacity">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{order.productName || "Alaab la'aanta magaca"}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    #{order.id.toString().padStart(5, "0")} · {format(new Date(order.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="flex items-center gap-2 mt-3">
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
              <TableHead>
                <Bil so="Dalabka #" en="Order #" size="xs" />
              </TableHead>
              <TableHead>
                <Bil k="product.name" size="xs" />
              </TableHead>
              <TableHead>
                <Bil k="product.platform" size="xs" />
              </TableHead>
              <TableHead>
                <Bil so="Taariikhda" en="Date" size="xs" />
              </TableHead>
              <TableHead>
                <Bil so="Xaaladda" en="Status" size="xs" />
              </TableHead>
              <TableHead className="text-right">
                <Bil so="Fiiri" en="View" size="xs" className="items-end" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id} className="group transition-colors">
                <TableCell className="font-mono text-xs text-muted-foreground">
                  #{order.id.toString().padStart(5, "0")}
                </TableCell>
                <TableCell className="font-medium max-w-[200px] truncate">
                  {order.productName || "—"}
                  <div className="text-xs text-muted-foreground font-normal mt-0.5">
                    {t("product.quantity").so}: {order.quantity} {order.color && `· ${order.color}`}
                  </div>
                </TableCell>
                <TableCell>
                  <PlatformBadge platform={order.platform} />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {format(new Date(order.createdAt), "MMM d, yyyy")}
                </TableCell>
                <TableCell>
                  <StatusBadge status={order.status} />
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="ghost" size="sm" className="group-hover:bg-primary group-hover:text-primary-foreground">
                    <Link href={`/orders/${order.id}`}>
                      Fiiri <ArrowRight className="ml-1 h-4 w-4" />
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
