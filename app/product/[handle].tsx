import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Dimensions, FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Product, Variant, formatMoney, getProduct } from "../../src/api";
import { useCart } from "../../src/cart";
import { BRAND, WHATSAPP_NUMBER } from "../../src/config";
import { useT } from "../../src/i18n";
import { Button, ErrorView, Loading } from "../../src/ui";

const W = Dimensions.get("window").width;

export default function ProductScreen() {
  const t = useT();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { add, busy } = useCart();
  const [p, setP] = useState<Product | null>(null);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [idx, setIdx] = useState(0);

  const load = () => {
    setErr("");
    getProduct(handle!)
      .then((r) => {
        if (!r) return setErr("Product nahi mila.");
        setP(r);
        const first = r.variants?.nodes.find((v) => v.availableForSale) ?? r.variants?.nodes[0];
        if (first) setSel(Object.fromEntries(first.selectedOptions.map((o) => [o.name, o.value])));
      })
      .catch((e) => setErr(e.message));
  };
  useEffect(load, [handle]);

  const variant: Variant | undefined = useMemo(
    () => p?.variants?.nodes.find((v) => v.selectedOptions.every((o) => sel[o.name] === o.value)),
    [p, sel]
  );

  if (err) return <ErrorView message={err} onRetry={load} />;
  if (!p) return <Loading />;

  const images = p.images?.nodes.length ? p.images.nodes : p.featuredImage ? [p.featuredImage] : [];
  const showOptions = p.options?.filter((o) => !(o.name === "Title" && o.values[0] === "Default Title")) ?? [];
  const price = variant?.price ?? p.priceRange.minVariantPrice;
  const cmp = variant?.compareAtPrice;
  const onSale = cmp && parseFloat(cmp.amount) > parseFloat(price.amount);

  const isAvail = (name: string, value: string) =>
    !!p.variants?.nodes.some(
      (v) => v.availableForSale && v.selectedOptions.some((o) => o.name === name && o.value === value) &&
        v.selectedOptions.every((o) => o.name === name || sel[o.name] === o.value)
    );

  const addToCart = async (goCart: boolean) => {
    if (!variant) return Alert.alert(t("select_option"), t("not_available"));
    try {
      await add(variant.id, qty);
      if (goCart) router.push("/(tabs)/cart");
      else Alert.alert(t("added"), p.title, [{ text: t("keep_shopping") }, { text: t("view_cart"), onPress: () => router.push("/(tabs)/cart") }]);
    } catch (e: any) {
      Alert.alert(t("add_failed"), e.message);
    }
  };

  const ask = () =>
    Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Assalam o Alaikum, mujhe "${p.title}" ke baare mein poochna hai.`)}`);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: p.title.length > 24 ? p.title.slice(0, 24) + "…" : p.title }} />
      <ScrollView>
        <FlatList
          horizontal
          pagingEnabled
          data={images}
          keyExtractor={(i) => i.url}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / W))}
          renderItem={({ item }) => <Image source={{ uri: item.url }} style={{ width: W, aspectRatio: 0.85 }} contentFit="cover" />}
        />
        {images.length > 1 && (
          <View style={s.dots}>
            {images.map((_, i) => (
              <View key={i} style={[s.dot, i === idx && { backgroundColor: BRAND.primary }]} />
            ))}
          </View>
        )}

        <View style={{ padding: 16, gap: 10 }}>
          <Text style={s.title}>{p.title}</Text>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "baseline" }}>
            <Text style={[s.price, onSale && { color: BRAND.danger }]}>{formatMoney(price)}</Text>
            {onSale && <Text style={s.cmp}>{formatMoney(cmp)}</Text>}
          </View>

          {showOptions.map((o) => (
            <View key={o.name} style={{ gap: 6 }}>
              <Text style={s.opt}>{o.name}: <Text style={{ fontWeight: "400" }}>{sel[o.name]}</Text></Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {o.values.map((v) => {
                  const on = sel[o.name] === v;
                  const ok = isAvail(o.name, v);
                  return (
                    <Pressable
                      key={v}
                      onPress={() => setSel((s0) => ({ ...s0, [o.name]: v }))}
                      style={[s.pill, on && s.pillOn, !ok && { opacity: 0.4 }]}
                    >
                      <Text style={[s.pillText, on && { color: "#fff" }, !ok && { textDecorationLine: "line-through" }]}>{v}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}

          <View style={s.qtyRow}>
            <Text style={s.opt}>{t("quantity")}</Text>
            <View style={s.qty}>
              <Pressable onPress={() => setQty((q) => Math.max(1, q - 1))} style={s.qBtn}><Text style={s.qTxt}>−</Text></Pressable>
              <Text style={{ minWidth: 28, textAlign: "center", fontWeight: "700" }}>{qty}</Text>
              <Pressable onPress={() => setQty((q) => Math.min(10, q + 1))} style={s.qBtn}><Text style={s.qTxt}>+</Text></Pressable>
            </View>
          </View>

          <View style={{ gap: 10, marginTop: 6 }}>
            <Button title={variant?.availableForSale ? t("buy_now") : t("sold_out")} onPress={() => addToCart(true)} disabled={!variant?.availableForSale} loading={busy} />
            <Button title={t("add_cart")} variant="outline" onPress={() => addToCart(false)} disabled={!variant?.availableForSale} />
            <Button title={t("ask_wa")} variant="whatsapp" onPress={ask} />
          </View>

          <View style={s.policy}>
            {["pol_delivery", "pol_return", "pol_size"].map((k) => <Text key={k} style={{ fontSize: 13 }}>✓ {t(k)}</Text>)}
          </View>

          {!!p.description && (
            <View>
              <Text style={s.h}>{t("details")}</Text>
              <Text style={{ lineHeight: 21, color: "#333" }}>{p.description}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, paddingTop: 10 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#D0D0D0" },
  title: { fontSize: 20, fontWeight: "800" },
  price: { fontSize: 20, fontWeight: "800" },
  cmp: { fontSize: 15, color: BRAND.muted, textDecorationLine: "line-through" },
  opt: { fontWeight: "700", fontSize: 14 },
  pill: { minWidth: 48, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5, borderColor: "#CCC", borderRadius: 8, alignItems: "center" },
  pillOn: { backgroundColor: BRAND.primary, borderColor: BRAND.primary },
  pillText: { fontWeight: "600" },
  qtyRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  qty: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#CCC", borderRadius: 8 },
  qBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  qTxt: { fontSize: 20, fontWeight: "700" },
  policy: { backgroundColor: BRAND.card, borderRadius: 10, padding: 12, gap: 4 },
  h: { fontSize: 16, fontWeight: "800", marginBottom: 6, marginTop: 4 },
});
