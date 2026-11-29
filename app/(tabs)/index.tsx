import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Collection, Product, getCollections, getProducts } from "../../src/api";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { ErrorView, Loading, ProductCard } from "../../src/ui";

export default function Home() {
  const t = useT();
  const [cols, setCols] = useState<Collection[]>([]);
  const [best, setBest] = useState<Product[]>([]);
  const [fresh, setFresh] = useState<Product[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setErr("");
      const [c, b, n] = await Promise.all([
        getCollections(),
        getProducts({ sortKey: "BEST_SELLING", first: 8 }),
        getProducts({ sortKey: "CREATED_AT", reverse: true, first: 8 }),
      ]);
      setCols(c);
      setBest(b.nodes);
      setFresh(n.nodes);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (err) return <ErrorView message={err} onRetry={load} />;

  const hero = fresh[0];
  return (
    <ScrollView
      style={{ flex: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
    >
      {hero && (
        <Pressable onPress={() => router.push(`/product/${hero.handle}`)}>
          <Image source={{ uri: hero.featuredImage?.url }} style={s.hero} contentFit="cover" />
          <View style={s.heroLabel}>
            <Text style={s.heroSmall}>{t("new_arrival")}</Text>
            <Text style={s.heroTitle} numberOfLines={2}>{hero.title}</Text>
          </View>
        </Pressable>
      )}

      <View style={s.perks}>
        {["pol_delivery", "pol_return", "pol_size"].map((k) => (
          <Text key={k} style={s.perk}>✓ {t(k)}</Text>
        ))}
      </View>

      <Text style={s.h}>{t("collections")}</Text>
      <FlatList
        horizontal
        data={cols}
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
        renderItem={({ item }) => (
          <Pressable style={s.chip} onPress={() => router.push(`/collection/${item.handle}`)}>
            <Text style={s.chipText}>{item.title}</Text>
          </Pressable>
        )}
      />

      <Section title={t("best")} items={best} />
      <Section title={t("new_in")} items={fresh.slice(1)} />
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function Section({ title, items }: { title: string; items: Product[] }) {
  if (!items.length) return null;
  return (
    <View>
      <Text style={s.h}>{title}</Text>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 8 }}
        renderItem={({ item }) => (
          <View style={{ width: 160 }}>
            <ProductCard p={item} />
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  hero: { width: "100%", aspectRatio: 0.9, backgroundColor: BRAND.card },
  heroLabel: { position: "absolute", bottom: 0, left: 0, right: 0, padding: 16, backgroundColor: "rgba(0,0,0,0.35)" },
  heroSmall: { color: "#fff", fontSize: 11, letterSpacing: 2, fontWeight: "700" },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "800", marginTop: 2 },
  perks: { padding: 14, gap: 4, backgroundColor: BRAND.card },
  perk: { fontSize: 12.5, color: BRAND.primary },
  h: { fontSize: 18, fontWeight: "800", paddingHorizontal: 14, paddingTop: 20, paddingBottom: 10 },
  chip: { borderWidth: 1.5, borderColor: BRAND.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  chipText: { fontWeight: "600" },
});
