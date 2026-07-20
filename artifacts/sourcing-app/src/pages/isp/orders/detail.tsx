import { useParams, Link } from "wouter";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authedFetch } from "@/lib/authed-fetch";
import { ProtectedImage } from "@/components/ProtectedImage";
import { StatusBadge, PlatformBadge } from "@/components/shared";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Loader2, ArrowLeft, Send, Globe, Lock, ShieldCheck, Save, ExternalLink,
  MessageSquare, AlertTriangle, User, Package, ChevronDown, ChevronUp,
  CheckCircle2, XCircle, Phone,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

type IspOrderDetail = {
  id: number;
  customerId: string | null;
  ref: string | null;
  customerPhone: string | null;
  customerName: string | null;
  customerCity: string | null;
  platform: string;
  status: string;
  productName: string | null;
  quantity: number;
  color: string | null;
  size: string | null;
  model: string | null;
  customerNotes: string | null;
  supplierName: string | null;
  supplierLink: string | null;
  purchasedProductDetails: string | null;
  internalSourcingNotes: string | null;
  ispId: string | null;
  foundProduct: boolean | null;
  finalPrice: string | null;
  availability: string | null;
  leadTime: string | null;
  createdAt: string;
  updatedAt: string;
  customer: { email: string | null; firstName: string | null; lastName: string | null } | null;
  images: { id: number; objectPath: string; uploadedBy?: string }[];
  messages: IspMessage[];
  quotation: any | null;
  payment: any | null;
};

type IspMessage = {
  id: number;
  orderId: number;
  senderId: string;
  senderRole: string;
  senderName: string | null;
  content: string;
  isInternal: boolean;
  createdAt: string;
};

async function fetchIspOrder(id: number): Promise<IspOrderDetail> {
  const res = await authedFetch(`/api/isp/orders/${id}`);
  if (!res.ok) throw new Error("Order not found");
  return res.json();
}

async function sendIspMessage(orderId: number, content: string, isInternal: boolean) {
  const res = await authedFetch(`/api/isp/orders/${orderId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, isInternal }),
  });
  if (!res.ok) throw new Error("Failed to send message");
  return res.json();
}

async function updateSourcing(orderId: number, data: {
  supplierName?: string;
  supplierLink?: string;
  purchasedProductDetails?: string;
  internalSourcingNotes?: string;
  foundProduct?: boolean | null;
  finalPrice?: string;
  availability?: string;
  leadTime?: string;
}) {
  const res = await authedFetch(`/api/isp/orders/${orderId}/sourcing`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update sourcing info");
  return res.json();
}

function MessageBubble({ msg, currentUserId }: { msg: IspMessage; currentUserId: string }) {
  const isOwn = msg.senderId === currentUserId;
  const isCustomer = msg.senderRole === "customer";

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 space-y-1 ${
        msg.isInternal
          ? "bg-violet-100 dark:bg-violet-900/30 border border-violet-200 dark:border-violet-700"
          : isOwn
          ? "bg-primary text-primary-foreground"
          : isCustomer
          ? "bg-muted border"
          : "bg-blue-100 dark:bg-blue-900/30 border border-blue-200"
      }`}>
        <div className="flex items-center gap-1.5 text-xs opacity-70">
          {msg.isInternal && <Lock className="h-3 w-3" />}
          <span className="font-medium">{msg.senderName || msg.senderRole}</span>
          {msg.isInternal && (
            <Badge variant="outline" className="text-violet-600 border-violet-300 text-[10px] px-1 py-0 h-4">internal</Badge>
          )}
        </div>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
        <p className="text-[10px] opacity-50 text-right">
          {format(new Date(msg.createdAt), "HH:mm")}
        </p>
      </div>
    </div>
  );
}

export default function IspOrderDetail() {
  const { id } = useParams();
  const orderId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [message, setMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showSourcingForm, setShowSourcingForm] = useState(false);
  const [sourcing, setSourcing] = useState({
    supplierName: "",
    supplierLink: "",
    purchasedProductDetails: "",
    internalSourcingNotes: "",
    foundProduct: null as boolean | null,
    finalPrice: "",
    availability: "",
    leadTime: "",
  });

  const { data: order, isLoading } = useQuery({
    queryKey: ["isp-order", orderId],
    queryFn: () => fetchIspOrder(orderId),
    enabled: !!orderId,
  });

  const saveSourcing = useMutation({
    mutationFn: (data: typeof sourcing) => updateSourcing(orderId, data),
    onSuccess: () => {
      toast.success("Sourcing information saved");
      queryClient.invalidateQueries({ queryKey: ["isp-order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["isp-orders"] });
      setShowSourcingForm(false);
    },
    onError: () => toast.error("Failed to save sourcing info"),
  });

  useEffect(() => {
    if (order) {
      setSourcing({
        supplierName: order.supplierName || "",
        supplierLink: order.supplierLink || "",
        purchasedProductDetails: order.purchasedProductDetails || "",
        internalSourcingNotes: order.internalSourcingNotes || "",
        foundProduct: order.foundProduct ?? null,
        finalPrice: order.finalPrice || "",
        availability: order.availability || "",
        leadTime: order.leadTime || "",
      });
    }
  }, [order]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [order?.messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setIsSending(true);
    try {
      await sendIspMessage(orderId, message.trim(), isInternal);
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["isp-order", orderId] });
    } catch {
      toast.error("Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return <div className="text-center py-12 text-muted-foreground">Order not found or not assigned to you.</div>;
  }

  return (
    <div className="max-w-5xl mx-auto pb-16 space-y-6">
      {/* Header */}
      <div>
        <Link href="/isp" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-3xl font-bold tracking-tight">
            {order.ref ? (
              <span className="font-mono">{order.ref}</span>
            ) : (
              `Order #${order.id.toString().padStart(5, "0")}`
            )}
          </h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-muted-foreground">
          {order.customer ? (
            <>Customer: {order.customer.firstName} {order.customer.lastName} ({order.customer.email})</>
          ) : (
            <>Guest: <strong>{order.customerName}</strong>
              {order.customerPhone && <><Phone className="inline h-3 w-3 mx-1" />{order.customerPhone}</>}
              {order.customerCity && <> · {order.customerCity}</>}</>
          )}
          {" · "} Created {format(new Date(order.createdAt), "MMM d, yyyy")}
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Left: Order info + sourcing */}
        <div className="lg:col-span-3 space-y-5">
          {/* Product details */}
          <Card>
            <CardHeader className="pb-4 border-b">
              <CardTitle className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Product Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Platform</span><div className="mt-1"><PlatformBadge platform={order.platform} /></div></div>
                <div><span className="text-muted-foreground">Quantity</span><div className="font-semibold mt-1">{order.quantity}</div></div>
                {order.productName && <div className="sm:col-span-2"><span className="text-muted-foreground">Product</span><div className="mt-1">{order.productName}</div></div>}
                {(order.color || order.size) && <div><span className="text-muted-foreground">Variant</span><div className="mt-1">{[order.color, order.size].filter(Boolean).join(" / ")}</div></div>}
                {order.model && <div><span className="text-muted-foreground">Model</span><div className="mt-1">{order.model}</div></div>}
                {order.customerNotes && (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground">Customer Notes</span>
                    <p className="mt-1 bg-muted/40 rounded p-3 text-sm border">{order.customerNotes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Product images */}
          {order.images.length > 0 && (
            <Card>
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-sm">Product Screenshots ({order.images.length})</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid grid-cols-3 gap-2">
                  {order.images.map((img) => (
                    <div
                      key={img.id}
                      className="aspect-square rounded overflow-hidden border cursor-zoom-in"
                      title="Click to open full size"
                    >
                      <ProtectedImage
                        objectPath={img.objectPath}
                        alt="Product"
                        className="w-full h-full object-cover hover:opacity-90 transition-opacity"
                        onClick={(blobUrl) => window.open(blobUrl, "_blank")}
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sourcing information (ISP-only, confidential) */}
          <Card className="border-violet-200 dark:border-violet-700">
            <CardHeader className="pb-4 border-b bg-violet-50/50 dark:bg-violet-950/20">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-violet-900 dark:text-violet-200">
                  <Lock className="h-4 w-4 text-violet-600" />
                  Sourcing Information
                  <Badge variant="outline" className="text-violet-600 border-violet-300 text-xs ml-1">Confidential</Badge>
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSourcingForm(!showSourcingForm)}
                  className="border-violet-300 text-violet-700 hover:bg-violet-100"
                >
                  {showSourcingForm ? <><ChevronUp className="h-3.5 w-3.5 mr-1" /> Close</> : <><Save className="h-3.5 w-3.5 mr-1" /> Edit</>}
                </Button>
              </div>
              <CardDescription className="text-violet-700 dark:text-violet-400 mt-1">
                This information is never shown to customers. Admin and ISP only.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {!showSourcingForm ? (
                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs uppercase tracking-wide">Supplier Name</span>
                    <p className="mt-1 font-medium">{order.supplierName || <span className="text-muted-foreground italic">Not set</span>}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs uppercase tracking-wide">Supplier Link</span>
                    {order.supplierLink ? (
                      <a href={order.supplierLink} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-primary hover:underline text-sm truncate">
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        {order.supplierLink}
                      </a>
                    ) : (
                      <p className="mt-1 text-muted-foreground italic">Not set</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground text-xs uppercase tracking-wide">Purchased Product Details</span>
                    <p className="mt-1 bg-muted/40 border rounded p-2.5 text-sm">
                      {order.purchasedProductDetails || <span className="text-muted-foreground italic">Not set</span>}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground text-xs uppercase tracking-wide">Internal Sourcing Notes</span>
                    <p className="mt-1 bg-violet-50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-800 rounded p-2.5 text-sm">
                      {order.internalSourcingNotes || <span className="text-muted-foreground italic">No internal notes</span>}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>Supplier Name</Label>
                    <Input
                      value={sourcing.supplierName}
                      onChange={(e) => setSourcing({ ...sourcing, supplierName: e.target.value })}
                      placeholder="e.g. Guangzhou Electronics Co."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Supplier Link (Alibaba / 1688 / etc.)</Label>
                    <Input
                      value={sourcing.supplierLink}
                      onChange={(e) => setSourcing({ ...sourcing, supplierLink: e.target.value })}
                      placeholder="https://1688.com/..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Purchased Product Details</Label>
                    <Textarea
                      value={sourcing.purchasedProductDetails}
                      onChange={(e) => setSourcing({ ...sourcing, purchasedProductDetails: e.target.value })}
                      placeholder="SKU, variant, agreed price, MOQ, etc."
                      rows={3}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-violet-500" />
                      Internal Sourcing Notes
                    </Label>
                    <Textarea
                      value={sourcing.internalSourcingNotes}
                      onChange={(e) => setSourcing({ ...sourcing, internalSourcingNotes: e.target.value })}
                      placeholder="Quality notes, supplier contact info, WeChat, negotiation details…"
                      rows={4}
                    />
                  </div>
                  {/* Sourcing result fields — visible to customer on track page */}
                  {order.platform === "image" && (
                    <div className="border-t pt-4 space-y-3">
                      <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Sourcing Result (shown to customer)</p>
                      <div className="flex items-center gap-3">
                        <Label className="text-sm shrink-0">Found Product?</Label>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={sourcing.foundProduct === true ? "default" : "outline"}
                            className={sourcing.foundProduct === true ? "bg-emerald-600 hover:bg-emerald-700" : ""}
                            onClick={() => setSourcing({ ...sourcing, foundProduct: true })}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Yes
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={sourcing.foundProduct === false ? "destructive" : "outline"}
                            onClick={() => setSourcing({ ...sourcing, foundProduct: false })}
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" /> No
                          </Button>
                          {sourcing.foundProduct !== null && (
                            <Button type="button" size="sm" variant="ghost" onClick={() => setSourcing({ ...sourcing, foundProduct: null })}>
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Price (e.g. $25 USD)</Label>
                          <Input
                            value={sourcing.finalPrice}
                            onChange={(e) => setSourcing({ ...sourcing, finalPrice: e.target.value })}
                            placeholder="e.g. $25 USD"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Availability</Label>
                          <Input
                            value={sourcing.availability}
                            onChange={(e) => setSourcing({ ...sourcing, availability: e.target.value })}
                            placeholder="e.g. In stock"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Lead Time</Label>
                          <Input
                            value={sourcing.leadTime}
                            onChange={(e) => setSourcing({ ...sourcing, leadTime: e.target.value })}
                            placeholder="e.g. 7-10 days"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex gap-3 pt-2">
                    <Button
                      className="bg-violet-600 hover:bg-violet-700 text-white"
                      onClick={() => saveSourcing.mutate(sourcing)}
                      disabled={saveSourcing.isPending}
                    >
                      {saveSourcing.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                      Save Changes
                    </Button>
                    <Button variant="outline" onClick={() => setShowSourcingForm(false)}>Cancel</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Chat */}
        <div className="lg:col-span-2">
          <Card className="flex flex-col h-full" style={{ minHeight: 500 }}>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-primary" />
                Order Chat
              </CardTitle>
              <CardDescription className="text-xs">
                Customer sees all non-internal messages. Internal messages (
                <Lock className="inline h-3 w-3 text-violet-500 mx-0.5" />
                ) are only visible to you and admin.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ maxHeight: 400 }}>
                {order.messages.length === 0 ? (
                  <div className="text-center text-muted-foreground text-sm py-8">No messages yet</div>
                ) : (
                  order.messages.map((msg) => (
                    <MessageBubble key={msg.id} msg={msg} currentUserId={user?.id ?? ""} />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Compose */}
              <div className="border-t p-4">
                {/* Internal toggle */}
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setIsInternal(!isInternal)}
                    className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      isInternal
                        ? "bg-violet-100 border-violet-300 text-violet-700 dark:bg-violet-900/30 dark:border-violet-600 dark:text-violet-300"
                        : "bg-background border-border text-muted-foreground hover:border-violet-300"
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    {isInternal ? "Internal (admin only)" : "Customer visible"}
                  </button>
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={isInternal ? "Internal note (not sent to customer)…" : "Reply to customer…"}
                    className="flex-1"
                    disabled={isSending}
                  />
                  <Button type="submit" size="icon" disabled={isSending || !message.trim()}>
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
