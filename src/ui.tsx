import { Image } from "expo-image";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Product, formatMoney } from "./api";
import { BRAND } from "./config";

export function Button({
  title,
  onPress,
  disabled,
  loading,
  variant = "solid",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "solid" | "outline" | "whatsapp";
}) {
  const bg = variant === "solid" ? BRAND.primary : variant === "whatsapp" ? "#25D366" : "transparent";
  const color = variant === "outline" ? BRAND.primary : "#fff";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[s.btn, { backgroundColor: bg, borderColor: BRAND.primary, borderWidth: variant === "outline" ? 1.5 : 0, opacity: disabled ? 0.45 : 1 }]}
    >
      {loading ? <ActivityIndicator color={color} /> : <Text style={[s.btnText, { color }]}>{title}</Text>}
    </Pressable>
  );
}

export function PriceTag({ p, size = 14 }: { p: Product; size?: number }) {
  const price = p.priceRange.minVariantPrice;
  const cmp = p.compareAtPriceRange.minVariantPrice;
  const onSale = parseFloat(cmp.amount) > parseFloat(price.amount);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <Text style={{ fontSize: size, fontWeight: "700", color: onSale ? BRAND.danger : BRAND.primary }}>{formatMoney(price)}</Text>
      {onSale && <Text style={{ fontSize: size - 2, color: BRAND.muted, textDecorationLine: "line-through" }}>{formatMoney(cmp)}</Text>}
    </View>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const price = parseFloat(p.priceRange.minVariantPrice.amount);
  const cmp = parseFloat(p.compareAtPriceRange.minVariantPrice.amount);
  const off = cmp > price ? Math.round(((cmp - price) / cmp) * 100) : 0;
  return (
    <Pressable style={s.card} onPress={() => router.push(`/product/${p.handle}`)}>
      <View>
        <Image source={{ uri: p.featuredImage?.url }} style={s.cardImg} contentFit="cover" transition={150} />
        {off > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>-{off}%</Text>
          </View>
        )}
        {!p.availableForSale && (
          <View style={[s.badge, { backgroundColor: BRAND.muted }]}>
            <Text style={s.badgeText}>Sold out</Text>
          </View>
        )}
      </View>
      <Text numberOfLines={2} style={s.cardTitle}>
        {p.title}
      </Text>
      <PriceTag p={p} />
    </Pressable>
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
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 }}>
      <Text style={{ textAlign: "center", color: BRAND.muted }}>{message}</Text>
      {onRetry && <Button title="Dobara koshish karein" onPress={onRetry} variant="outline" />}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  btnText: { fontSize: 15, fontWeight: "700", letterSpacing: 0.3 },
  card: { flex: 1, margin: 6, gap: 4 },
  cardImg: { width: "100%", aspectRatio: 0.8, borderRadius: 10, backgroundColor: BRAND.card },
  cardTitle: { fontSize: 13, color: BRAND.primary, marginTop: 4, minHeight: 34 },
  badge: { position: "absolute", top: 8, left: 8, backgroundColor: BRAND.danger, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
