import { useParams } from "wouter";
import { useState, useRef, useEffect } from "react";
import {
  useAdminGetOrder,
  getAdminGetOrderQueryKey,
  useAdminUpdateOrder,
  useCreateQuotation,
  useVerifyPayment,
  useMarkPartialPayment,
  useRejectPayment,
  useReopenOrder,
  useSendOrderMessage,
  useListOrderMessages,
  getListOrderMessagesQueryKey,
  type OrderMessage,
  type AdminOrderDetail as AdminOrderDetailType,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { StatusBadge, PlatformBadge, formatMoney } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Loader2, Send, CheckCircle, CheckCircle2, XCircle, Search, Edit2, Check,
  DollarSign, Banknote, Phone, User, Calendar, Smartphone, BadgeDollarSign,
  AlertTriangle, Ban, RotateCcw, Globe, Lock, ExternalLink, Package,
  MessageCircle, Mail, RefreshCw,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL;

/** Resolves an objectPath to a displayable URL.
 *  Product images are served via the gallery image proxy; order uploads via /api/storage. */
function orderImgSrc(objectPath: string, uploadedBy: string) {
  if (uploadedBy === "product" && objectPath.startsWith("/objects/")) {
    return `${BASE}api/gallery/image${objectPath}`;
  }
  return `${BASE}api/storage${objectPath}`;
}
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useQuery, useQueryClient as useQC } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";
import { ProtectedImage } from "@/components/ProtectedImage";
import { format } from "date-fns";
import { toast } from "sonner";

const quotationSchema = z.object({
  productPrice: z.coerce.number().min(0),
  shippingEstimate: z.coerce.number().min(0),
  serviceFee: z.coerce.number().min(0),
  localDelivery: z.coerce.number().min(0),
  otherCharges: z.coerce.number().min(0).optional(),
  notes: z.string().optional(),
});

type QuotationFormValues = z.infer<typeof quotationSchema>;

export default function AdminOrderDetail() {
  const { id } = useParams();
  const orderId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isEditingInternal, setIsEditingInternal] = useState(false);
  const [internalDetails, setInternalDetails] = useState({ supplierName: "", supplierLink: "", purchasedProductDetails: "" });

  // ISP assignment
  const [ispSelectValue, setIspSelectValue] = useState<string>("none");
  const [isSavingIsp, setIsSavingIsp] = useState(false);

  // Agent assignment
  const [agentSelectValue, setAgentSelectValue] = useState<string>("none");
  const [isSavingAgent, setIsSavingAgent] = useState(false);

  // Partial payment dialog
  const [showPartialDialog, setShowPartialDialog] = useState(false);
  const [partialRemaining, setPartialRemaining] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ISP users list
  const { data: ispUsers = [] } = useQuery({
    queryKey: ["admin-isp-users"],
    queryFn: async () => {
      const res = await authedFetch("/api/admin/isp-users");
      if (!res.ok) return [];
      return res.json() as Promise<{ id: string; email: string | null; firstName: string | null; lastName: string | null }[]>;
    },
  });

  // Active agents list
  const { data: activeAgents = [] } = useQuery({
    queryKey: ["admin-agents-active"],
    queryFn: async () => {
      const res = await authedFetch(`${BASE}api/admin/agents-active`);
      if (!res.ok) return [];
      return res.json() as Promise<{ id: number; agentId: string; fullName: string | null; city: string | null }[]>;
    },
  });

  const { data: order, isLoading: isOrderLoading } = useAdminGetOrder(orderId, {
    query: { enabled: !!orderId && user?.role === "admin", queryKey: getAdminGetOrderQueryKey(orderId) },
  });

  const { data: messages = [] } = useListOrderMessages(orderId, {
    query: { enabled: !!orderId, queryKey: getListOrderMessagesQueryKey(orderId) },
  });

  const updateOrder = useAdminUpdateOrder();
  const createQuotation = useCreateQuotation();
  const verifyPayment = useVerifyPayment();
  const markPartial = useMarkPartialPayment();
  const rejectPayment = useRejectPayment();
  const reopenOrder = useReopenOrder();
  const sendMsgMutation = useSendOrderMessage();

  const form = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationSchema),
    defaultValues: { productPrice: 0, shippingEstimate: 0, serviceFee: 0, localDelivery: 0, otherCharges: 0, notes: "" },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!order) return;
    setInternalDetails({
      supplierName: order.supplierName || "",
      supplierLink: order.supplierLink || "",
      purchasedProductDetails: order.purchasedProductDetails || "",
    });
    setIspSelectValue((order as any).ispId ?? "none");
    const aId = (order as any).assistedByAgentId;
    setAgentSelectValue(aId != null ? String(aId) : "none");
    const subscription = form.watch((value, { name }) => {
      if (name === "productPrice" && !form.formState.dirtyFields.serviceFee) {
        const price = Number(value.productPrice) || 0;
        form.setValue("serviceFee", Number((price * 0.1).toFixed(2)));
      }
    });
    return () => subscription.unsubscribe();
  }, [order, form]);

  if (!user || user.role !== "admin") return null;
  if (isOrderLoading) return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!order) return <div className="text-center py-12">Order not found</div>;

  const invalidateOrder = () =>
    queryClient.invalidateQueries({ queryKey: getAdminGetOrderQueryKey(orderId) });

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setIsSending(true);
    try {
      await sendMsgMutation.mutateAsync({ id: orderId, data: { content: message } });
      setMessage("");
      queryClient.invalidateQueries({ queryKey: getListOrderMessagesQueryKey(orderId) });
      if (order.status === "pending_review") {
        await updateOrder.mutateAsync({ id: orderId, data: { status: "info_requested" } });
        invalidateOrder();
      }
    } catch { toast.error("Failed to send message"); }
    finally { setIsSending(false); }
  };

  const handleSaveInternal = async () => {
    try {
      await updateOrder.mutateAsync({ id: orderId, data: internalDetails });
      setIsEditingInternal(false);
      toast.success("Internal details updated");
      invalidateOrder();
    } catch { toast.error("Failed to update internal details"); }
  };

  const handleSaveIsp = async () => {
    setIsSavingIsp(true);
    try {
      const res = await authedFetch(`/api/admin/orders/${orderId}/assign-isp`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ispId: ispSelectValue === "none" ? null : ispSelectValue }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(ispSelectValue === "none" ? "ISP unassigned" : "ISP assigned successfully");
      invalidateOrder();
    } catch (e: any) {
      toast.error(e?.message || "Failed to assign ISP");
    } finally {
      setIsSavingIsp(false);
    }
  };

  const handleSaveAgent = async () => {
    setIsSavingAgent(true);
    try {
      const agentProfileId = agentSelectValue === "none" ? null : parseInt(agentSelectValue, 10);
      const res = await authedFetch(`/api/admin/orders/${orderId}/assign-agent`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentProfileId }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(agentSelectValue === "none"
        ? "Agent unassigned / Wakiilkii waa la saaray"
        : "Agent assigned successfully / Wakiilka si guul leh ayaa loo xilsaaray");
      invalidateOrder();
    } catch (e: any) {
      toast.error(e?.message || "Failed to assign agent");
    } finally {
      setIsSavingAgent(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      await updateOrder.mutateAsync({ id: orderId, data: { status: newStatus } });
      toast.success(`Status updated to ${newStatus}`);
      invalidateOrder();
    } catch { toast.error("Failed to update status"); }
  };

  const onSubmitQuotation = async (data: QuotationFormValues) => {
    const totalPrice = data.productPrice + data.shippingEstimate + data.serviceFee + data.localDelivery + (data.otherCharges || 0);
    try {
      await createQuotation.mutateAsync({ id: orderId, data: { ...data, totalPrice } });
      toast.success("Quotation sent to customer");
      invalidateOrder();
    } catch { toast.error("Failed to create quotation"); }
  };

  const handleVerifyPayment = async () => {
    try {
      await verifyPayment.mutateAsync({ id: orderId });
      toast.success("Payment confirmed. Order ready to process.");
      invalidateOrder();
    } catch { toast.error("Failed to confirm payment"); }
  };

  const handlePartialPayment = async () => {
    const remaining = Number(partialRemaining);
    if (!remaining || remaining <= 0) { toast.error("Enter a valid remaining balance"); return; }
    try {
      await markPartial.mutateAsync({ id: orderId, data: { remainingBalance: remaining } });
      toast.success(`Marked as partial payment. Remaining: ${formatMoney(remaining)}`);
      setShowPartialDialog(false);
      setPartialRemaining("");
      invalidateOrder();
    } catch { toast.error("Failed to mark partial payment"); }
  };

  const handleRejectPayment = async () => {
    try {
      await rejectPayment.mutateAsync({ id: orderId });
      toast.success("Payment rejected. Customer notified to resubmit.");
      invalidateOrder();
    } catch { toast.error("Failed to reject payment"); }
  };

  const handleReopenOrder = async () => {
    try {
      await reopenOrder.mutateAsync({ id: orderId });
      toast.success("Order reopened. Customer can proceed again.");
      invalidateOrder();
    } catch { toast.error("Failed to reopen order"); }
  };

  const currentTotal =
    Number(form.watch("productPrice")) +
    Number(form.watch("shippingEstimate")) +
    Number(form.watch("serviceFee")) +
    Number(form.watch("localDelivery")) +
    Number(form.watch("otherCharges") || 0);

  const payment = order.payment;
  const paymentNeedsAction = payment && (payment.status === "pending" || payment.status === "under_review");

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold tracking-tight">Order #{order.id.toString().padStart(5, "0")}</h1>
            <StatusBadge status={order.status} />
          </div>
          {(order as any).customerId ? (
            <p className="text-muted-foreground">Customer: {order.customerName} ({order.customerEmail})</p>
          ) : (
            <p className="text-muted-foreground">
              Guest
              {(order as any).customerPhone && <> · 📞 {(order as any).customerPhone}</>}
              {(order as any).customerEmail && <> · ✉️ {(order as any).customerEmail}</>}
              {(order as any).preferredContact && <> · via <strong>{(order as any).preferredContact === "inbox" ? "Dalbo Inbox" : (order as any).preferredContact}</strong></>}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(order.status === "cancelled" || order.status === "cancellation_requested") && (
            <Button
              variant="outline"
              className="border-emerald-500 text-emerald-700 hover:bg-emerald-50"
              onClick={handleReopenOrder}
              disabled={reopenOrder.isPending}
            >
              {reopenOrder.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-2 h-4 w-4" />}
              Reopen Order
            </Button>
          )}
          {order.status === "payment_verified" && (
            <Button onClick={() => handleStatusChange("ordered")}>Mark as Ordered</Button>
          )}
          {order.status === "ordered" && (
            <Button onClick={() => handleStatusChange("supplier_preparing")}>Supplier Preparing</Button>
          )}
          {order.status === "supplier_preparing" && (
            <Button onClick={() => handleStatusChange("inspection")}>Mark as Inspection</Button>
          )}
          {order.status === "inspection" && (
            <Button onClick={() => handleStatusChange("shipped")}>Mark as Shipped</Button>
          )}
          {order.status === "shipped" && (
            <Button onClick={() => handleStatusChange("in_transit")}>Mark In Transit</Button>
          )}
          {order.status === "in_transit" && (
            <Button onClick={() => handleStatusChange("arrived")}>Mark as Arrived</Button>
          )}
          {order.status === "arrived" && (
            <>
              <Button variant="outline" onClick={() => handleStatusChange("customs")}>Go to Customs</Button>
              <Button onClick={() => handleStatusChange("out_for_delivery")}>Out for Delivery</Button>
            </>
          )}
          {order.status === "customs" && (
            <Button onClick={() => handleStatusChange("out_for_delivery")}>Out for Delivery</Button>
          )}
          {order.status === "out_for_delivery" && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleStatusChange("delivered")}>Mark as Delivered</Button>
          )}
          {/* Legacy path: allow shipped → delivered directly */}
          {(order.status === "shipped") && (
            <Button variant="outline" onClick={() => handleStatusChange("delivered")}>Mark as Delivered</Button>
          )}
          {/* Refund: available after delivery or cancellation */}
          {(order.status === "delivered" || order.status === "cancelled") && (
            <Button
              variant="outline"
              className="border-slate-400 text-slate-600 hover:bg-slate-50"
              onClick={() => handleStatusChange("refunded")}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Mark as Refunded
            </Button>
          )}
        </div>
      </div>

      {/* ── Product Panel (product_inquiry orders only) ────────────────────────── */}
      {order.platform === "product_inquiry" && (
        <Card className="border-amber-300/60 bg-amber-50/20">
          <CardHeader className="pb-3 border-b bg-amber-50/60 flex flex-row items-center gap-2 py-3">
            <Package className="h-4 w-4 text-amber-600 shrink-0" />
            <CardTitle className="text-sm text-amber-900 font-semibold flex-1">
              Product the customer is asking about
            </CardTitle>
            {(order as any).productSlug && (
              <a
                href={`${BASE}gallery/${(order as any).productSlug}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-amber-700 hover:text-amber-900 flex items-center gap-1 hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                Open in Gallery
              </a>
            )}
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex gap-4 items-start">
              {/* Product images */}
              {order.images.filter(i => (i as any).uploadedBy === "product").length > 0 ? (
                <div className="flex gap-2 overflow-x-auto pb-1 shrink-0 max-w-xs">
                  {order.images
                    .filter(i => (i as any).uploadedBy === "product")
                    .map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setSelectedImage(orderImgSrc(img.objectPath, "product"))}
                        className="w-24 h-24 rounded-xl border-2 border-amber-200 overflow-hidden shrink-0 hover:border-amber-400 transition-colors cursor-zoom-in group relative"
                      >
                        <img
                          src={orderImgSrc(img.objectPath, "product")}
                          className="w-full h-full object-cover"
                          alt=""
                        />
                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Search className="text-white h-5 w-5" />
                        </div>
                      </button>
                    ))}
                </div>
              ) : (
                <div className="w-24 h-24 rounded-xl border-2 border-dashed border-amber-200 flex items-center justify-center shrink-0 bg-amber-50 text-amber-400 text-xs text-center">
                  No image
                </div>
              )}

              {/* Product info */}
              <div className="flex-1 min-w-0 space-y-2">
                <p className="font-bold text-base leading-tight">
                  {order.productName || "Alaab Cusub / Product"}
                </p>
                {(order as any).productSlug && (
                  <p className="text-xs text-muted-foreground font-mono bg-muted/40 rounded px-2 py-1 inline-block">
                    {(order as any).productSlug}
                  </p>
                )}
                {(order as any).productId && (
                  <p className="text-xs text-muted-foreground">
                    Product ID: <span className="font-mono">{(order as any).productId}</span>
                  </p>
                )}
                {(order as any).productSlug && (
                  <a
                    href={`${BASE}gallery/${(order as any).productSlug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {window?.location?.origin
                      ? `${window.location.origin}${BASE}gallery/${(order as any).productSlug}`
                      : `gallery/${(order as any).productSlug}`}
                  </a>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ISP Assignment */}
      <Card className="border-violet-200 dark:border-violet-700">
        <CardHeader className="pb-3 bg-violet-50/50 dark:bg-violet-950/20 border-b flex flex-row items-center gap-3 py-3">
          <Globe className="h-4 w-4 text-violet-600 shrink-0" />
          <CardTitle className="text-sm text-violet-900 dark:text-violet-200 font-semibold">
            International Sourcing Partner
          </CardTitle>
          {(order as any).ispId && (
            <span className="ml-auto text-xs text-violet-600 dark:text-violet-400 flex items-center gap-1">
              <Lock className="h-3 w-3" /> Assigned
            </span>
          )}
        </CardHeader>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-48">
              <label className="text-xs font-medium text-muted-foreground block mb-1.5">
                Assign ISP to this order
              </label>
              <Select value={ispSelectValue} onValueChange={setIspSelectValue}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="— No ISP assigned —" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— No ISP assigned —</SelectItem>
                  {ispUsers.map((isp) => (
                    <SelectItem key={isp.id} value={isp.id}>
                      {[isp.firstName, isp.lastName].filter(Boolean).join(" ") || isp.email || isp.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {ispUsers.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  No ISP accounts yet. Promote a user to "Sourcing Partner" in User Management.
                </p>
              )}
            </div>
            <Button
              className="bg-violet-600 hover:bg-violet-700 text-white h-9"
              onClick={handleSaveIsp}
              disabled={isSavingIsp || ispSelectValue === ((order as any).ispId ?? "none")}
            >
              {isSavingIsp ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Agent Assignment */}
      <Card className="border-emerald-200 dark:border-emerald-700">
        <CardHeader className="pb-3 bg-emerald-50/50 dark:bg-emerald-950/20 border-b flex flex-row items-center gap-3 py-3">
          <User className="h-4 w-4 text-emerald-600 shrink-0" />
          <CardTitle className="text-sm text-emerald-900 dark:text-emerald-200 font-semibold">
            Agent Assignment
          </CardTitle>
          {(order as any).assistedByAgentId && (
            <span className="ml-auto text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Lock className="h-3 w-3" /> Assigned
            </span>
          )}
        </CardHeader>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-48">
              <label className="text-xs font-medium text-muted-foreground block mb-1.5">
                Assign agent to this order
              </label>
              <Select value={agentSelectValue} onValueChange={setAgentSelectValue}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="— No agent assigned —" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— No agent assigned —</SelectItem>
                  {activeAgents.map((agent) => (
                    <SelectItem key={agent.id} value={String(agent.id)}>
                      {agent.fullName || agent.agentId}{agent.city ? ` (${agent.city})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {activeAgents.length === 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  No active agents yet. Approve an application in Agent Management.
                </p>
              )}
            </div>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white h-9"
              onClick={handleSaveAgent}
              disabled={
                isSavingAgent ||
                agentSelectValue === ((order as any).assistedByAgentId != null
                  ? String((order as any).assistedByAgentId)
                  : "none")
              }
            >
              {isSavingAgent ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Left column ── */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Customer Request */}
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-base">Customer Request</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 text-sm space-y-3">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Platform</span>
                  <PlatformBadge platform={order.platform} className="scale-90 origin-right" />
                </div>
                {/* Guest customer contact info + action links */}
                {!(order as any).customerId && (
                  <>
                    {(order as any).customerPhone && (
                      <>
                        <div className="flex justify-between border-b pb-2">
                          <span className="text-muted-foreground">Phone</span>
                          <a
                            href={`tel:${(order as any).customerPhone}`}
                            className="font-medium text-primary hover:underline flex items-center gap-1"
                          >
                            <Phone className="h-3 w-3" />
                            {(order as any).customerPhone}
                          </a>
                        </div>
                        <div className="flex gap-2 pb-2 border-b">
                          <a
                            href={`https://wa.me/${String((order as any).customerPhone).replace(/\D/g, "")}?text=${encodeURIComponent(`Salaan ${(order as any).customerName || ""}!\nOrdarka: ${(order as any).ref || order.id}\nStatus: ${order.status}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3 transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                          {(order as any).customerEmail && (
                            <a
                              href={`mailto:${(order as any).customerEmail}?subject=Order ${(order as any).ref || order.id}`}
                              className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border hover:bg-muted text-xs font-semibold py-2 px-3 transition-colors"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Email
                            </a>
                          )}
                        </div>
                      </>
                    )}
                    {(order as any).customerEmail && !(order as any).customerPhone && (
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-muted-foreground">Email</span>
                        <a
                          href={`mailto:${(order as any).customerEmail}`}
                          className="font-medium text-primary hover:underline flex items-center gap-1"
                        >
                          <Mail className="h-3 w-3" />
                          {(order as any).customerEmail}
                        </a>
                      </div>
                    )}
                    {(order as any).preferredContact && (
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-muted-foreground">Preferred Contact</span>
                        <span className="font-medium capitalize">{(order as any).preferredContact === "inbox" ? "Dalbo Inbox" : (order as any).preferredContact}</span>
                      </div>
                    )}
                    {(order as any).customerCity && (
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-muted-foreground">City</span>
                        <span className="font-medium">{(order as any).customerCity}</span>
                      </div>
                    )}
                    {(order as any).ref && (
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-muted-foreground">Ref</span>
                        <span className="font-mono font-bold text-primary">{(order as any).ref}</span>
                      </div>
                    )}
                  </>
                )}
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Quantity</span>
                  <span className="font-medium">{order.quantity}</span>
                </div>
                {order.productName && (
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium text-right max-w-[200px] truncate">{order.productName}</span>
                  </div>
                )}
                {(order.color || order.size) && (
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Color/Size</span>
                    <span className="font-medium">{[order.color, order.size].filter(Boolean).join(" / ") || "—"}</span>
                  </div>
                )}
                {order.customerNotes && (
                  <div>
                    <span className="text-muted-foreground block mb-1">Notes / Description</span>
                    <p className="bg-secondary p-2 rounded text-xs">{order.customerNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Internal Sourcing */}
            <Card className="border-primary/20">
              <CardHeader className="pb-3 border-b bg-primary/5 flex flex-row items-center justify-between">
                <CardTitle className="text-base text-primary">
                  Macluumaadka gudaha — Internal (Hidden from Customer)
                </CardTitle>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                  if (isEditingInternal) handleSaveInternal();
                  else setIsEditingInternal(true);
                }}>
                  {isEditingInternal ? <Check className="h-4 w-4 text-emerald-600" /> : <Edit2 className="h-4 w-4 text-primary" />}
                </Button>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {isEditingInternal ? (
                  <>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Supplier Name</label>
                      <Input value={internalDetails.supplierName} onChange={e => setInternalDetails(p => ({ ...p, supplierName: e.target.value }))} className="h-8 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Supplier Link</label>
                      <Input value={internalDetails.supplierLink} onChange={e => setInternalDetails(p => ({ ...p, supplierLink: e.target.value }))} className="h-8 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Purchased Details</label>
                      <Textarea value={internalDetails.purchasedProductDetails} onChange={e => setInternalDetails(p => ({ ...p, purchasedProductDetails: e.target.value }))} className="h-16 text-sm resize-none" />
                    </div>
                  </>
                ) : (
                  <div className="text-sm space-y-3">
                    <div>
                      <span className="text-muted-foreground block text-xs">Supplier</span>
                      <span className="font-medium block truncate">{order.supplierName || "Not set"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-xs">Link</span>
                      <a href={order.supplierLink || "#"} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline block truncate">
                        {order.supplierLink || "Not set"}
                      </a>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-xs">Purchased Details</span>
                      <p className="font-medium text-xs mt-0.5">{order.purchasedProductDetails || "Not set"}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Customer Screenshots (excludes product images shown in the panel above) */}
          {order.images.filter(i => (i as any).uploadedBy !== "product").length > 0 && (
            <Card>
              <CardHeader><CardTitle>Customer Screenshots</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {order.images
                    .filter(i => (i as any).uploadedBy !== "product")
                    .map((img) => (
                      <div
                        key={img.id}
                        className="relative aspect-square rounded-lg border group cursor-zoom-in overflow-hidden"
                      >
                        <ProtectedImage
                          objectPath={img.objectPath}
                          alt=""
                          className="w-full h-full object-cover"
                          onClick={(blobUrl) => setSelectedImage(blobUrl)}
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                          <Search className="text-white h-6 w-6" />
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quotation Builder */}
          {(!order.quotation || order.status === "pending_review" || order.status === "info_requested") && (
            <Card className="border-emerald-500/30 shadow-md">
              <CardHeader className="bg-emerald-50 dark:bg-emerald-950/20 border-b">
                <CardTitle>Build Quotation</CardTitle>
                <CardDescription>Send pricing to the customer for approval.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmitQuotation)} className="space-y-4">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[
                        ["productPrice", "Product Cost ($)"],
                        ["shippingEstimate", "Int'l Shipping ($)"],
                        ["serviceFee", "Service Fee ($)"],
                        ["localDelivery", "Local Delivery ($)"],
                        ["otherCharges", "Other Charges ($)"],
                      ].map(([name, label]) => (
                        <FormField key={name} control={form.control} name={name as any} render={({ field }) => (
                          <FormItem>
                            <FormLabel>{label}</FormLabel>
                            <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      ))}
                    </div>
                    <FormField control={form.control} name="notes" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (optional)</FormLabel>
                        <FormControl><Textarea rows={2} {...field} /></FormControl>
                      </FormItem>
                    )} />
                    <div className="border-t pt-4 mt-4 flex items-center justify-between">
                      <div className="text-lg">Total: <strong className="text-emerald-600">{formatMoney(currentTotal)}</strong></div>
                      <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Send Quotation</Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          )}

          {/* Active Quotation View */}
          {order.quotation && order.status !== "pending_review" && order.status !== "info_requested" && (
            <Card>
              <CardHeader className="bg-muted/20 border-b">
                <CardTitle>Sent Quotation</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 text-sm">
                <div className="grid grid-cols-2 gap-3 max-w-sm mb-4">
                  {[
                    ["Product Price", order.quotation.productPrice],
                    ["Shipping Estimate", order.quotation.shippingEstimate],
                    ["Service Fee", order.quotation.serviceFee],
                    ["Local Delivery", order.quotation.localDelivery],
                  ].map(([label, value]) => (
                    <>
                      <div className="text-muted-foreground">{label}</div>
                      <div className="text-right font-medium">{formatMoney(Number(value))}</div>
                    </>
                  ))}
                </div>
                <div className="border-t pt-3 flex justify-between max-w-sm font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatMoney(Number(order.quotation.totalPrice))}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Verification */}
          {payment && (paymentNeedsAction || payment.status === "confirmed" || payment.status === "partial" || payment.status === "rejected") && (
            <Card
              className={
                payment.status === "confirmed"
                  ? "border-emerald-500/40"
                  : payment.status === "rejected"
                  ? "border-destructive/30"
                  : payment.status === "partial"
                  ? "border-amber-500/40"
                  : "border-amber-500/30"
              }
            >
              <CardHeader
                className={`border-b ${
                  payment.status === "confirmed"
                    ? "bg-emerald-50 dark:bg-emerald-950/20"
                    : payment.status === "rejected"
                    ? "bg-red-50 dark:bg-red-950/20"
                    : payment.status === "partial"
                    ? "bg-amber-50 dark:bg-amber-950/20"
                    : "bg-amber-50 dark:bg-amber-950/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {payment.status === "confirmed" && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                      {payment.status === "rejected" && <XCircle className="h-5 w-5 text-destructive" />}
                      {payment.status === "partial" && <AlertTriangle className="h-5 w-5 text-amber-600" />}
                      {paymentNeedsAction && <DollarSign className="h-5 w-5 text-amber-600" />}
                      Payment Verification
                    </CardTitle>
                    <CardDescription>
                      Quotation total: {formatMoney(Number(order.quotation?.totalPrice ?? 0))}
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      payment.status === "confirmed"
                        ? "text-emerald-700 border-emerald-300 bg-emerald-50"
                        : payment.status === "rejected"
                        ? "text-destructive border-destructive/30"
                        : payment.status === "partial"
                        ? "text-amber-700 border-amber-300 bg-amber-50"
                        : "text-amber-700 border-amber-300 bg-amber-50"
                    }
                  >
                    {payment.status === "confirmed" && "Confirmed"}
                    {payment.status === "rejected" && "Rejected"}
                    {payment.status === "partial" && "Partial"}
                    {payment.status === "pending" && "Awaiting Review"}
                    {payment.status === "under_review" && "Under Review"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pt-6 space-y-6">
                {/* Payment details grid */}
                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <PaymentDetail icon={<DollarSign className="h-4 w-4" />} label="Currency" value={payment.currency} mono />
                  <PaymentDetail
                    icon={payment.paymentMethod === "business_zaad" ? <BadgeDollarSign className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
                    label="Method"
                    value={payment.paymentMethod === "business_zaad" ? "Business ZAAD" : "Private ZAAD"}
                  />
                  <PaymentDetail icon={<Banknote className="h-4 w-4" />} label="Transaction ID" value={payment.transactionId} mono />
                  <PaymentDetail
                    icon={<Banknote className="h-4 w-4" />}
                    label={`Amount Sent (${payment.currency})`}
                    value={payment.amountSent != null ? payment.currency === "USD"
                      ? formatMoney(Number(payment.amountSent))
                      : `${Number(payment.amountSent).toLocaleString()} SLS`
                      : "—"
                    }
                    highlight={Number(payment.amountSent ?? 0) < Number(order.quotation?.totalPrice ?? 0)}
                  />
                  <PaymentDetail icon={<User className="h-4 w-4" />} label="Sender Name" value={payment.senderName || "—"} />
                  <PaymentDetail icon={<Phone className="h-4 w-4" />} label="Sender Phone" value={payment.senderPhone || "—"} mono />
                  {payment.paymentDate && (
                    <PaymentDetail
                      icon={<Calendar className="h-4 w-4" />}
                      label="Payment Date"
                      value={format(new Date(payment.paymentDate), "MMM d, yyyy HH:mm")}
                    />
                  )}
                  <PaymentDetail
                    icon={<CheckCircle className="h-4 w-4" />}
                    label="Recipient Confirmed"
                    value={payment.recipientConfirmed ? "Yes" : "No"}
                    highlight={!payment.recipientConfirmed}
                  />
                </div>

                {/* Screenshot */}
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Payment Screenshot</p>
                  <div className="w-full max-w-sm aspect-[4/3] rounded border bg-muted cursor-zoom-in overflow-hidden">
                    <ProtectedImage
                      objectPath={payment.screenshotPath}
                      alt="Payment screenshot"
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                      onClick={(blobUrl) => setSelectedImage(blobUrl)}
                    />
                  </div>
                </div>

                {/* Partial payment info */}
                {payment.status === "partial" && (
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4">
                    <p className="font-medium text-sm text-amber-800 dark:text-amber-300">Partial Payment</p>
                    <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                      Received: {payment.currency} {Number(payment.amountSent ?? 0).toLocaleString()} ·{" "}
                      Remaining: {formatMoney(Number(payment.remainingBalance ?? 0))}
                    </p>
                  </div>
                )}

                {/* Action buttons — only for actionable states */}
                {paymentNeedsAction && (
                  <div className="flex flex-wrap gap-3 pt-2 border-t">
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 min-w-32"
                      onClick={handleVerifyPayment}
                      disabled={verifyPayment.isPending}
                    >
                      {verifyPayment.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                      Confirm Payment
                    </Button>
                    <Button
                      variant="outline"
                      className="border-amber-500 text-amber-700 hover:bg-amber-50"
                      onClick={() => setShowPartialDialog(true)}
                    >
                      <AlertTriangle className="mr-2 h-4 w-4" />
                      Partial Payment
                    </Button>
                    <Button
                      variant="outline"
                      className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      onClick={handleRejectPayment}
                      disabled={rejectPayment.isPending}
                    >
                      {rejectPayment.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          {/* ── Cancellation card ── */}
          {(order.status === "cancelled" || order.status === "cancellation_requested") && (
            <Card className={order.status === "cancellation_requested"
              ? "border-rose-300 dark:border-rose-700"
              : "border-red-300 dark:border-red-700"
            }>
              <CardHeader className={`border-b ${order.status === "cancellation_requested"
                ? "bg-rose-50 dark:bg-rose-950/20"
                : "bg-red-50 dark:bg-red-950/20"
              }`}>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <Ban className="h-5 w-5" />
                  {order.status === "cancellation_requested" ? "Cancellation Requested" : "Order Cancelled"}
                </CardTitle>
                <CardDescription>
                  {order.status === "cancellation_requested"
                    ? "Customer submitted a cancellation request. Review and decide whether to approve."
                    : "This order was cancelled by the customer."}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-4 text-sm">
                <div className="grid sm:grid-cols-2 gap-3">
                  {(order as any).cancellationReason && (
                    <div className="sm:col-span-2 flex items-start gap-2 bg-muted/40 rounded-lg border p-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Reason</p>
                        <p className="font-medium">{(order as any).cancellationReason}</p>
                      </div>
                    </div>
                  )}
                  {(order as any).cancellationNote && (
                    <div className="sm:col-span-2 bg-muted/40 rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">Customer note</p>
                      <p className="italic">"{(order as any).cancellationNote}"</p>
                    </div>
                  )}
                  {(order as any).cancelledAt && (
                    <div className="bg-muted/30 rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">Cancelled at</p>
                      <p className="font-medium">{format(new Date((order as any).cancelledAt), "MMM d, yyyy HH:mm")}</p>
                    </div>
                  )}
                  {(order as any).previousStatus && (
                    <div className="bg-muted/30 rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">Previous status</p>
                      <p className="font-medium capitalize">{((order as any).previousStatus as string).replace(/_/g, " ")}</p>
                    </div>
                  )}
                  {(order as any).hadPaymentSubmitted && (
                    <div className="sm:col-span-2 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700 rounded-lg p-3">
                      <p className="text-amber-800 dark:text-amber-300 font-medium text-xs">⚠ Payment was submitted before cancellation</p>
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">Review the payment record below before approving this cancellation.</p>
                    </div>
                  )}
                </div>
                <div className="pt-2 border-t">
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleReopenOrder}
                    disabled={reopenOrder.isPending}
                  >
                    {reopenOrder.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-2 h-4 w-4" />}
                    Reopen Order
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* ── Right column: messages ── */}
        <div className="lg:col-span-1">
          <Card className="h-[600px] flex flex-col sticky top-20">
            <CardHeader className="py-4 border-b">
              <CardTitle className="text-lg">
                <span className="block">Farriimaha — Messages</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
              {messages.map((msg: OrderMessage) => {
                const isAdmin = msg.senderRole === "admin";
                return (
                  <div key={msg.id} className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}>
                    <div className="text-[10px] text-muted-foreground mb-1 px-1" suppressHydrationWarning>
                      {isAdmin ? "You" : order.customerName} · {format(new Date(msg.createdAt), "HH:mm")}
                    </div>
                    <div className={`px-3 py-2 rounded-2xl max-w-[85%] text-sm ${isAdmin ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted text-foreground rounded-tl-sm"}`}>
                      {msg.content}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </CardContent>
            <div className="p-3 border-t bg-background shrink-0">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Textarea
                  placeholder="Fariin u dir macmiilka… (Message customer)"
                  className="min-h-[40px] h-[40px] resize-none py-2 text-sm"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
                />
                <Button type="submit" size="icon" disabled={isSending || !message.trim()}>
                  {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </Card>
        </div>
      </div>

      {/* Partial payment dialog */}
      <AlertDialog open={showPartialDialog} onOpenChange={setShowPartialDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Mark as Partial Payment
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  The customer sent less than the full amount ({formatMoney(Number(order.quotation?.totalPrice ?? 0))}).
                  Enter the remaining balance they still owe.
                </p>
                <div className="space-y-1.5">
                  <Label>Remaining Balance (USD)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 12.50"
                    value={partialRemaining}
                    onChange={(e) => setPartialRemaining(e.target.value)}
                    className="font-mono"
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-amber-600 hover:bg-amber-700"
              onClick={handlePartialPayment}
              disabled={markPartial.isPending}
            >
              {markPartial.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Partial Payment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Lightbox */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-4xl bg-transparent border-none shadow-none p-0">
          {selectedImage && (
            <img src={selectedImage} alt="Screenshot" className="w-full max-h-[85vh] object-contain rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PaymentDetail({
  icon, label, value, mono = false, highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className={`flex items-start gap-2 rounded-lg p-3 border ${highlight ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800" : "bg-muted/30"}`}>
      <div className={`mt-0.5 ${highlight ? "text-destructive" : "text-muted-foreground"}`}>{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`font-medium text-sm ${mono ? "font-mono" : ""} ${highlight ? "text-destructive" : ""}`}>{value}</p>
      </div>
    </div>
  );
}
