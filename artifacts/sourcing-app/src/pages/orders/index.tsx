import { useListMyOrders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import { Plus, PackageSearch, ArrowRight, Loader2 } from "lucide-react";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
        <p className="text-destructive mb-4">Failed to load orders.</p>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="max-w-2xl mx-auto mt-12 text-center border rounded-xl bg-card p-12 shadow-sm">
        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
          <PackageSearch className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold mb-2">No orders yet</h2>
        <p className="text-muted-foreground mb-8">
          Ready to source products? Create your first order by uploading screenshots from your favorite platforms.
        </p>
        <Button asChild size="lg">
          <Link href="/orders/new">
            <Plus className="mr-2 h-5 w-5" /> Create Order
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Orders</h1>
          <p className="text-muted-foreground mt-1">Track and manage your sourcing requests.</p>
        </div>
        <Button asChild>
          <Link href="/orders/new">
            <Plus className="mr-2 h-4 w-4" /> New Order
          </Link>
        </Button>
      </div>

      <div className="border rounded-xl bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead>Order ID</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id} className="group transition-colors">
                <TableCell className="font-mono text-xs text-muted-foreground">
                  #{order.id.toString().padStart(5, '0')}
                </TableCell>
                <TableCell className="font-medium max-w-[200px] truncate">
                  {order.productName || "Unnamed Product"}
                  <div className="text-xs text-muted-foreground font-normal mt-0.5">
                    Qty: {order.quantity} {order.color && `• ${order.color}`}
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
                      View <ArrowRight className="ml-2 h-4 w-4" />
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
