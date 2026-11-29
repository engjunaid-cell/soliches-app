import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BRAND, SHOP_DOMAIN, TRACK_URL, WHATSAPP_NUMBER } from "../../src/config";
import { useLang, useT } from "../../src/i18n";
import { registerForPush } from "../../src/push";

type Row = { icon: React.ComponentProps<typeof Ionicons>["name"]; title: string; sub?: string; onPress: () => void };

const web = (path: string) => WebBrowser.openBrowserAsync(`https://${SHOP_DOMAIN}${path}`);
const wa = (msg: string) => Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`);

export default function Account() {
  const t = useT();
  const { toggle } = useLang();

  const rows: Row[] = [
    {
      icon: "cube-outline",
      title: t("track_order"),
      sub: t("track_sub"),
      // TRACK_URL set ho to in-app tracking, warna WhatsApp
      onPress: () => (TRACK_URL ? router.push("/track") : wa("Assalam o Alaikum, I want to track my order. Order number: #")),
    },
    { icon: "receipt-outline", title: t("my_orders"), sub: t("my_orders_sub"), onPress: () => web("/account") },
    { icon: "swap-horizontal-outline", title: t("return_ex"), sub: t("return_sub"), onPress: () => wa("Assalam o Alaikum, I want to return/exchange an item. Order number: #") },
    { icon: "logo-whatsapp", title: t("wa_support"), onPress: () => wa("Assalam o Alaikum, I need help.") },
    {
      icon: "notifications-outline",
      title: t("notif"),
      sub: t("notif_sub"),
      onPress: async () => {
        const tok = await registerForPush();
        Alert.alert(tok ? t("notif_ok_t") : t("notif_fail_t"), tok ? t("notif_ok_m") : t("notif_fail_m"));
      },
    },
    { icon: "language-outline", title: t("language"), onPress: toggle },
    { icon: "document-text-outline", title: t("refund"), onPress: () => web("/policies/refund-policy") },
    { icon: "shield-checkmark-outline", title: t("privacy"), onPress: () => web("/policies/privacy-policy") },
    { icon: "reader-outline", title: t("terms"), onPress: () => web("/policies/terms-of-service") },
  ];

  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
      <View style={s.banner}>
        {["pol_delivery", "pol_return", "pol_size"].map((k) => (
          <Text key={k} style={{ color: "#fff", fontSize: 13 }}>✓ {t(k)}</Text>
        ))}
      </View>
      {rows.map((r) => (
        <Pressable key={r.icon} style={s.row} onPress={r.onPress}>
          <Ionicons name={r.icon} size={22} color={r.icon === "logo-whatsapp" ? "#25D366" : BRAND.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "700", fontSize: 15 }}>{r.title}</Text>
            {!!r.sub && <Text style={{ color: BRAND.muted, fontSize: 12.5, marginTop: 2 }}>{r.sub}</Text>}
          </View>
          <Ionicons name="chevron-forward" size={18} color="#AAA" />
        </Pressable>
      ))}
      <Text style={{ textAlign: "center", color: BRAND.muted, fontSize: 12, marginTop: 10 }}>Soliches • v1.0.0</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  banner: { backgroundColor: BRAND.primary, borderRadius: 12, padding: 14, gap: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: BRAND.card, borderRadius: 12, padding: 14 },
});
