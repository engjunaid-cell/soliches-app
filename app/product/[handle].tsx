import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Dimensions, FlatList, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Product, Review, Variant, formatMoney, getProduct, getRecommendations, getReviews, img, ratingOf } from "../../src/api";
import { useCart } from "../../src/cart";
import { BRAND, SHOP_DOMAIN, SIZE_CHART_URL, WHATSAPP_NUMBER } from "../../src/config";
import { HtmlBlock } from "../../src/html";
import { useT } from "../../src/i18n";
import { useStore } from "../../src/store";
import { Button, ErrorView, Loading, ProductRail, Stars } from "../../src/ui";

const W = Dimensions.get("window").width;

function SizeChart() {
  const [ratio, setRatio] = useState(0.8);
  return (
    <Image
      source={{ uri: SIZE_CHART_URL }}
      style={{ width: "100%", aspectRatio: ratio, backgroundColor: BRAND.card }}
      contentFit="contain"
      onLoad={(e) => e.source?.height && setRatio(e.source.width / e.source.height)}
    />
  );
}

function Accordion({ title, open: initial = false, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(initial);
  return (
    <View style={s.acc}>
      <Pressable style={s.accHead} onPress={() => setOpen((o) => !o)}>
        <Text style={s.accTitle}>{title}</Text>
        <Ionicons name={open ? "remove" : "add"} size={20} color={BRAND.primary} />
      </Pressable>
      {open && <View style={{ paddingBottom: 14 }}>{children}</View>}
    </View>
  );
}

export default function ProductScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { add, busy } = useCart();
  const { isWished, toggleWish, addRecent } = useStore();
  const [p, setP] = useState<Product | null>(null);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [idx, setIdx] = useState(0);
  const [recs, setRecs] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const load = () => {
    setErr("");
    getProduct(handle!)
      .then((r) => {
        if (!r) return setErr("Product not found.");
        setP(r);
        addRecent(r);
        const first = r.variants?.nodes.find((v) => v.availableForSale) ?? r.variants?.nodes[0];
        if (first) setSel(Object.fromEntries(first.selectedOptions.map((o) => [o.name, o.value])));
        getRecommendations(r.id).then(setRecs);
        getReviews(r.id).then(setReviews);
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
  const onSale = !!cmp && parseFloat(cmp.amount) > parseFloat(price.amount);
  const saveAmt = onSale ? parseFloat(cmp!.amount) - parseFloat(price.amount) : 0;
  const savePct = onSale ? Math.round((saveAmt / parseFloat(cmp!.amount)) * 100) : 0;
  const rating = ratingOf(p);
  const wished = isWished(p.handle);
  const title = p.title.replace(/^Soliches\s*-\s*/i, "");
  const canBuy = !!variant?.availableForSale;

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
      else Alert.alert(t("added"), title, [{ text: t("keep_shopping") }, { text: t("view_cart"), onPress: () => router.push("/(tabs)/cart") }]);
    } catch (e: any) {
      Alert.alert(t("add_failed"), e.message);
    }
  };

  const url = `https://${SHOP_DOMAIN}/products/${p.handle}`;
  const ask = () => Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Assalam o Alaikum, I want to ask about "${title}". ${url}`)}`);

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 18 }}>
              <Pressable hitSlop={8} onPress={() => Share.share({ message: `${title} ${url}` })}>
                <Ionicons name="share-social-outline" size={22} color={BRAND.primary} />
              </Pressable>
              <Pressable hitSlop={8} onPress={() => toggleWish(p)}>
                <Ionicons name={wished ? "heart" : "heart-outline"} size={23} color={wished ? BRAND.sale : BRAND.primary} />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View>
          <FlatList
            horizontal
            pagingEnabled
            data={images}
            keyExtractor={(i) => i.url}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / W))}
            renderItem={({ item }) => <Image source={{ uri: img(item.url, 1000) }} style={{ width: W, aspectRatio: 0.8, backgroundColor: BRAND.card }} contentFit="cover" />}
          />
          {images.length > 1 && (
            <View style={s.counter}>
              <Text style={{ color: "#fff", fontSize: 11, fontWeight: "600" }}>{idx + 1} / {images.length}</Text>
            </View>
          )}
          {onSale && (
            <View style={s.saleTag}>
              <Text style={{ color: "#fff", fontSize: 11.5, fontWeight: "800", letterSpacing: 0.5 }}>-{savePct}%</Text>
            </View>
          )}
        </View>

        <View style={{ padding: 16, gap: 12 }}>
          <Text style={s.title}>{title}</Text>
          {rating && (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Stars value={rating.value} size={14} />
              <Text style={{ fontSize: 12.5, color: BRAND.muted }}>{rating.value.toFixed(1)} ({rating.count} {t("reviews_word")})</Text>
            </View>
          )}
          <View style={{ flexDirection: "row", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
            <Text style={[s.price, onSale && { color: BRAND.sale }]}>{formatMoney(price)}</Text>
            {onSale && <Text style={s.cmp}>{formatMoney(cmp)}</Text>}
            {onSale && <Text style={s.save}>{t("you_save")} Rs {Math.round(saveAmt).toLocaleString("en-US")}</Text>}
          </View>

          {showOptions.map((o) => (
            <View key={o.name} style={{ gap: 8, marginTop: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={s.opt}>{o.name}: <Text style={{ fontWeight: "400" }}>{sel[o.name]}</Text></Text>
                {/size/i.test(o.name) && (
                  <Pressable hitSlop={8} onPress={() => router.push("/size-guide")}>
                    <Text style={s.link}>{t("size_guide")}</Text>
                  </Pressable>
                )}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {o.values.map((v) => {
                  const on = sel[o.name] === v;
                  const ok = isAvail(o.name, v);
                  return (
                    <Pressable key={v} onPress={() => setSel((s0) => ({ ...s0, [o.name]: v }))} style={[s.pill, on && s.pillOn, !ok && { opacity: 0.35 }]}>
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

          <View style={s.perks}>
            {([["cube-outline", "pol_delivery"], ["refresh-outline", "pol_return"], ["cash-outline", "cod"]] as const).map(([ic, k]) => (
              <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Ionicons name={ic} size={17} color="#333" />
                <Text style={{ fontSize: 12.5, color: "#333" }}>{t(k)}</Text>
              </View>
            ))}
          </View>

          <Pressable style={s.waRow} onPress={ask}>
            <Ionicons name="logo-whatsapp" size={19} color="#25D366" />
            <Text style={{ fontWeight: "600", fontSize: 13 }}>{t("ask_wa")}</Text>
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 16 }}>
          {!!(p.descriptionHtml || p.description) && (
            <Accordion title={t("product_details")} open>
              {p.descriptionHtml ? <HtmlBlock html={p.descriptionHtml} /> : <Text style={{ lineHeight: 21, color: "#333" }}>{p.description}</Text>}
            </Accordion>
          )}
          <Accordion title={t("size_guide")}>
            <SizeChart />
          </Accordion>
          <Accordion title={t("delivery_returns")}>
            {["pol_delivery", "pol_return", "cod"].map((k) => (
              <Text key={k} style={{ fontSize: 13.5, lineHeight: 22, color: "#333" }}>• {t(k)}</Text>
            ))}
          </Accordion>
        </View>

        {reviews.length > 0 && (
          <View style={{ paddingHorizontal: 16, paddingTop: 22 }}>
            <Text style={s.h}>{t("reviews")}</Text>
            {rating && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <Text style={{ fontSize: 30, fontWeight: "800" }}>{rating.value.toFixed(1)}</Text>
                <View>
                  <Stars value={rating.value} size={15} />
                  <Text style={{ fontSize: 12, color: BRAND.muted, marginTop: 2 }}>{t("based_on")} {rating.count} {t("reviews_word")}</Text>
                </View>
              </View>
            )}
            {reviews.map((r, i) => (
              <View key={i} style={s.review}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Stars value={r.score} size={13} />
                  <Text style={{ fontSize: 11, color: BRAND.muted }}>{r.date}</Text>
                </View>
                {!!r.title && <Text style={{ fontWeight: "700", marginTop: 6 }}>{r.title}</Text>}
                {!!r.body && <Text style={{ color: "#333", marginTop: 3, lineHeight: 20 }}>{r.body}</Text>}
                <Text style={{ fontSize: 12, color: BRAND.muted, marginTop: 6 }}>{r.author || "Customer"} · {t("verified")}</Text>
              </View>
            ))}
          </View>
        )}

        <ProductRail title={t("you_may_like")} items={recs} />
      </ScrollView>

      <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Button title={t("add_cart")} variant="outline" onPress={() => addToCart(false)} disabled={!canBuy} style={{ flex: 1 }} />
        <Button title={canBuy ? t("buy_now") : t("sold_out")} onPress={() => addToCart(true)} disabled={!canBuy} loading={busy} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  counter: { position: "absolute", bottom: 12, right: 12, backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  saleTag: { position: "absolute", top: 14, left: 0, backgroundColor: BRAND.sale, paddingHorizontal: 10, paddingVertical: 5 },
  title: { fontSize: 18, fontWeight: "700", lineHeight: 24, letterSpacing: 0.2 },
  price: { fontSize: 20, fontWeight: "800" },
  cmp: { fontSize: 14.5, color: BRAND.muted, textDecorationLine: "line-through" },
  save: { fontSize: 12, fontWeight: "700", color: "#1E8E3E", backgroundColor: "#E8F5EC", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 3, overflow: "hidden" },
  opt: { fontWeight: "700", fontSize: 13, letterSpacing: 0.4 },
  link: { fontSize: 12.5, textDecorationLine: "underline", fontWeight: "600" },
  pill: { minWidth: 52, paddingHorizontal: 14, paddingVertical: 11, borderWidth: 1, borderColor: "#CFCFCF", borderRadius: 3, alignItems: "center" },
  pillOn: { backgroundColor: BRAND.primary, borderColor: BRAND.primary },
  pillText: { fontWeight: "600", fontSize: 13 },
  qtyRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  qty: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#CFCFCF", borderRadius: 3 },
  qBtn: { width: 40, height: 38, alignItems: "center", justifyContent: "center" },
  qTxt: { fontSize: 19, fontWeight: "600" },
  perks: { borderWidth: 1, borderColor: BRAND.line, borderRadius: 4, padding: 13, gap: 9, marginTop: 4 },
  waRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderWidth: 1, borderColor: BRAND.line, borderRadius: 4 },
  acc: { borderTopWidth: 1, borderTopColor: BRAND.line },
  accHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16 },
  accTitle: { fontSize: 13, fontWeight: "800", letterSpacing: 1.4, textTransform: "uppercase" },
  h: { fontSize: 15, fontWeight: "800", letterSpacing: 1.6, textTransform: "uppercase", marginBottom: 12 },
  review: { borderTopWidth: 1, borderTopColor: BRAND.line, paddingVertical: 14 },
  bar: { flexDirection: "row", gap: 10, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: BRAND.line, backgroundColor: "#fff" },
});
