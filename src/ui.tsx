import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Product, formatMoney, img, ratingOf } from "./api";
import { BRAND } from "./config";
import { useT } from "./i18n";
import { useStore } from "./store";

export function Button({
  title,
  onPress,
  disabled,
  loading,
  variant = "solid",
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "solid" | "outline" | "whatsapp";
  style?: object;
}) {
  const bg = variant === "solid" ? BRAND.primary : variant === "whatsapp" ? "#25D366" : "#fff";
  const color = variant === "outline" ? BRAND.primary : "#fff";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[s.btn, { backgroundColor: bg, borderColor: BRAND.primary, borderWidth: variant === "outline" ? 1.2 : 0, opacity: disabled ? 0.45 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={color} /> : <Text style={[s.btnText, { color }]}>{title}</Text>}
    </Pressable>
  );
}

export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} name={value >= i ? "star" : value >= i - 0.5 ? "star-half" : "star-outline"} size={size} color="#F5A623" />
      ))}
    </View>
  );
}

export function PriceTag({ p, size = 14 }: { p: Product; size?: number }) {
  const price = p.priceRange.minVariantPrice;
  const cmp = p.compareAtPriceRange.minVariantPrice;
  const onSale = parseFloat(cmp.amount) > parseFloat(price.amount);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <Text style={{ fontSize: size, fontWeight: "700", color: onSale ? BRAND.sale : BRAND.primary }}>{formatMoney(price)}</Text>
      {onSale && <Text style={{ fontSize: size - 2, color: BRAND.muted, textDecorationLine: "line-through" }}>{formatMoney(cmp)}</Text>}
    </View>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const t = useT();
  const { isWished, toggleWish } = useStore();
  const price = parseFloat(p.priceRange.minVariantPrice.amount);
  const cmp = parseFloat(p.compareAtPriceRange.minVariantPrice.amount);
  const off = cmp > price ? Math.round(((cmp - price) / cmp) * 100) : 0;
  const r = ratingOf(p);
  const wished = isWished(p.handle);
  return (
    <Pressable style={s.card} onPress={() => router.push(`/product/${p.handle}`)}>
      <View>
        <Image source={{ uri: img(p.featuredImage?.url, 500) }} style={s.cardImg} contentFit="cover" transition={150} />
        {!p.availableForSale ? (
          <View style={[s.badge, { backgroundColor: "#555" }]}>
            <Text style={s.badgeText}>{t("sold_out")}</Text>
          </View>
        ) : off > 0 ? (
          <View style={s.badge}>
            <Text style={s.badgeText}>-{off}%</Text>
          </View>
        ) : null}
        <Pressable style={s.heart} hitSlop={8} onPress={() => toggleWish(p)}>
          <Ionicons name={wished ? "heart" : "heart-outline"} size={18} color={wished ? BRAND.sale : BRAND.primary} />
        </Pressable>
      </View>
      <Text numberOfLines={2} style={s.cardTitle}>
        {p.title.replace(/^Soliches\s*-\s*/i, "")}
      </Text>
      {r && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Stars value={r.value} size={11} />
          <Text style={{ fontSize: 11, color: BRAND.muted }}>({r.count})</Text>
        </View>
      )}
      <PriceTag p={p} size={13.5} />
    </Pressable>
  );
}

export function SectionHeader({ title, onMore }: { title: string; onMore?: () => void }) {
  const t = useT();
  return (
    <View style={s.secRow}>
      <Text style={s.secTitle}>{title}</Text>
      {onMore && (
        <Pressable onPress={onMore} hitSlop={8}>
          <Text style={s.secMore}>{t("view_all")}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function ProductRail({ title, items, onMore }: { title: string; items: Product[]; onMore?: () => void }) {
  if (!items.length) return null;
  return (
    <View>
      <SectionHeader title={title} onMore={onMore} />
      <FlatList
        horizontal
        data={items}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 10 }}
        renderItem={({ item }) => (
          <View style={{ width: 158 }}>
            <ProductCard p={item} />
          </View>
        )}
      />
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <ActivityIndicator size="large" color={BRAND.primary} />
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useT();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 }}>
      <Text style={{ textAlign: "center", color: BRAND.muted }}>{message}</Text>
      {onRetry && <Button title={t("retry")} onPress={onRetry} variant="outline" />}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 4, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  btnText: { fontSize: 13.5, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
  card: { flex: 1, margin: 5, gap: 3 },
  cardImg: { width: "100%", aspectRatio: 0.75, borderRadius: 4, backgroundColor: BRAND.card },
  cardTitle: { fontSize: 12.5, color: "#222", marginTop: 5, minHeight: 32, lineHeight: 16 },
  badge: { position: "absolute", top: 8, left: 0, backgroundColor: BRAND.sale, paddingHorizontal: 7, paddingVertical: 3 },
  badgeText: { color: "#fff", fontSize: 10.5, fontWeight: "700", letterSpacing: 0.4 },
  heart: { position: "absolute", top: 6, right: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center" },
  secRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 15, paddingTop: 26, paddingBottom: 12 },
  secTitle: { fontSize: 15, fontWeight: "800", letterSpacing: 1.6, textTransform: "uppercase" },
  secMore: { fontSize: 12, fontWeight: "600", textDecorationLine: "underline", color: "#333" },
});
