import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { cartLib, type CartItem } from "@/lib/cart";

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // Hydrate from localStorage on mount
  useEffect(() => {
    setItems(cartLib.get());
  }, []);

  const add = useCallback((item: Omit<CartItem, "quantity">, qty = 1) => {
    setItems(cartLib.add(item, qty));
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setItems(cartLib.setQty(productId, qty));
  }, []);

  const remove = useCallback((productId: string) => {
    setItems(cartLib.remove(productId));
  }, []);

  const clear = useCallback(() => {
    setItems(cartLib.clear());
  }, []);

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = cartLib.total(items);

  return (
    <CartContext.Provider value={{ items, count, total, add, setQty, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
