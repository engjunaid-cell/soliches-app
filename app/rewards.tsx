import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import React from "react";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Reward, useAccount } from "../src/account";
import { useCart } from "../src/cart";
import { BRAND } from "../src/config";
import { useT } from "../src/i18n";
import { Button } from "../src/ui";

export default function Rewards() {
  const t = useT();
  const { user, rewards, loadingRewards, refreshRewards, backendReady } = useAccount();
  const { applyCode } = useCart();

  const use = async (r: Reward) => {
    try {
      const now = await applyCode(r.code);
      Alert.alert(t("rw_applied_t"), now ? t("rw_applied_now") : t("rw_applied_later"), [
        { text: "OK" },
        now ? { text: t("view_cart"), onPress: () => router.push("/(tabs)/cart") } : { text: t("start_shopping"), onPress: () => router.push("/(tabs)/shop") },
      ]);
    } catch (e: any) {
      Alert.alert(t("add_failed"), e.message);
    }
  };

  return (
    <FlatList
      data={rewards}
      keyExtractor={(r) => r.id}
      contentContainerStyle={{ padding: 14, gap: 12, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={loadingRewards} onRefresh={refreshRewards} />}
      ListEmptyComponent={
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 24 }}>
          <Ionicons name="gift-outline" size={46} color="#BBB" />
          <Text style={{ fontSize: 16, fontWeight: "700", textAlign: "center" }}>{t("rw_empty")}</Text>
          <Text style={{ color: BRAND.muted, textAlign: "center", lineHeight: 20 }}>{!user ? t("rw_need_account") : backendReady ? t("rw_empty_hint") : t("rw_soon")}</Text>
        </View>
      }
      renderItem={({ item: r }) => (
        <View style={[s.card, r.used && { opacity: 0.5 }]}>
          <View style={s.left}>
            <Ionicons name="gift" size={26} color="#fff" />
          </View>
          <View style={{ flex: 1, padding: 13, gap: 5 }}>
            <Text style={{ fontWeight: "800", fontSize: 15 }}>{r.title}</Text>
            {!!r.note && <Text style={{ color: "#444", fontSize: 13, lineHeight: 19 }}>{r.note}</Text>}
            {!!r.code && (
              <Pressable
                style={s.code}
                onPress={async () => {
                  await Clipboard.setStringAsync(r.code);
                  Alert.alert(t("rw_copied"), r.code);
                }}
              >
                <Text style={s.codeText}>{r.code}</Text>
                <Ionicons name="copy-outline" size={16} color={BRAND.primary} />
              </Pressable>
            )}
            <Text style={{ color: BRAND.muted, fontSize: 11.5 }}>
              {r.orderNo ? `${t("rw_order")} #${r.orderNo}` : ""}
              {r.orderNo && r.expires ? "  ·  " : ""}
              {r.expires ? `${t("rw_valid")} ${r.expires}` : ""}
            </Text>
            {!!r.code && !r.used && <Button title={t("rw_use")} onPress={() => use(r)} style={{ minHeight: 40, marginTop: 4 }} />}
            {r.used && <Text style={{ fontWeight: "700", fontSize: 12 }}>{t("rw_used")}</Text>}
          </View>
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  card: { flexDirection: "row", borderWidth: 1, borderColor: BRAND.line, borderRadius: 6, overflow: "hidden", backgroundColor: "#fff" },
  left: { width: 58, backgroundColor: BRAND.primary, alignItems: "center", justifyContent: "center" },
  code: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", borderWidth: 1, borderStyle: "dashed", borderColor: BRAND.primary, borderRadius: 4, paddingHorizontal: 12, paddingVertical: 7, marginTop: 2 },
  codeText: { fontWeight: "800", letterSpacing: 1.5, fontSize: 14 },
});
