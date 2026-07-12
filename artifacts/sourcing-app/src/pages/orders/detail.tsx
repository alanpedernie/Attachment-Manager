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
  getListOrderMessagesQueryKey,
  type OrderMessage,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge, PlatformBadge, formatMoney } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Loader2,
  Send,
  CheckCircle2,
  XCircle,
  DollarSign,
  UploadCloud,
  Image as ImageIcon,
  Lock,
  ZoomIn,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { toast } from "sonner";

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

  // Confirmation dialogs
  const [showAcceptDialog, setShowAcceptDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  // Payment form state
  const [paymentTx, setPaymentTx] = useState("");
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const paymentFileRef = useRef<HTMLInputElement>(null);

  // ─── Queries ──────────────────────────────────────────────────────────────

  const { data: order, isLoading: isOrderLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const { data: messages = [] } = useListOrderMessages(orderId, {
    query: { enabled: !!orderId, queryKey: getListOrderMessagesQueryKey(orderId) },
  });

  const sendMsgMutation = useSendOrderMessage();
  const acceptQuotation = useAcceptQuotation();
  const rejectQuotation = useRejectQuotation();
  const submitPayment = useSubmitPayment();
  const requestUploadUrl = useRequestUploadUrl();

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Loading / not found ──────────────────────────────────────────────────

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

  // ─── Derived state ────────────────────────────────────────────────────────

  const quotationAccepted =
    order.status === "accepted" ||
    order.status === "payment_submitted" ||
    order.status === "payment_verified" ||
    order.status === "ordered" ||
    order.status === "shipped" ||
    order.status === "delivered";

  const quotationRejected = order.status === "rejected";
  const awaitingQuote = !order.quotation;
  const showQuotationCard =
    order.quotation != null ||
    order.status === "quoted" ||
    quotationAccepted ||
    quotationRejected;

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const invalidateOrder = () =>
    queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });

  const handleAcceptConfirm = async () => {
    setIsAccepting(true);
    setShowAcceptDialog(false);
    try {
      // ✅ FIX: pass orderId (the order's ID), not quotation's DB id
      await acceptQuotation.mutateAsync({ id: orderId });
      toast.success("Quotation accepted successfully.");
      invalidateOrder();
      // Scroll to payment section after a short delay for the UI to update
      setTimeout(() => {
        paymentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 300);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "Failed to accept quotation";
      toast.error(msg);
    } finally {
      setIsAccepting(false);
    }
  };

  const handleRejectConfirm = async () => {
    setIsRejecting(true);
    setShowRejectDialog(false);
    try {
      // ✅ FIX: pass orderId (the order's ID), not quotation's DB id
      await rejectQuotation.mutateAsync({ id: orderId });
      toast.success("Quotation rejected. The admin has been notified.");
      invalidateOrder();
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "Failed to reject quotation";
      toast.error(msg);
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

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTx.trim() || !paymentFile) {
      toast.error("Transaction ID and screenshot are required");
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
        data: { transactionId: paymentTx, screenshotPath: objectPath },
      });

      toast.success("Payment submitted. The admin will verify it shortly.");
      invalidateOrder();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit payment");
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 block"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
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

      <div className="grid lg:grid-cols-3 gap-8">
        {/* ── Left/Centre column ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Product details */}
          <Card className="shadow-sm">
            <CardHeader className="pb-4 border-b">
              <CardTitle>Product Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                <Row label="Platform">
                  <PlatformBadge platform={order.platform} />
                </Row>
                <Row label="Quantity">
                  <span className="font-semibold">{order.quantity}</span>
                </Row>
                {order.productName && (
                  <Row label="Product">{order.productName}</Row>
                )}
                {(order.color || order.size) && (
                  <Row label="Variant">
                    {[order.color, order.size].filter(Boolean).join(" / ")}
                  </Row>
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
                    <button
                      key={img.id}
                      type="button"
                      className="relative aspect-square rounded-lg overflow-hidden border group cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-primary"
                      onClick={() =>
                        setSelectedImage(`/api/storage/objects${img.objectPath}`)
                      }
                    >
                      <img
                        src={`/api/storage/objects${img.objectPath}`}
                        alt="Product screenshot"
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <ZoomIn className="text-white h-5 w-5" />
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Status callout when waiting for a quote ── */}
          {awaitingQuote && (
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

          {/* ── Quotation card ── */}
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
                      {quotationAccepted && (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      )}
                      {quotationRejected && (
                        <XCircle className="h-5 w-5 text-destructive" />
                      )}
                      Quotation
                    </CardTitle>
                    <CardDescription className="mt-0.5">
                      {order.status === "quoted" &&
                        "Review the pricing below and accept or reject."}
                      {quotationAccepted &&
                        `Accepted${
                          (order.quotation as any).acceptedAt
                            ? " on " +
                              format(
                                new Date((order.quotation as any).acceptedAt),
                                "MMMM d, yyyy 'at' HH:mm"
                              )
                            : ""
                        }`}
                      {quotationRejected &&
                        "You rejected this quotation. Contact us if you'd like to reconsider."}
                    </CardDescription>
                  </div>

                  {/* Lock badge — shown when accepted */}
                  {quotationAccepted && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 rounded-full px-2.5 py-1 shrink-0">
                      <Lock className="h-3 w-3" /> Locked
                    </div>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-5">
                {/* Price breakdown */}
                <div className="space-y-3 max-w-sm">
                  <PriceRow label="Product Cost" value={Number(order.quotation.productPrice)} />
                  <PriceRow label="Int'l Shipping" value={Number(order.quotation.shippingEstimate)} />
                  <PriceRow label="Service Fee" value={Number(order.quotation.serviceFee)} />
                  <PriceRow label="Local Delivery" value={Number(order.quotation.localDelivery)} />
                  {Number(order.quotation.otherCharges ?? 0) > 0 && (
                    <PriceRow
                      label="Other Charges"
                      value={Number(order.quotation.otherCharges!)}
                    />
                  )}
                  <div className="border-t pt-3 flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-primary">
                      {formatMoney(Number(order.quotation.totalPrice))}
                    </span>
                  </div>
                  {order.quotation.notes && (
                    <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2 border mt-2">
                      Note: {order.quotation.notes}
                    </p>
                  )}
                </div>

                {/* ── Action buttons — only when status is "quoted" ── */}
                {order.status === "quoted" && (
                  <div className="flex gap-3 mt-6 pt-4 border-t">
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white h-11"
                      disabled={isAccepting || isRejecting}
                      onClick={() => setShowAcceptDialog(true)}
                    >
                      {isAccepting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      {isAccepting ? "Accepting…" : "Accept Quote"}
                    </Button>
                    <Button
                      variant="outline"
                      className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      disabled={isAccepting || isRejecting}
                      onClick={() => setShowRejectDialog(true)}
                    >
                      {isRejecting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="mr-2 h-4 w-4" />
                      )}
                      {isRejecting ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>
                )}

                {/* ── Accepted badge ── */}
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
          {quotationAccepted && (
            <div ref={paymentSectionRef}>
              <Card
                className={
                  order.payment?.status === "verified"
                    ? "border-emerald-500/40"
                    : order.payment?.status === "rejected"
                    ? "border-destructive/40"
                    : "border-primary/30 shadow-md"
                }
              >
                <CardHeader
                  className={`border-b ${
                    order.payment?.status === "verified"
                      ? "bg-emerald-50/50 dark:bg-emerald-950/10"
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
                    {!order.payment &&
                      `Send ${formatMoney(Number(order.quotation!.totalPrice))} via ZAAD to merchant number *880*123456#`}
                    {order.payment?.status === "pending" &&
                      "Your payment is being reviewed by our team."}
                    {order.payment?.status === "verified" &&
                      "Payment verified — your order is being processed."}
                    {order.payment?.status === "rejected" &&
                      "Your payment was rejected. Please resubmit with the correct transaction details."}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-6">
                  {/* No payment yet — show submission form */}
                  {!order.payment && (
                    <form onSubmit={handleSubmitPayment} className="space-y-5">
                      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4">
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                          ZAAD Payment Instructions
                        </p>
                        <ol className="text-sm text-amber-700 dark:text-amber-400 mt-2 space-y-1 list-decimal list-inside">
                          <li>
                            Send{" "}
                            <strong>
                              {formatMoney(Number(order.quotation!.totalPrice))}
                            </strong>{" "}
                            to merchant <strong>*880*123456#</strong>
                          </li>
                          <li>Screenshot your transaction confirmation</li>
                          <li>Enter the transaction ID and upload the screenshot below</li>
                        </ol>
                      </div>

                      <div>
                        <label className="text-sm font-medium block mb-1.5">
                          ZAAD Transaction ID
                        </label>
                        <Input
                          placeholder="e.g. 123456789"
                          value={paymentTx}
                          onChange={(e) => setPaymentTx(e.target.value)}
                          required
                          className="font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium block mb-1.5">
                          Payment Screenshot
                        </label>
                        <button
                          type="button"
                          onClick={() => paymentFileRef.current?.click()}
                          className="w-full border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-2 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <UploadCloud className="h-7 w-7 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {paymentFile ? (
                              <span className="text-foreground font-medium">
                                {paymentFile.name}
                              </span>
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

                      <Button
                        type="submit"
                        className="w-full h-11"
                        disabled={isSubmittingPayment || !paymentTx.trim() || !paymentFile}
                      >
                        {isSubmittingPayment ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <DollarSign className="mr-2 h-4 w-4" />
                        )}
                        {isSubmittingPayment ? "Submitting…" : "Submit Payment"}
                      </Button>
                    </form>
                  )}

                  {/* Payment submitted — pending review */}
                  {order.payment?.status === "pending" && (
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                        <Clock className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="font-medium">Payment under review</p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          Transaction ID:{" "}
                          <span className="font-mono font-medium">
                            {order.payment.transactionId}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Submitted {format(new Date(order.payment.createdAt), "MMM d 'at' HH:mm")}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Payment verified */}
                  {order.payment?.status === "verified" && (
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Payment Verified
                        </p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          Transaction ID:{" "}
                          <span className="font-mono font-medium">
                            {order.payment.transactionId}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Your order is now being processed.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Payment rejected */}
                  {order.payment?.status === "rejected" && (
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                          <XCircle className="h-5 w-5 text-destructive" />
                        </div>
                        <div>
                          <p className="font-semibold text-destructive">Payment Rejected</p>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            The submitted payment could not be verified. Please contact us or resubmit.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* ── Right column: message thread ── */}
        <div className="lg:col-span-1">
          <Card className="flex flex-col sticky top-20" style={{ height: 580 }}>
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
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                  >
                    <p className="text-[10px] text-muted-foreground mb-1 px-1">
                      {isAdmin ? "Sourcing Pro Staff" : "You"} ·{" "}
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
                <Button
                  type="submit"
                  size="icon"
                  disabled={isSending || !message.trim()}
                >
                  {isSending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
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
                      <span className="text-emerald-600">
                        {formatMoney(Number(order.quotation.totalPrice))}
                      </span>
                    </div>
                  </div>
                )}
                <p className="text-sm">
                  After accepting, you'll be asked to submit your ZAAD payment.
                  <strong> Prices will be locked.</strong>
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleAcceptConfirm}
            >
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
              This will notify the admin that you've rejected the quote. They may
              reach out to discuss a revised offer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={handleRejectConfirm}
            >
              Yes, Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── Lightbox ── */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-4xl bg-black/95 border-none shadow-none p-2">
          {selectedImage && (
            <img
              src={selectedImage}
              alt="Full screenshot"
              className="w-full max-h-[88vh] object-contain rounded"
            />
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
