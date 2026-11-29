import { Stack, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Product, getCollectionProducts } from "../../src/api";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { ErrorView, Loading, ProductCard } from "../../src/ui";

const SORTS = [
  { label: "sort_featured", key: "COLLECTION_DEFAULT", rev: false },
  { label: "sort_low", key: "PRICE", rev: false },
  { label: "sort_high", key: "PRICE", rev: true },
  { label: "sort_new", key: "CREATED", rev: true },
] as const;

export default function CollectionScreen() {
  const t = useT();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const [title, setTitle] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [sort, setSort] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(
    async (reset: boolean, after: string | null = null) => {
      try {
        const sv = SORTS[sort];
        const c = await getCollectionProducts(handle!, after, sv.key, sv.rev);
        if (!c) return setErr("Collection nahi mili.");
        setTitle(c.title);
        setItems((prev) => (reset ? c.products.nodes : [...prev, ...c.products.nodes]));
        setCursor(c.products.pageInfo.endCursor);
        setMore(c.products.pageInfo.hasNextPage);
        setErr("");
      } catch (e: any) {
        setErr(e.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [handle, sort]
  );

  useEffect(() => {
    setLoading(true);
    load(true);
  }, [load]);

  if (loading) return <Loading />;
  if (err && !items.length) return <ErrorView message={err} onRetry={() => load(true)} />;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title }} />
      <View style={s.sortRow}>
        {SORTS.map((x, i) => (
          <Pressable key={x.label} onPress={() => setSort(i)} style={[s.sortChip, sort === i && s.sortOn]}>
            <Text style={[s.sortText, sort === i && { color: "#fff" }]}>{t(x.label)}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: 8 }}
        renderItem={({ item }) => <ProductCard p={item} />}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (more && !loadingMore) {
            setLoadingMore(true);
            load(false, cursor);
          }
        }}
        ListFooterComponent={loadingMore ? <ActivityIndicator style={{ margin: 16 }} /> : undefined}
        ListEmptyComponent={<Text style={{ textAlign: "center", marginTop: 40, color: BRAND.muted }}>{t("col_empty")}</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  sortRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 12, paddingBottom: 6 },
  sortChip: { borderWidth: 1, borderColor: "#CCC", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  sortOn: { backgroundColor: BRAND.primary, borderColor: BRAND.primary },
  sortText: { fontSize: 12, fontWeight: "600" },
});
