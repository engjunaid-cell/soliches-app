import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { BACKEND_URL } from "./config";
import { registerForPush } from "./push";

const KEY = "soliches_user";

export type User = { name: string; phone: string };
export type Reward = { id: string; title: string; note: string; code: string; expires: string; orderNo: string; used: boolean };

type Ctx = {
  user: User | null;
  rewards: Reward[];
  loadingRewards: boolean;
  backendReady: boolean;
  signUp: (name: string, phone: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshRewards: () => Promise<void>;
};

const AccountContext = createContext<Ctx>(null as unknown as Ctx);
export const useAccount = () => useContext(AccountContext);

/** 0300-1234567, +92 300 1234567 waghera sab ko 03001234567 bana deta hai. */
export function normalizePhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  const last10 = d.slice(-10);
  return last10.length === 10 && last10.startsWith("3") ? "0" + last10 : "";
}

async function post(body: Record<string, unknown>) {
  if (!BACKEND_URL) return null;
  // text/plain: Apps Script web app ke saath preflight ke baghair chalta hai
  const res = await fetch(BACKEND_URL, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) });
  return res.json();
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loadingRewards, setLoadingRewards] = useState(false);

  const sync = useCallback(async (u: User | null) => {
    // token har launch par bhejte hain taake account ke baghair bhi offers ki notification mil sake
    try {
      const token = await registerForPush();
      if (token || u) await post({ action: "register", token: token ?? "", name: u?.name ?? "", phone: u?.phone ?? "" });
    } catch {}
  }, []);

  const loadRewards = useCallback(async (u: User | null) => {
    if (!u || !BACKEND_URL) return setRewards([]);
    setLoadingRewards(true);
    try {
      const r = await fetch(`${BACKEND_URL}?action=rewards&phone=${encodeURIComponent(u.phone)}`);
      const j = await r.json();
      setRewards(Array.isArray(j.rewards) ? j.rewards : []);
    } catch {
      /* offline: purani list rehne dein */
    } finally {
      setLoadingRewards(false);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        const u: User | null = v ? JSON.parse(v) : null;
        setUser(u);
        sync(u);
        loadRewards(u);
      })
      .catch(() => sync(null));
  }, [sync, loadRewards]);

  const signUp = async (name: string, phone: string) => {
    const u = { name: name.trim(), phone };
    await AsyncStorage.setItem(KEY, JSON.stringify(u));
    setUser(u);
    await sync(u);
    await loadRewards(u);
  };

  const signOut = async () => {
    await AsyncStorage.removeItem(KEY);
    setUser(null);
    setRewards([]);
  };

  return (
    <AccountContext.Provider value={{ user, rewards, loadingRewards, backendReady: !!BACKEND_URL, signUp, signOut, refreshRewards: () => loadRewards(user) }}>
      {children}
    </AccountContext.Provider>
  );
}
