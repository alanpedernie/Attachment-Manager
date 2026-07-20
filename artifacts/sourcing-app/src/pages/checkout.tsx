import { useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useCart } from "@/contexts/cart-context";
import { useAuth } from "@/hooks/useAuth";
import { authedFetch } from "@/lib/authed-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft, Loader2, CheckCircle2, Copy, Smartphone, ShoppingBag,
  UploadCloud, AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL;

// Primary ZAAD business number and account name for payments
const ZAAD_BUSINESS_NUMBER = "479974";
const ZAAD_ACCOUNT_NAME = "Cabdiraxman Cafe";

function imgSrc(coverImage: string | null) {
  if (!coverImage) return null;
  if (coverImage.startsWith("/objects/")) return `${BASE}api/gallery/image${coverImage}`;
  return coverImage;
}

export default function CheckoutPage() {
  const { items, total, clear } = useCart();
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const [form, setForm] = useState({
    fullName: user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "",
    senderPhone: "",
    transactionRef: "",
    notes: "",
  });

  const [recipientConfirmed, setRecipientConfirmed] = useState(false);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const paymentFileRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderRef, setOrderRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copyZaad = () => {
    navigator.clipboard.writeText(ZAAD_BUSINESS_NUMBER);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) { toast.error("Please enter your name"); return; }
    if (!form.transactionRef.trim()) { toast.error("Please enter the ZAAD transaction/reference number"); return; }
    if (!form.senderPhone.trim()) { toast.error("Please enter your ZAAD phone number"); return; }
    if (!recipientConfirmed) { toast.error("Please confirm the receiver name before submitting"); return; }
    if (items.length === 0) { toast.error("Your cart is empty"); return; }
    if (!user) { navigate("/login?next=/checkout"); return; }

    setIsSubmitting(true);
    try {
      // Upload screenshot if provided
      let screenshotPath: string | undefined;
      if (paymentFile) {
        const uploadRes = await authedFetch(`${BASE}api/orders/upload-url`, { method: "POST" });
        if (!uploadRes.ok) throw new Error("Failed to get upload URL");
        const { uploadURL, objectPath } = await uploadRes.json() as { uploadURL: string; objectPath: string };
        const putRes = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": paymentFile.type },
          body: paymentFile,
        });
        if (!putRes.ok) throw new Error("Screenshot upload failed");
        screenshotPath = objectPath;
      }

      const cartSummary = items
        .map((i) => `${i.productName} × ${i.quantity} @ $${i.price.toFixed(2)}`)
        .join("\n");
      const res = await authedFetch(`${BASE}api/orders/cart-checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            productSlug: i.productSlug,
            productName: i.productName,
            price: i.price,
            quantity: i.quantity,
          })),
          zaadMethod: "business_zaad",
          senderPhone: form.senderPhone,
          transactionRef: form.transactionRef,
          screenshotPath,
          phone: form.senderPhone || undefined,
          notes: form.notes || undefined,
          cartTotal: total,
          customerNotes: `Cart order:\n${cartSummary}${form.notes ? `\n\nNotes: ${form.notes}` : ""}`,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(err.error || "Failed to place order");
      }

      const data = await res.json() as { ref: string; orderId: number };
      setOrderRef(data.ref);
      clear();
    } catch (err: any) {
      toast.error(err?.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success screen
  if (orderRef) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 flex flex-col items-center gap-6 text-center min-h-screen">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-600" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold">Dalabkaaga waa la helay! 🎉</h1>
          <p className="text-sm text-muted-foreground mt-1">Your order has been received.</p>
          <div className="mt-3 bg-muted/30 border rounded-xl px-4 py-2 inline-block">
            <p className="text-xs text-muted-foreground">Order Reference</p>
            <p className="font-extrabold text-primary text-lg">{orderRef}</p>
          </div>
        </div>
        <div className="w-full max-w-sm bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-700 rounded-xl p-4 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            <strong>Awaiting payment verification.</strong> Our team will confirm your ZAAD payment and update your order status shortly.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap justify-center">
          <Link href="/my-orders">
            <Button className="rounded-full">View My Orders</Button>
          </Link>
          <Link href="/gallery">
            <Button variant="outline" className="rounded-full">Browse More</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <ShoppingBag className="w-12 h-12 text-gray-200" />
        <p className="font-bold">Dambiilkaagu waa madhan yahay / Your cart is empty</p>
        <Link href="/gallery"><Button className="rounded-full">Browse Products</Button></Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <Smartphone className="w-12 h-12 text-amber-400" />
        <div>
          <h1 className="text-xl font-extrabold">Gal si aad u sii waddo</h1>
          <p className="text-sm text-muted-foreground mt-1">Log in to complete your purchase.</p>
        </div>
        <Link href="/login?next=/checkout">
          <Button className="rounded-full">Log In / Gal</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8 pb-20 min-h-screen">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/cart">
          <button className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </Link>
        <h1 className="text-xl font-extrabold">Xisaabta / Checkout</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Order summary */}
        <div>
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide mb-3">Order Summary</h2>
          <div className="bg-muted/20 border border-border/40 rounded-2xl overflow-hidden divide-y divide-border/30">
            {items.map((item) => {
              const src = imgSrc(item.coverImage);
              return (
                <div key={item.productId} className="flex items-center gap-3 px-4 py-3">
                  {src
                    ? <img src={src} alt={item.productName} className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                    : <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center"><ShoppingBag className="w-4 h-4 text-gray-300" /></div>
                  }
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-sm font-bold">${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              );
            })}
            <div className="flex justify-between px-4 py-3 bg-muted/30">
              <span className="text-sm font-bold">Total (excl. shipping)</span>
              <span className="text-sm font-extrabold text-primary">${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* ZAAD payment section */}
        <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-700 rounded-2xl p-4 space-y-3">
          <h2 className="font-bold text-green-800 dark:text-green-300 flex items-center gap-2">
            <Smartphone className="w-4 h-4" />
            ZAAD — Send Payment To
          </h2>

          {/* Business number */}
          <div className="flex items-center justify-between bg-white dark:bg-muted border border-green-300 rounded-xl px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">ZAAD Business Number</p>
              <p className="text-2xl font-extrabold tracking-widest text-green-800 dark:text-green-200">{ZAAD_BUSINESS_NUMBER}</p>
              <p className="text-sm font-semibold text-foreground mt-0.5">{ZAAD_ACCOUNT_NAME}</p>
            </div>
            <button
              type="button"
              onClick={copyZaad}
              className="text-green-700 hover:text-green-900 transition-colors p-2 rounded-lg hover:bg-green-100"
              title="Copy number"
            >
              {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>

          {/* Confirmation notice */}
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-xl px-4 py-3 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              <strong>Before sending payment</strong>, confirm that the receiver name displayed in ZAAD is{" "}
              <span className="font-bold">"{ZAAD_ACCOUNT_NAME}"</span>.
            </p>
          </div>

          <p className="text-xs text-green-700 dark:text-green-400">
            Nambariga kor ku qor oo u dir ZAAD lacagta. Ka dib buuxi foomka hoose.
            <br />
            Send the cart total to the ZAAD number above, then fill in the form below.
          </p>
        </div>

        {/* Payment options — card methods not available */}
        <div className="rounded-xl border border-dashed border-muted-foreground/30 bg-muted/20 p-4 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Other Payment Methods</p>
          <div className="flex gap-3">
            {[
              { name: "Mastercard", icon: "💳", color: "text-red-600" },
              { name: "Visa", icon: "💳", color: "text-blue-700" },
            ].map((m) => (
              <div
                key={m.name}
                className="flex-1 flex items-center gap-2 rounded-md border bg-background/60 px-3 py-2 opacity-40 cursor-not-allowed select-none"
              >
                <span className={`text-base ${m.color}`}>{m.icon}</span>
                <div>
                  <span className="text-xs font-semibold">{m.name}</span>
                  <p className="text-[10px] text-muted-foreground leading-tight">Coming soon</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Card payments are coming soon. ZAAD is the only accepted method at launch.
          </p>
        </div>

        {/* Customer info */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide">Your Details</h2>

          <div>
            <Label htmlFor="fullName" className="text-sm">Magacaaga / Full Name *</Label>
            <Input
              id="fullName"
              className="mt-1 rounded-xl"
              placeholder="Geli magacaaga / Enter your full name"
              value={form.fullName}
              onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              required
            />
          </div>
        </div>

        {/* Payment proof */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide">Payment Confirmation</h2>

          <div>
            <Label htmlFor="transactionRef" className="text-sm">
              ZAAD Transaction / Reference Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="transactionRef"
              className="mt-1 rounded-xl font-mono"
              placeholder="e.g. 123456789"
              value={form.transactionRef}
              onChange={(e) => setForm((f) => ({ ...f, transactionRef: e.target.value }))}
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              The transaction ID shown on your ZAAD confirmation screen.
            </p>
          </div>

          <div>
            <Label htmlFor="senderPhone" className="text-sm">
              Your ZAAD Phone Number <span className="text-destructive">*</span>
            </Label>
            <Input
              id="senderPhone"
              type="tel"
              className="mt-1 rounded-xl font-mono"
              placeholder="e.g. 63XXXXXXX"
              value={form.senderPhone}
              onChange={(e) => setForm((f) => ({ ...f, senderPhone: e.target.value }))}
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Geli nambariga ZAAD ee aad lacagta ka dirtay.
            </p>
          </div>

          {/* Optional screenshot */}
          <div>
            <Label className="text-sm">
              Payment Screenshot{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <button
              type="button"
              onClick={() => paymentFileRef.current?.click()}
              className="mt-1 w-full border-2 border-dashed border-border rounded-xl p-5 flex flex-col items-center gap-2 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <UploadCloud className="h-6 w-6 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {paymentFile ? (
                  <span className="text-foreground font-medium">{paymentFile.name}</span>
                ) : (
                  "Click to upload ZAAD screenshot"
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

          <div>
            <Label htmlFor="notes" className="text-sm">Xusuus / Notes (optional)</Label>
            <Textarea
              id="notes"
              className="mt-1 rounded-xl resize-none"
              rows={3}
              placeholder="Size, color, or any special requests…"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          {/* Recipient confirmation */}
          <div
            className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
              recipientConfirmed
                ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700"
                : "bg-muted/30 border-border"
            }`}
          >
            <Checkbox
              id="confirm-recipient"
              checked={recipientConfirmed}
              onCheckedChange={(v) => setRecipientConfirmed(!!v)}
              className="mt-0.5"
            />
            <label htmlFor="confirm-recipient" className="text-sm cursor-pointer leading-relaxed">
              I have confirmed that the receiver name shown in ZAAD is{" "}
              <strong className="text-foreground">"{ZAAD_ACCOUNT_NAME}"</strong> before sending payment.
            </label>
          </div>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting || !recipientConfirmed}
          className="w-full rounded-full bg-[#1e2d5a] hover:bg-[#16234a] text-white font-bold py-6 text-base gap-2"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
          Xaqiiji Dalabka / Place Order
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          By placing your order you confirm that you have sent the ZAAD payment to{" "}
          <strong>{ZAAD_ACCOUNT_NAME}</strong> ({ZAAD_BUSINESS_NUMBER}).
          Admin will verify and process your order.
        </p>
      </form>
    </div>
  );
}
