import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Collection, getCollections } from "../../src/api";
import { BRAND } from "../../src/config";
import { ErrorView, Loading } from "../../src/ui";

export default function Shop() {
  const [cols, setCols] = useState<Collection[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => {
    setErr("");
    getCollections().then(setCols).catch((e) => setErr(e.message));
  }, []);
  useEffect(load, [load]);

  if (err) return <ErrorView message={err} onRetry={load} />;
  if (!cols) return <Loading />;
  return (
    <FlatList
      data={cols}
      numColumns={2}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{ padding: 8 }}
      renderItem={({ item }) => (
        <Pressable style={s.tile} onPress={() => router.push(`/collection/${item.handle}`)}>
          {item.image?.url ? (
            <Image source={{ uri: item.image.url }} style={s.img} contentFit="cover" />
          ) : (
            <View style={[s.img, { backgroundColor: BRAND.card }]} />
          )}
          <View style={s.label}>
            <Text style={s.title} numberOfLines={2}>{item.title}</Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const s = StyleSheet.create({
  tile: { flex: 1, margin: 6, borderRadius: 12, overflow: "hidden" },
  img: { width: "100%", aspectRatio: 1 },
  label: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.45)", padding: 10 },
  title: { color: "#fff", fontWeight: "700" },
});
