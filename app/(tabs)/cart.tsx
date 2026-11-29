import { Ionicons } from "@expo/vector-icons";
import { useShopifyCheckoutSheet } from "@shopify/checkout-sheet-kit";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useCallback, useEffect, useRef } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { formatMoney, img } from "../../src/api";
import { useCart } from "../../src/cart";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { Button } from "../../src/ui";

export default function CartScreen() {
  const t = useT();
  const { cart, busy, setQty, remove, refresh, removeCode, clear } = useCart();
  const checkoutKit = useShopifyCheckoutSheet();
  const lines = cart?.lines.nodes ?? [];
  const url = cart?.checkoutUrl;
  const preloaded = useRef<string | null>(null);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  // Cart screen khulte hi checkout pehle se load kar lete hain taake foran khule
  useEffect(() => {
    if (!url || !lines.length) return;
    const key = `${url}|${cart?.totalQuantity}|${cart?.discountCodes.map((d) => d.code).join(",")}`;
    if (preloaded.current === key) return;
    preloaded.current = key;
    try {
      checkoutKit.preload(url);
    } catch {}
  }, [url, lines.length, cart?.totalQuantity, cart?.discountCodes, checkoutKit]);

  useEffect(() => {
    const done = checkoutKit.addEventListener("completed", () => {
      clear(); // order ho gaya: purana cart hata dein
      Alert.alert(t("order_done_t"), t("order_done_m"));
    });
    const closed = checkoutKit.addEventListener("close", () => {
      refresh();
    });
    return () => {
      done?.remove();
      closed?.remove();
    };
  }, [checkoutKit, clear, refresh, t]);

  const checkout = async () => {
    if (!url) return;
    try {
      // Shopify ka checkout app ke andar native sheet mein (COD / bank deposit / online, store settings ke mutabiq)
      checkoutKit.present(url);
    } catch {
      // Checkout Kit na chale to app ke andar browser mein khol dein
      await WebBrowser.openBrowserAsync(url, { toolbarColor: "#ffffff", controlsColor: BRAND.primary });
      refresh();
    }
  };

  if (!lines.length)
    return (
      <View style={s.empty}>
        <Ionicons name="bag-outline" size={46} color="#BBB" />
        <Text style={{ fontSize: 17, fontWeight: "700" }}>{t("cart_empty")}</Text>
        <Button title={t("start_shopping")} onPress={() => router.push("/(tabs)/shop")} />
      </View>
    );

  const code = cart!.discountCodes[0];
  const sub = parseFloat(cart!.cost.subtotalAmount.amount);
  const total = parseFloat(cart!.cost.totalAmount.amount);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 12, gap: 14 }}
        renderItem={({ item: l }) => (
          <View style={s.line}>
            <Pressable onPress={() => router.push(`/product/${l.merchandise.product.handle}`)}>
              <Image source={{ uri: img(l.merchandise.image?.url, 300) }} style={s.img} contentFit="cover" />
            </Pressable>
            <View style={{ flex: 1, gap: 4 }}>
              <Text numberOfLines={2} style={{ fontWeight: "600", lineHeight: 19 }}>{l.merchandise.product.title.replace(/^Soliches\s*-\s*/i, "")}</Text>
              {l.merchandise.title !== "Default Title" && <Text style={{ color: BRAND.muted, fontSize: 13 }}>{l.merchandise.title}</Text>}
              <Text style={{ fontWeight: "800" }}>{formatMoney(l.cost.totalAmount)}</Text>
              <View style={s.qty}>
                <Pressable disabled={busy} onPress={() => setQty(l.id, l.quantity - 1)} style={s.qBtn}><Text style={s.qTxt}>−</Text></Pressable>
                <Text style={{ minWidth: 26, textAlign: "center", fontWeight: "700" }}>{l.quantity}</Text>
                <Pressable disabled={busy} onPress={() => setQty(l.id, l.quantity + 1)} style={s.qBtn}><Text style={s.qTxt}>+</Text></Pressable>
                <Pressable
                  disabled={busy}
                  onPress={() => Alert.alert(t("remove_q"), l.merchandise.product.title, [{ text: t("no") }, { text: t("yes"), style: "destructive", onPress: () => remove(l.id) }])}
                  style={{ marginLeft: "auto", padding: 6 }}
                >
                  <Ionicons name="trash-outline" size={19} color="#777" />
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />
      <View style={s.footer}>
        {code && (
          <View style={s.row}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1 }}>
              <Ionicons name="pricetag" size={15} color={code.applicable ? "#1E8E3E" : BRAND.sale} />
              <Text style={{ fontSize: 13, fontWeight: "700" }}>{t("discount")}: {code.code}</Text>
              <Pressable hitSlop={8} onPress={removeCode}><Ionicons name="close-circle" size={17} color="#999" /></Pressable>
            </View>
            {code.applicable && sub > total && <Text style={{ color: "#1E8E3E", fontWeight: "700" }}>− Rs {Math.round(sub - total).toLocaleString("en-US")}</Text>}
          </View>
        )}
        {code && !code.applicable && <Text style={{ fontSize: 12, color: BRAND.sale }}>{t("coupon_bad")}</Text>}
        <View style={s.row}>
          <Text style={{ fontSize: 15 }}>{t("subtotal")}</Text>
          <Text style={{ fontSize: 18, fontWeight: "800" }}>{formatMoney(cart!.cost.totalAmount)}</Text>
        </View>
        <Text style={{ fontSize: 12, color: BRAND.muted }}>{t("cart_note")}</Text>
        <Button title={t("checkout")} onPress={checkout} loading={busy} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  line: { flexDirection: "row", gap: 12 },
  img: { width: 86, height: 112, borderRadius: 4, backgroundColor: BRAND.card },
  qty: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  qBtn: { width: 34, height: 34, borderRadius: 4, borderWidth: 1, borderColor: "#CFCFCF", alignItems: "center", justifyContent: "center" },
  qTxt: { fontSize: 18, fontWeight: "600" },
  footer: { padding: 14, gap: 8, borderTopWidth: 1, borderTopColor: BRAND.line, backgroundColor: "#fff" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
