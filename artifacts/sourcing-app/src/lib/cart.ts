/** Cart utilities — localStorage-persisted, no backend required until checkout */

export interface CartItem {
  productId: string;
  productSlug: string;
  productName: string;
  productNameSo: string | null;
  price: number; // USD per unit
  quantity: number;
  coverImage: string | null;
}

const KEY = "dalbo_cart";

function readRaw(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function write(items: CartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
}

export const cartLib = {
  get: readRaw,

  add(item: Omit<CartItem, "quantity">, qty = 1): CartItem[] {
    const items = readRaw();
    const idx = items.findIndex((i) => i.productId === item.productId);
    if (idx >= 0) {
      items[idx]!.quantity += qty;
    } else {
      items.push({ ...item, quantity: qty });
    }
    write(items);
    return items;
  },

  setQty(productId: string, qty: number): CartItem[] {
    const items = readRaw().map((i) =>
      i.productId === productId ? { ...i, quantity: Math.max(1, qty) } : i
    );
    write(items);
    return items;
  },

  remove(productId: string): CartItem[] {
    const items = readRaw().filter((i) => i.productId !== productId);
    write(items);
    return items;
  },

  clear(): CartItem[] {
    write([]);
    return [];
  },

  total(items: CartItem[]): number {
    return items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  },
};
