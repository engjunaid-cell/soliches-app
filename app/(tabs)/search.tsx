import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { Product, getProducts } from "../../src/api";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { Loading, ProductCard } from "../../src/ui";

export default function Search() {
  const t = useT();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setItems([]);
      return;
    }
    setLoading(true);
    const t = setTimeout(() => {
      getProducts({ query: term, sortKey: "RELEVANCE", first: 30 })
        .then((r) => { setItems(r.nodes); setErr(""); })
        .catch((e) => setErr(e.message))
        .finally(() => setLoading(false));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.box}>
        <Ionicons name="search" size={18} color={BRAND.muted} />
        <TextInput
          style={s.input}
          placeholder={t("search_ph")}
          value={q}
          onChangeText={setQ}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      {loading ? (
        <Loading />
      ) : err ? (
        <Text style={s.empty}>{err}</Text>
      ) : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 8 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <ProductCard p={item} />}
          ListEmptyComponent={
            <Text style={s.empty}>{q.trim().length >= 2 ? t("search_none") : t("search_hint")}</Text>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 8, margin: 12, paddingHorizontal: 12, backgroundColor: BRAND.card, borderRadius: 10 },
  input: { flex: 1, height: 46, fontSize: 15 },
  empty: { textAlign: "center", color: BRAND.muted, marginTop: 40, paddingHorizontal: 24 },
});
