import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "./api";

const KEY = "soliches_cart_id";
const CODE_KEY = "soliches_pending_code";

type Ctx = {
  cart: api.Cart | null;
  count: number;
  busy: boolean;
  add: (variantId: string, qty?: number) => Promise<void>;
  setQty: (lineId: string, qty: number) => Promise<void>;
  remove: (lineId: string) => Promise<void>;
  refresh: () => Promise<void>;
  applyCode: (code: string) => Promise<boolean>;
  removeCode: () => Promise<void>;
  clear: () => Promise<void>;
};

const CartContext = createContext<Ctx>(null as unknown as Ctx);
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<api.Cart | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const id = await AsyncStorage.getItem(KEY);
      if (!id) return setCart(null);
      const c = await api.getCart(id);
      if (!c || c.totalQuantity === 0 && !c.lines.nodes.length) {
        // purana/complete ho chuka cart (order place hone ke baad null aata hai)
        if (!c) await AsyncStorage.removeItem(KEY);
      }
      setCart(c);
    } catch {
      /* offline: purani state rehne dein */
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const run = async (fn: () => Promise<api.Cart>) => {
    setBusy(true);
    try {
      const c = await fn();
      await AsyncStorage.setItem(KEY, c.id);
      setCart(c);
    } finally {
      setBusy(false);
    }
  };

  const add = (variantId: string, qty = 1) =>
    run(async () => {
      if (cart) return api.addToCart(cart.id, variantId, qty);
      let c = await api.createCart(variantId, qty);
      // account se chuna hua coupon naye cart par laga dein
      const pending = await AsyncStorage.getItem(CODE_KEY);
      if (pending) {
        try {
          c = await api.setDiscountCodes(c.id, [pending]);
        } catch {}
        await AsyncStorage.removeItem(CODE_KEY);
      }
      return c;
    });

  /** Coupon cart par lagata hai; cart na ho to agle cart ke liye yaad rakhta hai. true = abhi lag gaya. */
  const applyCode = async (code: string) => {
    if (!cart || !cart.lines.nodes.length) {
      await AsyncStorage.setItem(CODE_KEY, code);
      return false;
    }
    await run(() => api.setDiscountCodes(cart.id, [code]));
    return true;
  };
  const removeCode = () => run(() => api.setDiscountCodes(cart!.id, []));
  const clear = async () => {
    await AsyncStorage.removeItem(KEY);
    setCart(null);
  };
  const setQty = (lineId: string, qty: number) =>
    run(() => (qty <= 0 ? api.removeLine(cart!.id, lineId) : api.updateLine(cart!.id, lineId, qty)));
  const remove = (lineId: string) => run(() => api.removeLine(cart!.id, lineId));

  return (
    <CartContext.Provider value={{ cart, count: cart?.totalQuantity ?? 0, busy, add, setQty, remove, refresh, applyCode, removeCode, clear }}>
      {children}
    </CartContext.Provider>
  );
}
