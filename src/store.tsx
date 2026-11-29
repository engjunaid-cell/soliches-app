import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Brand, Product, getBrand } from "./api";

const WKEY = "soliches_wishlist";
const RKEY = "soliches_recent";

type Ctx = {
  brand: Brand | null;
  wishlist: Product[];
  isWished: (handle: string) => boolean;
  toggleWish: (p: Product) => void;
  recent: Product[];
  addRecent: (p: Product) => void;
};

const StoreContext = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(StoreContext);

// card ke liye sirf zaroori fields save hoti hain
const slim = (p: Product): Product => ({
  id: p.id,
  handle: p.handle,
  title: p.title,
  availableForSale: p.availableForSale,
  featuredImage: p.featuredImage,
  priceRange: p.priceRange,
  compareAtPriceRange: p.compareAtPriceRange,
  rating: p.rating,
  ratingCount: p.ratingCount,
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [brand, setBrand] = useState<Brand | null>(null);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);

  useEffect(() => {
    getBrand().then(setBrand);
    AsyncStorage.multiGet([WKEY, RKEY])
      .then(([w, r]) => {
        if (w[1]) setWishlist(JSON.parse(w[1]));
        if (r[1]) setRecent(JSON.parse(r[1]));
      })
      .catch(() => {});
  }, []);

  const isWished = useCallback((handle: string) => wishlist.some((x) => x.handle === handle), [wishlist]);

  const toggleWish = useCallback((p: Product) => {
    setWishlist((prev) => {
      const next = prev.some((x) => x.handle === p.handle) ? prev.filter((x) => x.handle !== p.handle) : [slim(p), ...prev];
      AsyncStorage.setItem(WKEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const addRecent = useCallback((p: Product) => {
    setRecent((prev) => {
      const next = [slim(p), ...prev.filter((x) => x.handle !== p.handle)].slice(0, 10);
      AsyncStorage.setItem(RKEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return <StoreContext.Provider value={{ brand, wishlist, isWished, toggleWish, recent, addRecent }}>{children}</StoreContext.Provider>;
}
