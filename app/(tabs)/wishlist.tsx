import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { FlatList, Text, View } from "react-native";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { useStore } from "../../src/store";
import { Button, ProductCard } from "../../src/ui";

export default function Wishlist() {
  const t = useT();
  const { wishlist } = useStore();
  if (!wishlist.length)
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 28 }}>
        <Ionicons name="heart-outline" size={46} color="#BBB" />
        <Text style={{ fontSize: 16, fontWeight: "700" }}>{t("wishlist_empty")}</Text>
        <Text style={{ color: BRAND.muted, textAlign: "center" }}>{t("wishlist_hint")}</Text>
        <Button title={t("start_shopping")} onPress={() => router.push("/(tabs)/shop")} />
      </View>
    );
  return (
    <FlatList
      data={wishlist}
      numColumns={2}
      keyExtractor={(p) => p.handle}
      contentContainerStyle={{ padding: 8 }}
      renderItem={({ item }) => <ProductCard p={item} />}
    />
  );
}
