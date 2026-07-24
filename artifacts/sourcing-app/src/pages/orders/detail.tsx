import { useParams } from "wouter";
import { useState, useRef, useEffect } from "react";
import {
  useGetOrder,
  getGetOrderQueryKey,
  useAcceptQuotation,
  useRejectQuotation,
  useSendOrderMessage,
  useSubmitPayment,
  useRequestUploadUrl,
  useListOrderMessages,
  useGetPublicPaymentSettings,
  useCancelOrder,
  getListOrderMessagesQueryKey,
  type OrderMessage,
} from "@workspace/api-client-react";
import type { PublicPaymentSettings } from "@workspace/api-client-react";

const CANCELLATION_REASONS = [
  "Price is too high",
  "I ordered by mistake",
  "I no longer need the product",
  "Delivery is too slow",
  "I want to change the order",
  "Other",
] as const;
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge, PlatformBadge, formatMoney } from "@/components/shared";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Loader2, Send, CheckCircle2, XCircle, DollarSign,
  UploadCloud, Image as ImageIcon, Lock, ZoomIn,
  ArrowLeft, Clock, AlertTriangle, Smartphone, BadgeDollarSign,
  Ban, UserCheck, Phone,
} from "lucide-react";
import { ProtectedImage } from "@/components/ProtectedImage";
import { Link } from "wouter";
import { format } from "date-fns";
import { toast } from "sonner";

// ─── Tracking Timeline ────────────────────────────────────────────────────────

const ORDER_STEPS: { statuses: string[]; labelSo: string; labelEn: string; icon: React.ReactNode }[] = [
  { statuses: ['pending_review', 'info_requested'], labelSo: 'Codsi la helay', labelEn: 'Request received', icon: '📋' },
  { statuses: ['quoted'], labelSo: 'Qiimaha la diyaariyay', labelEn: 'Quote prepared', icon: '📄' },
  { statuses: ['accepted'], labelSo: 'La oggolaaday', labelEn: 'Quote approved', icon: '✅' },
  { statuses: ['payment_submitted', 'partial_payment'], labelSo: 'Lacag la bixy', labelEn: 'Payment submitted', icon: '💳' },
  { statuses: ['payment_verified'], labelSo: 'Lacag la xaqiijiyay', labelEn: 'Payment confirmed', icon: '✔️' },
  { statuses: ['ordered'], labelSo: 'Alaab la iibsaday', labelEn: 'Product purchased', icon: '🛒' },
  { statuses: ['supplier_preparing'], labelSo: 'Dareyno u diyaarinayaa', labelEn: 'Supplier preparing', icon: '📦' },
  { statuses: ['inspection'], labelSo: 'Baaritaan', labelEn: 'Inspection', icon: '🔍' },
  { statuses: ['shipped'], labelSo: 'La diray', labelEn: 'Shipped', icon: '🚢' },
  { statuses: ['in_transit'], labelSo: 'Socda', labelEn: 'In transit', icon: '✈️' },
  { statuses: ['arrived'], labelSo: 'La gaadhay', labelEn: 'Arrived', icon: '🏪' },
  { statuses: ['customs'], labelSo: 'Kastam', labelEn: 'Customs', icon: '🛃' },
  { statuses: ['out_for_delivery'], labelSo: 'Gaadhsiinta', labelEn: 'Out for delivery', icon: '🚚' },
  { statuses: ['delivered'], labelSo: 'La gaarsiyay', labelEn: 'Delivered', icon: '🏠' },
];

const STATUS_ORDER: string[] = ORDER_STEPS.flatMap((s) => s.statuses);

function getStepIndex(status: string): number {
  return STATUS_ORDER.indexOf(status);
}

function TrackingTimeline({ status }: { status: string }) {
  const isCancelledOrRejected = ['cancelled', 'cancellation_requested', 'rejected'].includes(status);

  if (isCancelledOrRejected) {
    return (
      <div className="mb-6">
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-100 dark:bg-red-950/30 border border-red-300 dark:border-red-700 text-red-700 dark:text-red-400 text-sm font-semibold">
          <XCircle className="h-4 w-4" />
          {status === 'rejected' ? 'Quote Rejected' : status === 'cancellation_requested' ? 'Cancellation Requested' : 'Order Cancelled'}
        </span>
      </div>
    );
  }

  const currentIdx = getStepIndex(status);

  return (
    <div className="mb-6 overflow-x-auto">
      <div className="flex items-start gap-0 min-w-max">
        {ORDER_STEPS.map((step, i) => {
          const stepIdx = getStepIndex(step.statuses[0]);
          const isCompleted = stepIdx < currentIdx;
          const isCurrent = step.statuses.includes(status);

          return (
            <div key={i} className="flex items-center">
              <div className="flex flex-col items-center gap-1.5 w-20">
                <div
                  className={`h-9 w-9 rounded-full flex items-center justify-center text-sm border-2 transition-all ${
                    isCompleted
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : isCurrent
                      ? 'bg-primary border-primary text-primary-foreground ring-4 ring-primary/20'
                      : 'bg-background border-border text-muted-foreground'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <span>{step.icon}</span>}
                </div>
                <div className="text-center">
                  <p className={`text-[10px] leading-tight font-medium ${isCurrent ? 'text-primary' : isCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                    {step.labelEn}
                  </p>
                  <p className="text-[9px] leading-tight text-muted-foreground">{step.labelSo}</p>
                </div>
              </div>
              {i < ORDER_STEPS.length - 1 && (
                <div className={`h-0.5 w-6 mb-6 ${stepIdx < currentIdx ? 'bg-emerald-500' : 'bg-border'}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Rounding helper ──────────────────────────────────────────────────────────

function applyRounding(value: number, rule?: string | null): number {
  switch (rule) {
    case "nearest_100": return Math.round(value / 100) * 100;
    case "nearest_1000": return Math.round(value / 1000) * 1000;
    case "up_100": return Math.ceil(value / 100) * 100;
    case "up_1000": return Math.ceil(value / 1000) * 1000;
    default: return value;
  }
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function OrderDetail() {
  const { id } = useParams();
  const orderId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // UI state
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const paymentSectionRef = useRef<HTMLDivElement>(null);

  // Quotation confirmation dialogs
  const [showAcceptDialog, setShowAcceptDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  // Cancellation state
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [cancelNote, setCancelNote] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  // Payment form state
  const [currency, setCurrency] = useState<"USD" | "SLS">("USD");
  const [paymentMethod, setPaymentMethod] = useState<"private_zaad" | "business_zaad">("private_zaad");
  const [paymentTx, setPaymentTx] = useState("");
  const [amountSent, setAmountSent] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [senderName, setSenderName] = useState("");
  const [paymentDateStr, setPaymentDateStr] = useState("");
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [recipientConfirmed, setRecipientConfirmed] = useState(false);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const paymentFileRef = useRef<HTMLInputElement>(null);

  // ─── Queries ────────────────────────────────────────────────────────────────

  const { data: order, isLoading: isOrderLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const { data: messages = [] } = useListOrderMessages(orderId, {
    query: { enabled: !!orderId, queryKey: getListOrderMessagesQueryKey(orderId) },
  });

  const { data: paymentSettings } = useGetPublicPaymentSettings();

  const sendMsgMutation = useSendOrderMessage();
  const acceptQuotation = useAcceptQuotation();
  const rejectQuotation = useRejectQuotation();
  const submitPayment = useSubmitPayment();
  const requestUploadUrl = useRequestUploadUrl();
  const cancelOrder = useCancelOrder();

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Loading / not found ───────────────────────────────────────────────────

  if (isOrderLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return <div className="text-center py-12 text-muted-foreground">Order not found.</div>;
  }

  // ─── Derived state ─────────────────────────────────────────────────────────

  // Cancellation rules
  const isCancelled = order?.status === "cancelled" || order?.status === "cancellation_requested";
  const canCancelDirect = !isCancelled && ["pending_review", "info_requested", "quoted", "accepted"].includes(order?.status ?? "");
  const canCancelRequest = !isCancelled && ["payment_submitted", "partial_payment"].includes(order?.status ?? "");
  const cancelLocked = !isCancelled && !canCancelDirect && !canCancelRequest && !["cancelled", "cancellation_requested"].includes(order?.status ?? "");

  const quotationAccepted =
    order.status === "accepted" ||
    order.status === "payment_submitted" ||
    order.status === "partial_payment" ||
    order.status === "payment_verified" ||
    order.status === "ordered" ||
    order.status === "shipped" ||
    order.status === "delivered";

  const quotationRejected = order.status === "rejected";
  const showQuotationCard = order.quotation != null;
  const showPaymentSection = quotationAccepted;
  const canSubmitPayment = order.status === "accepted" || order.status === "partial_payment";

  // Payment settings helpers
  const s = paymentSettings as PublicPaymentSettings | undefined;
  const privateMethod = s?.privateZaad;
  const businessMethod = s?.businessZaad;
  const showBusiness = businessMethod?.enabled ?? false;

  // SLS conversion
  const quotationTotal = order.quotation ? Number(order.quotation.totalPrice) : 0;
  const slsExact = s?.usdToSlsRate
    ? quotationTotal * s.usdToSlsRate + (s.exchangeFee ?? 0)
    : null;
  const slsRounded = slsExact != null ? applyRounding(slsExact, s?.roundingRule) : null;

  // Which ZAAD method object to show
  const activeMethod = paymentMethod === "business_zaad" ? businessMethod : privateMethod;
  const activeUssdCode = currency === "SLS" ? activeMethod?.slsCode : activeMethod?.usdCode;

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const invalidateOrder = () =>
    queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });

  const handleAcceptConfirm = async () => {
    setIsAccepting(true);
    setShowAcceptDialog(false);
    try {
      await acceptQuotation.mutateAsync({ id: orderId });
      toast.success("Quotation accepted successfully.");
      invalidateOrder();
      setTimeout(() => {
        paymentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 300);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || "Failed to accept quotation");
    } finally {
      setIsAccepting(false);
    }
  };

  const handleRejectConfirm = async () => {
    setIsRejecting(true);
    setShowRejectDialog(false);
    try {
      await rejectQuotation.mutateAsync({ id: orderId });
      toast.success("Quotation rejected. The admin has been notified.");
      invalidateOrder();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || "Failed to reject quotation");
    } finally {
      setIsRejecting(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setIsSending(true);
    try {
      await sendMsgMutation.mutateAsync({ id: orderId, data: { content: message } });
      setMessage("");
      queryClient.invalidateQueries({ queryKey: getListOrderMessagesQueryKey(orderId) });
    } catch {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelReason) { toast.error("Please select a reason"); return; }
    setIsCancelling(true);
    setShowCancelDialog(false);
    try {
      await cancelOrder.mutateAsync({
        id: orderId,
        data: { reason: cancelReason as any, note: cancelNote || undefined },
      });
      toast.success("Order cancelled successfully.");
      invalidateOrder();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || "Failed to cancel order");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTx.trim() || !paymentFile || !amountSent || !senderPhone.trim() || !senderName.trim() || !paymentDateStr) {
      toast.error("Please fill in all payment fields");
      return;
    }
    if (!recipientConfirmed) {
      toast.error("Please confirm the recipient name before submitting");
      return;
    }

    setIsSubmittingPayment(true);
    try {
      const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
        data: { name: paymentFile.name, size: paymentFile.size, contentType: paymentFile.type },
      });
      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": paymentFile.type },
        body: paymentFile,
      });
      if (!uploadRes.ok) throw new Error("File upload failed");

      await submitPayment.mutateAsync({
        id: orderId,
        data: {
          currency,
          paymentMethod,
          transactionId: paymentTx,
          screenshotPath: objectPath,
          amountSent: Number(amountSent),
          senderPhone,
          senderName,
          paymentDate: new Date(paymentDateStr).toISOString(),
          recipientConfirmed: true,
        },
      });

      toast.success("Payment submitted. The admin will verify it shortly.");
      invalidateOrder();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || err?.message || "Failed to submit payment");
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 block"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              Order #{order.id.toString().padStart(5, "0")}
              <StatusBadge status={order.status} className="text-sm" />
            </h1>
            <p className="text-muted-foreground mt-1">
              Submitted {format(new Date(order.createdAt), "MMMM d, yyyy")}
            </p>
          </div>
        </div>
      </div>

      {/* Tracking Timeline */}
      <TrackingTimeline status={order.status} />

      <div className="grid lg:grid-cols-3 gap-8">
        {/* ── Main column ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Product details */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4 border-b">
              <CardTitle>Product Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                <Row label="Platform"><PlatformBadge platform={order.platform} /></Row>
                <Row label="Quantity"><span className="font-semibold">{order.quantity}</span></Row>
                {order.productName && <Row label="Product">{order.productName}</Row>}
                {(order.color || order.size) && (
                  <Row label="Variant">{[order.color, order.size].filter(Boolean).join(" / ")}</Row>
                )}
                {order.model && <Row label="Model">{order.model}</Row>}
                {order.customerNotes && (
                  <div className="sm:col-span-2">
                    <p className="text-muted-foreground mb-1">Notes</p>
                    <p className="bg-muted/40 rounded-md p-3 text-sm leading-relaxed border">
                      {order.customerNotes}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Screenshots */}
          {order.images.length > 0 && (
            <Card className="shadow-sm">
              <CardHeader className="pb-4 border-b">
                <CardTitle>
                  Screenshots{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    ({order.images.length})
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {order.images.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-square rounded-lg overflow-hidden border group cursor-zoom-in"
                    >
                      <ProtectedImage
                        objectPath={img.objectPath}
                        alt="Product screenshot"
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        onClick={(blobUrl) => setSelectedImage(blobUrl)}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
                        <ZoomIn className="text-white h-5 w-5" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Status callout — waiting for quote */}
          {!order.quotation && (
            <div className="flex items-start gap-3 bg-muted/50 border rounded-xl p-5">
              <Clock className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm">Waiting for quotation</p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Our team is reviewing your order. We'll send you a quotation shortly.
                </p>
              </div>
            </div>
          )}

          {/* Quotation card */}
          {showQuotationCard && order.quotation && (
            <Card
              className={
                quotationAccepted
                  ? "border-emerald-500/50 shadow-md"
                  : quotationRejected
                  ? "border-destructive/30"
                  : "border-primary/30 shadow-md"
              }
            >
              <CardHeader
                className={`border-b ${
                  quotationAccepted
                    ? "bg-emerald-50/60 dark:bg-emerald-950/10"
                    : quotationRejected
                    ? "bg-red-50/40 dark:bg-red-950/10"
                    : "bg-primary/5"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {quotationAccepted && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                      {quotationRejected && <XCircle className="h-5 w-5 text-destructive" />}
                      Quotation
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {order.status === "quoted" && "Review the pricing below and accept or reject."}
                      {quotationAccepted &&
                        `Accepted${
                          order.quotation.acceptedAt
                            ? " on " + format(new Date(order.quotation.acceptedAt), "MMMM d, yyyy 'at' HH:mm")
                            : ""
                        }`}
                      {quotationRejected && "You rejected this quotation."}
                    </CardDescription>
                  </div>
                  {quotationAccepted && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 rounded-full px-2.5 py-1 shrink-0">
                      <Lock className="h-3 w-3" /> Locked
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                <div className="space-y-3 max-w-sm">
                  <PriceRow label="Product Cost" value={Number(order.quotation.productPrice)} />
                  <PriceRow label="Int'l Shipping" value={Number(order.quotation.shippingEstimate)} />
                  <PriceRow label="Service Fee" value={Number(order.quotation.serviceFee)} />
                  <PriceRow label="Local Delivery" value={Number(order.quotation.localDelivery)} />
                  {Number(order.quotation.otherCharges ?? 0) > 0 && (
                    <PriceRow label="Other Charges" value={Number(order.quotation.otherCharges!)} />
                  )}
                  <div className="border-t pt-3 flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-primary">{formatMoney(Number(order.quotation.totalPrice))}</span>
                  </div>
                  {order.quotation.notes && (
                    <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2 border mt-2">
                      Note: {order.quotation.notes}
                    </p>
                  )}
                </div>

                {/* Action buttons — only when status is "quoted" */}
                {order.status === "quoted" && (
                  <div className="flex gap-3 mt-6 pt-4 border-t">
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white h-11"
                      disabled={isAccepting || isRejecting}
                      onClick={() => setShowAcceptDialog(true)}
                    >
                      {isAccepting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                      {isAccepting ? "Accepting…" : "Accept Quote"}
                    </Button>
                    <Button
                      variant="outline"
                      className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      disabled={isAccepting || isRejecting}
                      onClick={() => setShowRejectDialog(true)}
                    >
                      {isRejecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                      {isRejecting ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>
                )}

                {quotationAccepted && (
                  <div className="mt-6 pt-4 border-t">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      <span className="font-semibold">Quotation Accepted</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Prices are locked. Proceed to payment below.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── Payment section ── */}
          {showPaymentSection && (
            <div ref={paymentSectionRef}>
              <Card
                className={
                  order.payment?.status === "confirmed"
                    ? "border-emerald-500/40"
                    : order.payment?.status === "rejected"
                    ? "border-destructive/40"
                    : order.payment?.status === "partial"
                    ? "border-amber-500/40"
                    : "border-primary/30 shadow-md"
                }
              >
                <CardHeader
                  className={`border-b ${
                    order.payment?.status === "confirmed"
                      ? "bg-emerald-50/50 dark:bg-emerald-950/10"
                      : order.payment?.status === "partial"
                      ? "bg-amber-50/50 dark:bg-amber-950/10"
                      : order.payment?.status === "rejected"
                      ? "bg-red-50/50 dark:bg-red-950/10"
                      : "bg-muted/30"
                  }`}
                >
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    Payment
                  </CardTitle>
                  <CardDescription>
                    {canSubmitPayment && !order.payment &&
                      "Choose how you'd like to pay and submit your proof of payment."}
                    {order.payment?.status === "pending" && "Your payment is being reviewed."}
                    {order.payment?.status === "under_review" && "Your payment is under review by our team."}
                    {order.payment?.status === "confirmed" && "Payment confirmed — your order is being processed."}
                    {order.payment?.status === "partial" && `Partial payment received. Remaining balance: ${formatMoney(Number(order.payment.remainingBalance ?? 0))}`}
                    {order.payment?.status === "rejected" && "Your payment was rejected. Please resubmit with correct details."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-6">
                  {/* Existing payment result states */}
                  {order.payment?.status === "confirmed" && (
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">Payment Confirmed</p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {order.payment.currency} · TX: <span className="font-mono">{order.payment.transactionId}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Your order is now being processed.</p>
                      </div>
                    </div>
                  )}

                  {order.payment?.status === "partial" && (
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                          <AlertTriangle className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-amber-700 dark:text-amber-400">Partial Payment Received</p>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            Amount received: {order.payment.currency} {Number(order.payment.amountSent ?? 0).toLocaleString()}
                          </p>
                          <p className="text-sm font-medium mt-1">
                            Remaining balance: {formatMoney(Number(order.payment.remainingBalance ?? 0))}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Please contact us via the message thread to arrange the remaining payment.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {(order.payment?.status === "pending" || order.payment?.status === "under_review") && (
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                        <Clock className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium">Payment under review</p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {order.payment.currency} payment · TX:{" "}
                          <span className="font-mono font-medium">{order.payment.transactionId}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Submitted {format(new Date(order.payment.createdAt), "MMM d 'at' HH:mm")}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Show payment form when no payment yet, or when last was rejected */}
                  {canSubmitPayment && (!order.payment || order.payment.status === "rejected") && (
                    <form onSubmit={handleSubmitPayment} className="space-y-6">
                      {order.payment?.status === "rejected" && (
                        <div className="flex items-start gap-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                          <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-sm text-destructive">Previous payment rejected</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Please resubmit with the correct transaction details.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* ── Step 1: Currency choice ── */}
                      <div className="space-y-3">
                        <p className="font-semibold text-sm">
                          Dooro lacagta aad ku bixinayso
                          <span className="ml-2 font-normal text-muted-foreground">
                            (Choose how you want to pay)
                          </span>
                        </p>
                        <RadioGroup
                          value={currency}
                          onValueChange={(v) => setCurrency(v as "USD" | "SLS")}
                          className="grid grid-cols-2 gap-3"
                        >
                          <label
                            htmlFor="curr-usd"
                            className={`flex items-center gap-3 border rounded-lg p-3 cursor-pointer transition-colors ${
                              currency === "USD"
                                ? "border-primary bg-primary/5"
                                : "hover:bg-muted/50"
                            }`}
                          >
                            <RadioGroupItem value="USD" id="curr-usd" />
                            <div>
                              <p className="font-medium text-sm">Ku bixi Dollar</p>
                              <p className="text-xs text-muted-foreground">Pay in USD</p>
                            </div>
                          </label>
                          <label
                            htmlFor="curr-sls"
                            className={`flex items-center gap-3 border rounded-lg p-3 cursor-pointer transition-colors ${
                              currency === "SLS"
                                ? "border-primary bg-primary/5"
                                : "hover:bg-muted/50"
                            }`}
                          >
                            <RadioGroupItem value="SLS" id="curr-sls" />
                            <div>
                              <p className="font-medium text-sm">Ku bixi SLS</p>
                              <p className="text-xs text-muted-foreground">Pay in Somaliland Shilling</p>
                            </div>
                          </label>
                        </RadioGroup>
                      </div>

                      {/* ── Step 2: Method (if business enabled) ── */}
                      {showBusiness && (
                        <div className="space-y-3">
                          <p className="font-semibold text-sm">Payment Account</p>
                          <RadioGroup
                            value={paymentMethod}
                            onValueChange={(v) => setPaymentMethod(v as "private_zaad" | "business_zaad")}
                            className="grid grid-cols-2 gap-3"
                          >
                            <label
                              htmlFor="method-private"
                              className={`flex items-center gap-3 border rounded-lg p-3 cursor-pointer transition-colors ${
                                paymentMethod === "private_zaad"
                                  ? "border-primary bg-primary/5"
                                  : "hover:bg-muted/50"
                              }`}
                            >
                              <RadioGroupItem value="private_zaad" id="method-private" />
                              <div className="flex items-center gap-2">
                                <Smartphone className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium">Private ZAAD</span>
                              </div>
                            </label>
                            <label
                              htmlFor="method-business"
                              className={`flex items-center gap-3 border rounded-lg p-3 cursor-pointer transition-colors ${
                                paymentMethod === "business_zaad"
                                  ? "border-primary bg-primary/5"
                                  : "hover:bg-muted/50"
                              }`}
                            >
                              <RadioGroupItem value="business_zaad" id="method-business" />
                              <div className="flex items-center gap-2">
                                <BadgeDollarSign className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium">Business ZAAD</span>
                              </div>
                            </label>
                          </RadioGroup>
                        </div>
                      )}

                      {/* ── Instructions & amount box ── */}
                      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4 space-y-3">
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0" />
                          <p className="font-semibold text-sm text-amber-800 dark:text-amber-300">
                            Payment Instructions
                          </p>
                        </div>

                        <div className="text-sm space-y-1.5">
                          {activeMethod?.name && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Recipient</span>
                              <span className="font-semibold">{activeMethod.name}</span>
                            </div>
                          )}
                          {activeMethod?.number && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">ZAAD Number</span>
                              <span className="font-mono font-semibold">{activeMethod.number}</span>
                            </div>
                          )}
                          {activeUssdCode && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Dial</span>
                              <span className="font-mono font-bold text-amber-800 dark:text-amber-300">
                                {activeUssdCode}
                              </span>
                            </div>
                          )}
                          {!activeUssdCode && currency === "SLS" && (
                            <p className="text-xs text-amber-700 dark:text-amber-400 italic">
                              SLS USSD code not yet configured. Contact us for the dial code.
                            </p>
                          )}
                        </div>

                        {/* Amount to pay */}
                        <div className="border-t border-amber-200 dark:border-amber-700 pt-3">
                          {currency === "USD" ? (
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Amount to send</span>
                              <span className="text-xl font-bold text-amber-800 dark:text-amber-200">
                                {formatMoney(quotationTotal)}
                              </span>
                            </div>
                          ) : slsRounded != null ? (
                            <div className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">
                                  {formatMoney(quotationTotal)} × {(s?.usdToSlsRate ?? 0).toLocaleString()} SLS/USD
                                  {(s?.exchangeFee ?? 0) > 0 && ` + ${s?.exchangeFee?.toLocaleString()} SLS`}
                                </span>
                                <span className="font-mono">{slsExact?.toLocaleString()} SLS</span>
                              </div>
                              {slsRounded !== slsExact && (
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-muted-foreground">Payable (rounded)</span>
                                  <span className="text-xl font-bold text-amber-800 dark:text-amber-200">
                                    {slsRounded.toLocaleString()} SLS
                                  </span>
                                </div>
                              )}
                              {slsRounded === slsExact && (
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-muted-foreground">Amount to send</span>
                                  <span className="text-xl font-bold text-amber-800 dark:text-amber-200">
                                    {slsRounded.toLocaleString()} SLS
                                  </span>
                                </div>
                              )}
                              <p className="text-xs text-amber-700 dark:text-amber-400 italic mt-1">
                                Exchange rates may change. Pay only the exact amount shown in the app.
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-amber-700 dark:text-amber-400 italic">
                              Exchange rate not set. Contact us for the SLS amount.
                            </p>
                          )}
                        </div>

                        {s?.instructionsEn && (
                          <p className="text-xs text-muted-foreground border-t border-amber-200 dark:border-amber-700 pt-2 mt-2">
                            {s.instructionsEn}
                          </p>
                        )}
                        {s?.instructionsSo && (
                          <p className="text-xs text-muted-foreground">
                            {s.instructionsSo}
                          </p>
                        )}
                      </div>

                      {/* ── Other payment methods (coming soon) ── */}
                      <div className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 p-4 space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Other Payment Methods</p>
                        <div className="flex gap-3">
                          {[
                            { name: "Mastercard", icon: "💳", color: "text-red-600" },
                            { name: "Visa",       icon: "💳", color: "text-blue-700" },
                          ].map(m => (
                            <div key={m.name} className="flex-1 flex items-center gap-2 rounded-md border bg-background/60 px-3 py-2 opacity-50 cursor-not-allowed">
                              <span className={`text-base ${m.color}`}>{m.icon}</span>
                              <span className="text-xs font-semibold">{m.name}</span>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Card payments are coming soon. Currently, ZAAD mobile money is the only accepted method.
                          <br />
                          <span className="font-medium text-foreground/70">Kaarka bangiga waa la soo shidi doonaa dhawaan.</span>
                        </p>
                      </div>

                      {/* ── Payment proof fields ── */}
                      <div className="space-y-4">
                        <p className="font-semibold text-sm border-b pb-2">Payment Proof</p>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label>ZAAD Transaction ID <span className="text-destructive">*</span></Label>
                            <Input
                              placeholder="e.g. 123456789"
                              value={paymentTx}
                              onChange={(e) => setPaymentTx(e.target.value)}
                              required
                              className="font-mono"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>
                              Amount Sent ({currency}){" "}
                              <span className="text-destructive">*</span>
                            </Label>
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              placeholder={currency === "USD" ? "e.g. 32.50" : "e.g. 341250"}
                              value={amountSent}
                              onChange={(e) => setAmountSent(e.target.value)}
                              required
                              className="font-mono"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Your Name <span className="text-destructive">*</span></Label>
                            <Input
                              placeholder="Name on your ZAAD account"
                              value={senderName}
                              onChange={(e) => setSenderName(e.target.value)}
                              required
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Your ZAAD Phone Number <span className="text-destructive">*</span></Label>
                            <Input
                              placeholder="e.g. 63XXXXXXX"
                              value={senderPhone}
                              onChange={(e) => setSenderPhone(e.target.value)}
                              required
                              className="font-mono"
                            />
                          </div>
                          <div className="space-y-1.5 sm:col-span-2">
                            <Label>Date & Time of Payment <span className="text-destructive">*</span></Label>
                            <Input
                              type="datetime-local"
                              value={paymentDateStr}
                              onChange={(e) => setPaymentDateStr(e.target.value)}
                              required
                            />
                          </div>
                        </div>

                        {/* Screenshot upload */}
                        <div className="space-y-1.5">
                          <Label>Payment Screenshot <span className="text-destructive">*</span></Label>
                          <button
                            type="button"
                            onClick={() => paymentFileRef.current?.click()}
                            className="w-full border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-2 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
                          >
                            <UploadCloud className="h-7 w-7 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">
                              {paymentFile ? (
                                <span className="text-foreground font-medium">{paymentFile.name}</span>
                              ) : (
                                "Click to select screenshot"
                              )}
                            </span>
                          </button>
                          <input
                            type="file"
                            ref={paymentFileRef}
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => setPaymentFile(e.target.files?.[0] || null)}
                          />
                        </div>

                        {/* Recipient confirmation */}
                        <div className={`flex items-start gap-3 rounded-lg border p-4 ${
                          recipientConfirmed
                            ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700"
                            : "bg-muted/30"
                        }`}>
                          <Checkbox
                            id="confirm-recipient"
                            checked={recipientConfirmed}
                            onCheckedChange={(v) => setRecipientConfirmed(!!v)}
                            className="mt-0.5"
                          />
                          <label htmlFor="confirm-recipient" className="text-sm cursor-pointer leading-relaxed">
                            I have checked that the recipient name is{" "}
                            <strong>{activeMethod?.name || "Cabdirisaaq Maxamed Caadur"}</strong>.
                          </label>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        className="w-full h-11"
                        disabled={
                          isSubmittingPayment ||
                          !paymentTx.trim() ||
                          !paymentFile ||
                          !amountSent ||
                          !senderPhone.trim() ||
                          !senderName.trim() ||
                          !paymentDateStr ||
                          !recipientConfirmed
                        }
                      >
                        {isSubmittingPayment ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <DollarSign className="mr-2 h-4 w-4" />
                        )}
                        {isSubmittingPayment ? "Submitting…" : "Submit Payment Proof"}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── Cancellation banner ── */}
          {isCancelled && (
            <div className={`rounded-xl border p-5 flex items-start gap-4 ${
              order.status === "cancellation_requested"
                ? "bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800"
                : "bg-red-50/60 dark:bg-red-950/20 border-red-200 dark:border-red-800"
            }`}>
              <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                <Ban className="h-5 w-5 text-destructive" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-destructive">
                  {order.status === "cancellation_requested"
                    ? "Cancellation Requested"
                    : "Order Cancelled — Waa la joojiyey"}
                </p>
                {order.status === "cancellation_requested" && (
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Your cancellation request is under review by our team.
                  </p>
                )}
                {(order as any).cancellationReason && (
                  <p className="text-sm mt-1">
                    <span className="text-muted-foreground">Reason: </span>
                    {(order as any).cancellationReason}
                  </p>
                )}
                {(order as any).cancellationNote && (
                  <p className="text-sm text-muted-foreground mt-0.5 italic">
                    "{(order as any).cancellationNote}"
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ── Cancel Order button ── */}
          {(canCancelDirect || canCancelRequest) && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {canCancelRequest
                      ? "Payment already submitted — this will create a cancellation request for admin review."
                      : "Changed your mind?"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground shrink-0"
                  onClick={() => { setCancelReason(""); setCancelNote(""); setShowCancelDialog(true); }}
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Ban className="mr-2 h-4 w-4" />
                  )}
                  {canCancelRequest ? "Request Cancellation" : "Cancel Order — Jooji Dalabka"}
                </Button>
              </div>
            </div>
          )}

          {/* Cannot cancel — locked */}
          {cancelLocked && (
            <div className="border-t pt-4">
              <p className="text-sm text-muted-foreground text-center">
                This order can no longer be cancelled automatically.{" "}
                <span className="font-medium">Please contact support.</span>
              </p>
            </div>
          )}
        </div>

        {/* ── Right column: agent info & message thread ── */}
        <div className="lg:col-span-1 space-y-4">
          {/* Agent card */}
          {order.agent && (
            <Card className="border-violet-200 bg-violet-50/40">
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-violet-100 flex items-center justify-center shrink-0">
                    <UserCheck className="h-5 w-5 text-violet-600" />
                  </div>
                  <div>
                    <p className="text-xs text-violet-600 font-medium">Your Assigned Agent</p>
                    <p className="font-semibold text-sm">{order.agent.name || "Dalbo Agent"}</p>
                    {order.agent.phone && (
                      <p className="text-xs text-muted-foreground">{order.agent.phone}</p>
                    )}
                  </div>
                </div>
                {order.agent.phone && (
                  <a href={`tel:${order.agent.phone}`}>
                    <Button size="sm" variant="outline" className="gap-1.5 border-violet-300 text-violet-700 shrink-0">
                      <Phone className="h-3.5 w-3.5" />
                      Call
                    </Button>
                  </a>
                )}
              </CardContent>
            </Card>
          )}

          {/* Messages card */}
          <Card className="flex flex-col sticky top-20" style={{ height: order.agent ? 480 : 580 }}>
            <CardHeader className="py-4 border-b shrink-0">
              <CardTitle className="text-base">Messages</CardTitle>
              <p className="text-xs text-muted-foreground">
                {messages.length} message{messages.length !== 1 ? "s" : ""}
              </p>
            </CardHeader>

            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                  <div className="bg-secondary p-3 rounded-full mb-3">
                    <ImageIcon className="h-6 w-6 opacity-50" />
                  </div>
                  <p className="text-sm">No messages yet</p>
                </div>
              )}
              {messages.map((msg: OrderMessage) => {
                const isMe = msg.senderId === user?.id;
                const isAdmin = msg.senderRole === "admin";
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    <p className="text-[10px] text-muted-foreground mb-1 px-1">
                      {isAdmin ? "Dalbo iyo Faa'iido Staff" : t("messages.you").so} ·{" "}
                      {format(new Date(msg.createdAt), "MMM d, HH:mm")}
                    </p>
                    <div
                      className={`px-3 py-2 rounded-2xl max-w-[88%] text-sm leading-relaxed ${
                        isMe
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-muted text-foreground rounded-tl-sm"
                      }`}
                    >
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
                  placeholder="Type a message…"
                  className="min-h-[40px] h-[40px] resize-none py-2 text-sm"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                />
                <Button type="submit" size="icon" disabled={isSending || !message.trim()}>
                  {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </Card>
        </div>
      </div>

      {/* ── Confirmation: Accept ── */}
      <AlertDialog open={showAcceptDialog} onOpenChange={setShowAcceptDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Accept this quotation?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>You're about to accept the following quotation:</p>
                {order.quotation && (
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Product Cost</span>
                      <span>{formatMoney(Number(order.quotation.productPrice))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Int'l Shipping</span>
                      <span>{formatMoney(Number(order.quotation.shippingEstimate))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Service Fee</span>
                      <span>{formatMoney(Number(order.quotation.serviceFee))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Local Delivery</span>
                      <span>{formatMoney(Number(order.quotation.localDelivery))}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-bold">
                      <span>Total</span>
                      <span className="text-emerald-600">{formatMoney(Number(order.quotation.totalPrice))}</span>
                    </div>
                  </div>
                )}
                <p className="text-sm">
                  After accepting, you'll be asked to submit your ZAAD payment.{" "}
                  <strong>Prices will be locked.</strong>
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-emerald-600 hover:bg-emerald-700" onClick={handleAcceptConfirm}>
              Yes, Accept Quotation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Confirmation: Reject ── */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              Reject this quotation?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will notify the admin that you've rejected the quote. They may reach out to discuss a revised offer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={handleRejectConfirm}>
              Yes, Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Cancel Order dialog ── */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Ban className="h-5 w-5 text-destructive" />
              Cancel this order?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 mt-2">
                <p>
                  Ma hubtaa inaad joojinayso dalabkan?{" "}
                  <span className="text-foreground">Are you sure you want to cancel this order? This action cannot be undone.</span>
                </p>
                {canCancelRequest && (
                  <p className="text-sm bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700 rounded-lg p-3 text-amber-800 dark:text-amber-300">
                    Since you've already submitted a payment, this will create a cancellation <strong>request</strong> for admin review — it won't cancel immediately.
                  </p>
                )}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Reason <span className="text-destructive">*</span></p>
                  <div className="space-y-1.5">
                    {CANCELLATION_REASONS.map((r) => (
                      <label
                        key={r}
                        className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors text-sm ${
                          cancelReason === r
                            ? "border-destructive bg-red-50/60 dark:bg-red-950/20"
                            : "hover:bg-muted/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="cancel-reason"
                          value={r}
                          checked={cancelReason === r}
                          onChange={() => setCancelReason(r)}
                          className="accent-destructive"
                        />
                        {r}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Additional comment (optional)</label>
                  <Textarea
                    placeholder="Any other details you'd like to share…"
                    rows={2}
                    value={cancelNote}
                    onChange={(e) => setCancelNote(e.target.value)}
                    maxLength={500}
                    className="text-sm resize-none"
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Order</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={handleCancelConfirm}
              disabled={!cancelReason}
            >
              <Ban className="mr-2 h-4 w-4" />
              {canCancelRequest ? "Request Cancellation" : "Yes, Cancel Order"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Lightbox ── */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-4xl bg-black/95 border-none shadow-none p-2">
          {selectedImage && (
            <img src={selectedImage} alt="Full screenshot" className="w-full max-h-[88vh] object-contain rounded" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Small helpers ────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="font-medium text-right">{children}</span>
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm border-b pb-2 last:border-b-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{formatMoney(value)}</span>
    </div>
  );
}
