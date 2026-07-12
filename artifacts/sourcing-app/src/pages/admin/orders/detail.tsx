import { useParams } from "wouter";
import { useState, useRef, useEffect } from "react";
import { 
  useAdminGetOrder, 
  getAdminGetOrderQueryKey,
  useAdminUpdateOrder,
  useCreateQuotation,
  useVerifyPayment,
  useRejectPayment,
  useSendOrderMessage,
  useListOrderMessages,
  getListOrderMessagesQueryKey,
  OrderMessage,
  AdminOrderDetail as AdminOrderDetailType
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { StatusBadge, PlatformBadge, formatMoney } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { 
  Loader2, Send, CheckCircle, XCircle, Search, Edit2, Check
} from "lucide-react";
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
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: order, isLoading: isOrderLoading } = useAdminGetOrder(orderId, {
    query: { 
      enabled: !!orderId && user?.role === "admin", 
      queryKey: getAdminGetOrderQueryKey(orderId) 
    }
  });

  const { data: messages = [] } = useListOrderMessages(orderId, {
    query: { enabled: !!orderId, queryKey: getListOrderMessagesQueryKey(orderId) }
  });

  const updateOrder = useAdminUpdateOrder();
  const createQuotation = useCreateQuotation();
  const verifyPayment = useVerifyPayment();
  const rejectPayment = useRejectPayment();
  const sendMsgMutation = useSendOrderMessage();

  const form = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationSchema),
    defaultValues: {
      productPrice: 0,
      shippingEstimate: 0,
      serviceFee: 0,
      localDelivery: 0,
      otherCharges: 0,
      notes: "",
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (order) {
      setInternalDetails({
        supplierName: order.supplierName || "",
        supplierLink: order.supplierLink || "",
        purchasedProductDetails: order.purchasedProductDetails || ""
      });
      
      // Auto-calculate service fee as 10% of product price by default
      const subscription = form.watch((value, { name }) => {
        if (name === 'productPrice' && !form.formState.dirtyFields.serviceFee) {
          const price = Number(value.productPrice) || 0;
          form.setValue('serviceFee', Number((price * 0.1).toFixed(2)));
        }
      });
      return () => subscription.unsubscribe();
    }
  }, [order, form]);

  if (!user || user.role !== "admin") return null;

  if (isOrderLoading) {
    return <div className="flex h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!order) return <div className="text-center py-12">Order not found</div>;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    setIsSending(true);
    try {
      await sendMsgMutation.mutateAsync({ id: orderId, data: { content: message } });
      setMessage("");
      queryClient.invalidateQueries({ queryKey: getListOrderMessagesQueryKey(orderId) });
      
      // If status is pending_review, moving it to info_requested when admin messages
      if (order.status === "pending_review") {
        await updateOrder.mutateAsync({ id: orderId, data: { status: "info_requested" } });
        queryClient.invalidateQueries({ queryKey: getAdminGetOrderQueryKey(orderId) });
      }
    } catch (err) {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveInternal = async () => {
    try {
      await updateOrder.mutateAsync({ 
        id: orderId, 
        data: internalDetails
      });
      setIsEditingInternal(false);
      toast.success("Internal details updated");
      queryClient.invalidateQueries({ queryKey: getAdminGetOrderQueryKey(orderId) });
    } catch (err) {
      toast.error("Failed to update internal details");
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      await updateOrder.mutateAsync({ id: orderId, data: { status: newStatus } });
      toast.success(`Status updated to ${newStatus}`);
      queryClient.invalidateQueries({ queryKey: getAdminGetOrderQueryKey(orderId) });
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const onSubmitQuotation = async (data: QuotationFormValues) => {
    const totalPrice = data.productPrice + data.shippingEstimate + data.serviceFee + data.localDelivery + (data.otherCharges || 0);
    try {
      await createQuotation.mutateAsync({
        id: orderId,
        data: {
          ...data,
          totalPrice
        }
      });
      toast.success("Quotation sent to customer");
      queryClient.invalidateQueries({ queryKey: getAdminGetOrderQueryKey(orderId) });
    } catch (err) {
      toast.error("Failed to create quotation");
    }
  };

  const handleVerifyPayment = async () => {
    try {
      await verifyPayment.mutateAsync({ id: orderId });
      toast.success("Payment verified. Order ready to process.");
      queryClient.invalidateQueries({ queryKey: getAdminGetOrderQueryKey(orderId) });
    } catch (err) {
      toast.error("Failed to verify payment");
    }
  };

  const currentTotal = Number(form.watch("productPrice")) + 
                      Number(form.watch("shippingEstimate")) + 
                      Number(form.watch("serviceFee")) + 
                      Number(form.watch("localDelivery")) + 
                      Number(form.watch("otherCharges") || 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold tracking-tight">Order #{order.id.toString().padStart(5, '0')}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-muted-foreground">Customer: {order.customerName} ({order.customerEmail})</p>
        </div>
        <div className="flex gap-2">
          {order.status === "payment_verified" && (
            <Button onClick={() => handleStatusChange("ordered")}>Mark as Ordered</Button>
          )}
          {order.status === "ordered" && (
            <Button onClick={() => handleStatusChange("shipped")}>Mark as Shipped</Button>
          )}
          {order.status === "shipped" && (
            <Button onClick={() => handleStatusChange("delivered")}>Mark as Delivered</Button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Col - Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid sm:grid-cols-2 gap-6">
            {/* Customer Details */}
            <Card>
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-base">Customer Request</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 text-sm space-y-3">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Platform</span>
                  <PlatformBadge platform={order.platform} className="scale-90 origin-right" />
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Quantity</span>
                  <span className="font-medium">{order.quantity}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium text-right max-w-[200px] truncate">{order.productName || "—"}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Color/Size</span>
                  <span className="font-medium text-right">{[order.color, order.size].filter(Boolean).join(" / ") || "—"}</span>
                </div>
                {order.customerNotes && (
                  <div>
                    <span className="text-muted-foreground block mb-1">Notes</span>
                    <p className="bg-secondary p-2 rounded text-xs">{order.customerNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Internal Sourcing Details */}
            <Card className="border-primary/20">
              <CardHeader className="pb-3 border-b bg-primary/5 flex flex-row items-center justify-between">
                <CardTitle className="text-base text-primary">Internal Sourcing (Hidden)</CardTitle>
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
                      <Input value={internalDetails.supplierName} onChange={e => setInternalDetails(p => ({...p, supplierName: e.target.value}))} className="h-8 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Supplier Link</label>
                      <Input value={internalDetails.supplierLink} onChange={e => setInternalDetails(p => ({...p, supplierLink: e.target.value}))} className="h-8 text-sm" />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Purchased Details</label>
                      <Textarea value={internalDetails.purchasedProductDetails} onChange={e => setInternalDetails(p => ({...p, purchasedProductDetails: e.target.value}))} className="h-16 text-sm resize-none" />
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
                      <span className="text-muted-foreground block text-xs">Actual Purchased Details</span>
                      <p className="font-medium text-xs mt-0.5">{order.purchasedProductDetails || "Not set"}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Screenshots</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {order.images.map((img) => (
                  <div 
                    key={img.id} 
                    className="relative aspect-square rounded-lg border group cursor-zoom-in"
                    onClick={() => setSelectedImage(`/api/storage${img.objectPath}`)}
                  >
                    <img src={`/api/storage${img.objectPath}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Search className="text-white h-6 w-6" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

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
                      <FormField control={form.control} name="productPrice" render={({field}) => (
                        <FormItem><FormLabel>Product Cost ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="shippingEstimate" render={({field}) => (
                        <FormItem><FormLabel>Int'l Shipping ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="serviceFee" render={({field}) => (
                        <FormItem><FormLabel>Service Fee ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="localDelivery" render={({field}) => (
                        <FormItem><FormLabel>Local Delivery ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="otherCharges" render={({field}) => (
                        <FormItem><FormLabel>Other Charges ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
                      )} />
                    </div>
                    <div className="border-t pt-4 mt-4 flex items-center justify-between">
                      <div className="text-lg">Total Quote: <strong className="text-emerald-600">{formatMoney(currentTotal)}</strong></div>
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
                <div className="grid grid-cols-2 gap-4 max-w-md mb-4">
                  <div className="text-muted-foreground">Product Price</div><div className="text-right font-medium">{formatMoney(order.quotation.productPrice)}</div>
                  <div className="text-muted-foreground">Shipping Estimate</div><div className="text-right font-medium">{formatMoney(order.quotation.shippingEstimate)}</div>
                  <div className="text-muted-foreground">Service Fee</div><div className="text-right font-medium">{formatMoney(order.quotation.serviceFee)}</div>
                  <div className="text-muted-foreground">Local Delivery</div><div className="text-right font-medium">{formatMoney(order.quotation.localDelivery)}</div>
                </div>
                <div className="border-t pt-3 flex justify-between max-w-md font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatMoney(order.quotation.totalPrice)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Verification */}
          {order.payment && order.payment.status === "pending" && (
            <Card className="border-amber-500/30">
              <CardHeader className="bg-amber-50 dark:bg-amber-950/20 border-b">
                <CardTitle>Verify Payment</CardTitle>
                <CardDescription>Customer submitted a ZAAD payment for {formatMoney(order.quotation?.totalPrice || 0)}</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex flex-col md:flex-row gap-6">
                <div 
                  className="w-full md:w-1/2 aspect-[4/3] rounded border bg-muted cursor-zoom-in relative overflow-hidden"
                  onClick={() => setSelectedImage(`/api/storage${order.payment!.screenshotPath}`)}
                >
                  <img src={`/api/storage${order.payment.screenshotPath}`} className="w-full h-full object-cover" />
                </div>
                <div className="w-full md:w-1/2 space-y-6">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Transaction ID</label>
                    <div className="text-xl font-mono mt-1 font-semibold">{order.payment.transactionId}</div>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={handleVerifyPayment} className="flex-1 bg-emerald-600 hover:bg-emerald-700"><CheckCircle className="mr-2 h-4 w-4"/> Verify Valid</Button>
                    <Button onClick={() => rejectPayment.mutate({ id: orderId })} variant="outline" className="text-destructive"><XCircle className="h-4 w-4"/></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

        </div>

        {/* Right Col - Messages */}
        <div className="lg:col-span-1">
          <Card className="h-[600px] flex flex-col sticky top-20">
            <CardHeader className="py-4 border-b">
              <CardTitle className="text-lg">Customer Thread</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg: OrderMessage) => {
                const isAdmin = msg.senderRole === "admin";
                return (
                  <div key={msg.id} className={`flex flex-col ${isAdmin ? "items-end" : "items-start"}`}>
                    <div className="text-[10px] text-muted-foreground mb-1 px-1">
                      {isAdmin ? "You" : order.customerName} • {format(new Date(msg.createdAt), "HH:mm")}
                    </div>
                    <div className={`px-3 py-2 rounded-2xl max-w-[85%] text-sm ${isAdmin ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted text-foreground rounded-tl-sm"}`}>
                      {msg.content}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </CardContent>
            <div className="p-3 border-t bg-background">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Textarea 
                  placeholder="Message customer..." 
                  className="min-h-[40px] h-[40px] resize-none py-2 text-sm"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
                />
                <Button type="submit" size="icon" disabled={isSending || !message.trim()}>
                  {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </Card>
        </div>
      </div>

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
