import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useCallback } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { formatMoney } from "../../src/api";
import { useCart } from "../../src/cart";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { Button } from "../../src/ui";

export default function CartScreen() {
  const t = useT();
  const { cart, busy, setQty, remove, refresh } = useCart();
  const lines = cart?.lines.nodes ?? [];

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const checkout = async () => {
    if (!cart) return;
    // Shopify ka apna secure checkout (COD / bank deposit / online payment sab store settings ke mutabiq)
    await WebBrowser.openBrowserAsync(cart.checkoutUrl, { toolbarColor: "#ffffff", controlsColor: BRAND.primary });
    refresh(); // order place hone ke baad cart khali ho jata hai
  };

  if (!lines.length)
    return (
      <View style={s.empty}>
        <Text style={{ fontSize: 40 }}>🛍️</Text>
        <Text style={{ fontSize: 17, fontWeight: "700" }}>{t("cart_empty")}</Text>
        <Button title={t("start_shopping")} onPress={() => router.push("/(tabs)/shop")} />
      </View>
    );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 12, gap: 12 }}
        renderItem={({ item: l }) => (
          <View style={s.line}>
            <Pressable onPress={() => router.push(`/product/${l.merchandise.product.handle}`)}>
              <Image source={{ uri: l.merchandise.image?.url }} style={s.img} contentFit="cover" />
            </Pressable>
            <View style={{ flex: 1, gap: 4 }}>
              <Text numberOfLines={2} style={{ fontWeight: "700" }}>{l.merchandise.product.title}</Text>
              {l.merchandise.title !== "Default Title" && <Text style={{ color: BRAND.muted, fontSize: 13 }}>{l.merchandise.title}</Text>}
              <Text style={{ fontWeight: "700" }}>{formatMoney(l.cost.totalAmount)}</Text>
              <View style={s.qty}>
                <Pressable disabled={busy} onPress={() => setQty(l.id, l.quantity - 1)} style={s.qBtn}><Text style={s.qTxt}>−</Text></Pressable>
                <Text style={{ minWidth: 26, textAlign: "center", fontWeight: "700" }}>{l.quantity}</Text>
                <Pressable disabled={busy} onPress={() => setQty(l.id, l.quantity + 1)} style={s.qBtn}><Text style={s.qTxt}>+</Text></Pressable>
                <Pressable
                  disabled={busy}
                  onPress={() => Alert.alert(t("remove_q"), l.merchandise.product.title, [{ text: t("no") }, { text: t("yes"), style: "destructive", onPress: () => remove(l.id) }])}
                  style={{ marginLeft: "auto", padding: 6 }}
                >
                  <Text style={{ color: BRAND.danger, fontWeight: "600" }}>{t("remove")}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />
      <View style={s.footer}>
        <View style={s.row}>
          <Text style={{ fontSize: 15 }}>{t("subtotal")}</Text>
          <Text style={{ fontSize: 17, fontWeight: "800" }}>{formatMoney(cart!.cost.subtotalAmount)}</Text>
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
  img: { width: 86, height: 108, borderRadius: 8, backgroundColor: BRAND.card },
  qty: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  qBtn: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: "#CCC", alignItems: "center", justifyContent: "center" },
  qTxt: { fontSize: 18, fontWeight: "700" },
  footer: { padding: 14, gap: 8, borderTopWidth: 1, borderTopColor: "#E6E6E6", backgroundColor: "#fff" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
