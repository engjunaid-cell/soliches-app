import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { BRAND, PAGES, SOCIAL, WHATSAPP_NUMBER } from "./config";
import { useT } from "./i18n";

export const openPage = (path: string, title: string) => router.push({ pathname: "/web", params: { path, title } });

export function Footer() {
  const t = useT();
  const links: [string, string][] = [
    [t("track_order"), PAGES.track],
    [t("size_chart"), PAGES.size],
    [t("refund"), PAGES.returns],
    [t("contact_us"), PAGES.contact],
    [t("privacy"), PAGES.privacy],
    [t("terms"), PAGES.terms],
  ];
  return (
    <View style={s.wrap}>
      <Text style={s.h}>{t("customer_care")}</Text>
      <View style={s.links}>
        {links.map(([title, path]) => (
          <Pressable key={path} style={s.link} onPress={() => (path === PAGES.size ? router.push("/size-guide") : openPage(path, title))}>
            <Text style={s.linkText}>{title}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable style={s.wa} onPress={() => Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}`)}>
        <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
        <Text style={{ color: "#fff", fontWeight: "600", fontSize: 13 }}>{t("wa_support")}  +{WHATSAPP_NUMBER}</Text>
      </Pressable>

      <Text style={[s.h, { marginTop: 22 }]}>{t("follow_us")}</Text>
      <View style={{ flexDirection: "row", gap: 14, marginTop: 4 }}>
        {SOCIAL.map((x) => (
          <Pressable key={x.url} style={s.social} onPress={() => Linking.openURL(x.url)}>
            <Ionicons name={x.icon} size={19} color="#fff" />
          </Pressable>
        ))}
      </View>
      <Text style={s.copy}>© {new Date().getFullYear()} Soliches. All rights reserved.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: BRAND.primary, paddingHorizontal: 18, paddingTop: 26, paddingBottom: 28, marginTop: 28 },
  h: { color: "#fff", fontSize: 13, fontWeight: "800", letterSpacing: 1.8, textTransform: "uppercase", marginBottom: 10 },
  links: { flexDirection: "row", flexWrap: "wrap" },
  link: { width: "50%", paddingVertical: 8 },
  linkText: { color: "#D8D8D8", fontSize: 13 },
  wa: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12, paddingVertical: 11, paddingHorizontal: 14, borderWidth: 1, borderColor: "#444", borderRadius: 4, alignSelf: "flex-start" },
  social: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "#555", alignItems: "center", justifyContent: "center" },
  copy: { color: "#8A8A8A", fontSize: 11, marginTop: 24 },
});
