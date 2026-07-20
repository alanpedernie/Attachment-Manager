import { Link, useLocation } from "wouter";
import { useCart } from "@/contexts/cart-context";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const BASE = import.meta.env.BASE_URL;

function imgSrc(coverImage: string | null) {
  if (!coverImage) return null;
  if (coverImage.startsWith("/objects/")) return `${BASE}api/gallery/image${coverImage}`;
  return coverImage;
}

export default function CartPage() {
  const { items, count, total, setQty, remove } = useCart();
  const [, navigate] = useLocation();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <ShoppingBag className="w-16 h-16 text-gray-200" />
        <div>
          <h1 className="text-xl font-extrabold">Dambiilkaagu waa madhan yahay</h1>
          <p className="text-sm text-muted-foreground mt-1">Your cart is empty</p>
        </div>
        <Link href="/gallery">
          <Button className="rounded-full gap-2">
            <ArrowLeft className="w-4 h-4" />
            Browse Products
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8 min-h-screen">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/gallery">
          <button className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </Link>
        <h1 className="text-xl font-extrabold">
          Dambiil / Cart
          <span className="ml-2 text-sm font-normal text-muted-foreground">({count} items)</span>
        </h1>
      </div>

      <div className="space-y-3 mb-6">
        <AnimatePresence>
          {items.map((item) => {
            const src = imgSrc(item.coverImage);
            return (
              <motion.div
                key={item.productId}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -60 }}
                className="flex gap-3 bg-white dark:bg-card border border-border/50 rounded-2xl p-3 shadow-sm"
              >
                {/* Image */}
                {src ? (
                  <img
                    src={src}
                    alt={item.productName}
                    className="w-16 h-16 rounded-xl object-cover flex-shrink-0 bg-gray-100"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gray-100 flex-shrink-0 flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6 text-gray-300" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm leading-tight truncate">{item.productName}</p>
                  {item.productNameSo && (
                    <p className="text-xs text-muted-foreground truncate">{item.productNameSo}</p>
                  )}
                  <p className="text-sm font-bold text-primary mt-0.5">
                    ${(item.price * item.quantity).toFixed(2)}
                    {item.quantity > 1 && (
                      <span className="text-xs font-normal text-muted-foreground ml-1">
                        (${item.price.toFixed(2)} × {item.quantity})
                      </span>
                    )}
                  </p>

                  {/* Qty controls */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      className="w-7 h-7 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"
                      onClick={() => item.quantity > 1 ? setQty(item.productId, item.quantity - 1) : remove(item.productId)}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm font-bold w-6 text-center">{item.quantity}</span>
                    <button
                      className="w-7 h-7 rounded-full border border-border flex items-center justify-center hover:bg-muted transition-colors"
                      onClick={() => setQty(item.productId, item.quantity + 1)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  className="self-start text-muted-foreground hover:text-destructive transition-colors mt-0.5"
                  onClick={() => remove(item.productId)}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Summary */}
      <div className="bg-muted/30 border border-border/40 rounded-2xl p-4 mb-5 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal ({count} items)</span>
          <span className="font-semibold">${total.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Shipping & handling</span>
          <span className="text-muted-foreground text-xs italic">Quoted by admin</span>
        </div>
        <div className="border-t border-border/40 pt-2 flex justify-between font-extrabold text-base">
          <span>Total (excl. shipping)</span>
          <span className="text-primary">${total.toFixed(2)}</span>
        </div>
      </div>

      <Button
        className="w-full rounded-full bg-[#1e2d5a] hover:bg-[#16234a] text-white font-bold py-6 text-base gap-2"
        onClick={() => navigate("/checkout")}
      >
        Xisaab / Checkout
        <ArrowRight className="w-5 h-5" />
      </Button>

      <p className="text-center text-xs text-muted-foreground mt-3">
        Pricing is in USD. Admin will confirm final price + shipping before processing.
      </p>
    </div>
  );
}
