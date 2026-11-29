import * as Notifications from "expo-notifications";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BRAND } from "../src/config";
import { CartProvider } from "../src/cart";
import { LangProvider, useT } from "../src/i18n";
import { StoreProvider } from "../src/store";
import { AccountProvider } from "../src/account";
import { ShopifyCheckoutSheetProvider } from "@shopify/checkout-sheet-kit";

export default function RootLayout() {
  return (
    <LangProvider>
      <Shell />
    </LangProvider>
  );
}

function Shell() {
  const t = useT();
  useEffect(() => {
    // Notification tap par data.handle ho to seedha product khulega, data.collection ho to collection
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const d: any = r.notification.request.content.data ?? {};
      if (d.screen === "rewards") router.push("/rewards");
      else if (d.handle) router.push(`/product/${d.handle}`);
      else if (d.collection) router.push(`/collection/${d.collection}`);
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <ShopifyCheckoutSheetProvider>
      <StoreProvider>
      <AccountProvider>
      <CartProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: BRAND.primary,
            headerStyle: { backgroundColor: BRAND.bg },
            headerShadowVisible: false,
            headerTitleAlign: "center",
            headerTitleStyle: { fontSize: 15, fontWeight: "700" },
            headerBackButtonDisplayMode: "minimal",
            contentStyle: { backgroundColor: BRAND.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="product/[handle]" options={{ title: "" }} />
          <Stack.Screen name="collection/[handle]" options={{ title: "" }} />
          <Stack.Screen name="track" options={{ title: t("trk_title") }} />
          <Stack.Screen name="search" options={{ title: t("tab_search") }} />
          <Stack.Screen name="web" options={{ title: "" }} />
          <Stack.Screen name="size-guide" options={{ title: t("size_guide") }} />
          <Stack.Screen name="rewards" options={{ title: t("rw_title") }} />
        </Stack>
      </CartProvider>
      </AccountProvider>
      </StoreProvider>
      </ShopifyCheckoutSheetProvider>
    </SafeAreaProvider>
  );
}
