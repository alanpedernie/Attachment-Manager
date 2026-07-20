import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useCart } from "@/contexts/cart-context";
import { useAuth } from "@/hooks/useAuth";
import { authedFetch } from "@/lib/authed-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft, Loader2, CheckCircle2, Copy, Smartphone, ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL;

// Primary business ZAAD number (where customers should send payment)
const BUSINESS_ZAAD_NUMBER = "252639231506";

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
    phone: "",
    senderZaad: "",
    zaadMethod: "business_zaad" as "business_zaad" | "private_zaad",
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderRef, setOrderRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copyZaad = () => {
    navigator.clipboard.writeText(BUSINESS_ZAAD_NUMBER);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) { toast.error("Please enter your name"); return; }
    if (!form.senderZaad.trim()) { toast.error("Please enter the ZAAD number you sent from"); return; }
    if (items.length === 0) { toast.error("Your cart is empty"); return; }
    if (!user) { navigate("/login?next=/checkout"); return; }

    setIsSubmitting(true);
    try {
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
          zaadMethod: form.zaadMethod,
          senderZaad: form.senderZaad,
          phone: form.phone || undefined,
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
        <p className="text-sm text-muted-foreground">
          We'll confirm your payment and get in touch shortly.
          Admin will verify your ZAAD payment and update your order status.
        </p>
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

        {/* ZAAD payment instructions */}
        <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-700 rounded-2xl p-4 space-y-3">
          <h2 className="font-bold text-green-800 dark:text-green-300 flex items-center gap-2">
            <Smartphone className="w-4 h-4" />
            ZAAD ugu dir / Send ZAAD payment to:
          </h2>
          <div className="flex items-center justify-between bg-white dark:bg-muted border border-green-300 rounded-xl px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground mb-0.5">Business ZAAD Number</p>
              <p className="text-xl font-extrabold tracking-wider">{BUSINESS_ZAAD_NUMBER}</p>
            </div>
            <button
              type="button"
              onClick={copyZaad}
              className="text-green-700 hover:text-green-900 transition-colors p-2 rounded-lg hover:bg-green-100"
            >
              {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-xs text-green-700 dark:text-green-400">
            Nambariga kor ku qor oo u dir ZAAD lacagta. Ka dib buuxi foomka hoose.
            <br />
            Send the cart total to the ZAAD number above, then fill in the form below to confirm.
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

          <div>
            <Label htmlFor="phone" className="text-sm">Telefoon / Phone (optional)</Label>
            <Input
              id="phone"
              type="tel"
              className="mt-1 rounded-xl"
              placeholder="+252 6X XXX XXXX"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
        </div>

        {/* Payment confirmation */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wide">Payment Confirmation</h2>

          <div>
            <Label htmlFor="zaadMethod" className="text-sm">ZAAD Nooca / Payment Method</Label>
            <Select
              value={form.zaadMethod}
              onValueChange={(v) => setForm((f) => ({ ...f, zaadMethod: v as any }))}
            >
              <SelectTrigger className="mt-1 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="business_zaad">Business ZAAD</SelectItem>
                <SelectItem value="private_zaad">Private ZAAD</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="senderZaad" className="text-sm">Nambarka ZAAD aad ka dirtay / Your ZAAD Number *</Label>
            <Input
              id="senderZaad"
              type="tel"
              className="mt-1 rounded-xl"
              placeholder="e.g. 252 63 XXXXXXX"
              value={form.senderZaad}
              onChange={(e) => setForm((f) => ({ ...f, senderZaad: e.target.value }))}
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Geli nambariga ZAAD ee aad lacagta ka dirtay.
              Enter the ZAAD number you sent payment from.
            </p>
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
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-[#1e2d5a] hover:bg-[#16234a] text-white font-bold py-6 text-base gap-2"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
          Xaqiiji Dalabka / Place Order
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          By placing your order you confirm that you have sent the ZAAD payment.
          Admin will verify and process your order.
        </p>
      </form>
    </div>
  );
}
