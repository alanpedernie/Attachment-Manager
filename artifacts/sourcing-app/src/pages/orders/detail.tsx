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
  OrderMessage
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge, PlatformBadge, formatMoney } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { 
  Loader2, Send, CheckCircle2, XCircle, DollarSign, UploadCloud, 
  Image as ImageIcon, Paperclip
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function OrderDetail() {
  const { id } = useParams();
  const orderId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Payment form state
  const [paymentTx, setPaymentTx] = useState("");
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const paymentFileRef = useRef<HTMLInputElement>(null);

  const { data: order, isLoading: isOrderLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) }
  });

  const { data: messages = [] } = useListOrderMessages(orderId, {
    query: { enabled: !!orderId, queryKey: getListOrderMessagesQueryKey(orderId) }
  });

  const sendMsgMutation = useSendOrderMessage();
  const acceptQuotation = useAcceptQuotation();
  const rejectQuotation = useRejectQuotation();
  const submitPayment = useSubmitPayment();
  const requestUploadUrl = useRequestUploadUrl();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (isOrderLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return <div className="text-center py-12">Order not found</div>;
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    setIsSending(true);
    try {
      await sendMsgMutation.mutateAsync({
        id: orderId,
        data: { content: message }
      });
      setMessage("");
      queryClient.invalidateQueries({ queryKey: getListOrderMessagesQueryKey(orderId) });
    } catch (err) {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleQuotationAction = async (action: 'accept' | 'reject') => {
    try {
      if (action === 'accept') {
        await acceptQuotation.mutateAsync({ id: order.quotation!.id });
        toast.success("Quotation accepted");
      } else {
        await rejectQuotation.mutateAsync({ id: order.quotation!.id });
        toast.success("Quotation rejected");
      }
      queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
    } catch (err) {
      toast.error(`Failed to ${action} quotation`);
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
        data: {
          name: paymentFile.name,
          size: paymentFile.size,
          contentType: paymentFile.type,
        }
      });

      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": paymentFile.type },
        body: paymentFile,
      });

      if (!uploadRes.ok) throw new Error("Upload failed");

      await submitPayment.mutateAsync({
        id: orderId,
        data: {
          transactionId: paymentTx,
          screenshotPath: objectPath
        }
      });

      toast.success("Payment submitted successfully");
      queryClient.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
    } catch (err) {
      toast.error("Failed to submit payment");
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            Order #{order.id.toString().padStart(5, '0')}
            <StatusBadge status={order.status} className="text-sm" />
          </h1>
          <p className="text-muted-foreground mt-1">Created on {format(new Date(order.createdAt), "MMMM d, yyyy")}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Left Column - Details & Images */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle>Product Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-y-4 gap-x-8">
                <div>
                  <div className="text-sm text-muted-foreground">Platform</div>
                  <div className="mt-1"><PlatformBadge platform={order.platform} /></div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Product Name</div>
                  <div className="font-medium mt-1">{order.productName || "—"}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Quantity</div>
                  <div className="font-medium mt-1">{order.quantity}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Color / Size</div>
                  <div className="font-medium mt-1">
                    {[order.color, order.size].filter(Boolean).join(" / ") || "—"}
                  </div>
                </div>
                {order.model && (
                  <div>
                    <div className="text-sm text-muted-foreground">Model</div>
                    <div className="font-medium mt-1">{order.model}</div>
                  </div>
                )}
                {order.customerNotes && (
                  <div className="sm:col-span-2">
                    <div className="text-sm text-muted-foreground">Notes</div>
                    <div className="mt-1 text-sm bg-muted/30 p-3 rounded-md border">{order.customerNotes}</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle>Screenshots</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {order.images.map((img) => (
                  <div 
                    key={img.id} 
                    className="relative aspect-square rounded-lg overflow-hidden border cursor-pointer hover:border-primary transition-colors"
                    onClick={() => setSelectedImage(`/api/storage${img.objectPath}`)}
                  >
                    <img 
                      src={`/api/storage${img.objectPath}`} 
                      alt="Product screenshot" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quotation & Payment Action Area */}
          {(order.status === "quoted" || order.status === "accepted" || order.payment) && (
            <Card className="border-primary/20 shadow-md">
              <CardHeader className={order.status === "quoted" ? "bg-primary/5 border-b border-primary/10" : ""}>
                <CardTitle>Quotation & Payment</CardTitle>
                <CardDescription>
                  {order.status === "quoted" && "Please review and accept the quotation to proceed."}
                  {order.status === "accepted" && "Quotation accepted. Please submit your ZAAD payment."}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {order.quotation && (
                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Product Price</span>
                      <span className="font-medium">{formatMoney(order.quotation.productPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Shipping Estimate</span>
                      <span className="font-medium">{formatMoney(order.quotation.shippingEstimate)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Service Fee</span>
                      <span className="font-medium">{formatMoney(order.quotation.serviceFee)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Local Delivery</span>
                      <span className="font-medium">{formatMoney(order.quotation.localDelivery)}</span>
                    </div>
                    {(order.quotation.otherCharges ?? 0) > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Other Charges</span>
                        <span className="font-medium">{formatMoney(order.quotation.otherCharges ?? 0)}</span>
                      </div>
                    )}
                    <div className="border-t pt-3 flex justify-between font-bold text-lg">
                      <span>Total Price</span>
                      <span className="text-primary">{formatMoney(order.quotation.totalPrice)}</span>
                    </div>
                    
                    {order.status === "quoted" && (
                      <div className="flex gap-4 mt-6">
                        <Button 
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleQuotationAction('accept')}
                        >
                          <CheckCircle2 className="mr-2 h-4 w-4" /> Accept Quote
                        </Button>
                        <Button 
                          variant="outline" 
                          className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => handleQuotationAction('reject')}
                        >
                          <XCircle className="mr-2 h-4 w-4" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {order.status === "accepted" && !order.payment && (
                  <div className="bg-secondary/50 rounded-xl p-6 border border-border/50">
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-primary" /> Submit Payment
                    </h4>
                    <p className="text-sm text-muted-foreground mb-6">
                      Please send <strong>{formatMoney(order.quotation!.totalPrice)}</strong> via ZAAD to our merchant number <strong>*880*123456#</strong>. Then submit the transaction ID and screenshot below.
                    </p>
                    <form onSubmit={handleSubmitPayment} className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">ZAAD Transaction ID</label>
                        <Input 
                          placeholder="e.g. 123456789" 
                          value={paymentTx}
                          onChange={(e) => setPaymentTx(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 block">Payment Screenshot</label>
                        <div className="flex gap-2 items-center">
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => paymentFileRef.current?.click()}
                            className="w-full border-dashed"
                          >
                            <UploadCloud className="mr-2 h-4 w-4" />
                            {paymentFile ? paymentFile.name : "Select Image"}
                          </Button>
                          <input 
                            type="file" 
                            ref={paymentFileRef} 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => setPaymentFile(e.target.files?.[0] || null)}
                            required
                          />
                        </div>
                      </div>
                      <Button type="submit" className="w-full mt-2" disabled={isSubmittingPayment}>
                        {isSubmittingPayment && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Verify Payment
                      </Button>
                    </form>
                  </div>
                )}

                {order.payment && (
                  <div className="bg-muted/30 rounded-lg p-4 border mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-sm">Payment Submitted</h4>
                      <StatusBadge status={order.payment.status} />
                    </div>
                    <div className="text-sm text-muted-foreground font-mono">Tx ID: {order.payment.transactionId}</div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Messages */}
        <div className="lg:col-span-1">
          <Card className="h-[600px] flex flex-col shadow-sm">
            <CardHeader className="py-4 border-b">
              <CardTitle className="text-lg">Messages</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
                  <div className="bg-secondary p-3 rounded-full mb-3">
                    <ImageIcon className="h-6 w-6 opacity-50" />
                  </div>
                  <p className="text-sm">No messages yet</p>
                </div>
              ) : (
                messages.map((msg: OrderMessage) => {
                  const isMe = msg.senderId === user?.id;
                  const isAdmin = msg.senderRole === "admin";
                  
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                      <div className="text-[10px] text-muted-foreground mb-1 px-1">
                        {isAdmin ? "Sourcing Pro Staff" : "You"} • {format(new Date(msg.createdAt), "HH:mm")}
                      </div>
                      <div 
                        className={`px-3 py-2 rounded-2xl max-w-[85%] text-sm ${
                          isMe 
                            ? "bg-primary text-primary-foreground rounded-tr-sm" 
                            : "bg-muted text-foreground rounded-tl-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </CardContent>
            <div className="p-3 border-t bg-background">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Textarea 
                  placeholder="Type a message..." 
                  className="min-h-[40px] h-[40px] resize-none py-2"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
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

      {/* Lightbox */}
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-4xl bg-transparent border-none shadow-none p-0">
          {selectedImage && (
            <img src={selectedImage} alt="Full screenshot" className="w-full max-h-[85vh] object-contain rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
