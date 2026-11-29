import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { normalizePhone, useAccount } from "../../src/account";
import { BRAND, PAGES, TRACK_URL, WHATSAPP_NUMBER } from "../../src/config";
import { Footer, openPage } from "../../src/footer";
import { useLang, useT } from "../../src/i18n";
import { registerForPush } from "../../src/push";
import { Button } from "../../src/ui";

type Row = { icon: React.ComponentProps<typeof Ionicons>["name"]; title: string; sub?: string; onPress: () => void };

const wa = (msg: string) => Linking.openURL(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`);

function SignUp() {
  const t = useT();
  const { signUp } = useAccount();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (name.trim().length < 2) return Alert.alert(t("acc_bad_name"));
    const p = normalizePhone(phone);
    if (!p) return Alert.alert(t("acc_bad_phone"));
    setBusy(true);
    try {
      await signUp(name, p);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.signup}>
      <Ionicons name="gift-outline" size={26} color="#fff" />
      <Text style={s.signupTitle}>{t("acc_title")}</Text>
      <Text style={s.signupSub}>{t("acc_sub")}</Text>
      <TextInput style={s.input} placeholder={t("acc_name")} placeholderTextColor="#888" value={name} onChangeText={setName} />
      <TextInput style={s.input} placeholder={t("acc_phone")} placeholderTextColor="#888" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={16} />
      <Pressable style={s.signupBtn} onPress={submit} disabled={busy}>
        <Text style={s.signupBtnText}>{busy ? "…" : t("acc_create")}</Text>
      </Pressable>
    </View>
  );
}

export default function Account() {
  const t = useT();
  const { toggle } = useLang();
  const { user, rewards, signOut } = useAccount();
  const active = rewards.filter((r) => !r.used).length;

  const rows: Row[] = [
    {
      icon: "cube-outline",
      title: t("track_order"),
      sub: t("track_sub2"),
      // TRACK_URL set ho to native tracking, warna website ka tracking page app ke andar
      onPress: () => (TRACK_URL ? router.push("/track") : openPage(PAGES.track, t("track_order"))),
    },
    { icon: "receipt-outline", title: t("my_orders"), sub: t("my_orders_sub2"), onPress: () => openPage(PAGES.orders, t("my_orders")) },
    { icon: "swap-horizontal-outline", title: t("return_ex"), sub: t("return_sub"), onPress: () => openPage(PAGES.returns, t("return_ex")) },
    { icon: "resize-outline", title: t("size_chart"), onPress: () => router.push("/size-guide") },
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
  ];

  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View style={{ padding: 14, gap: 10 }}>
        {user ? (
          <View style={s.profile}>
            <View style={s.avatar}>
              <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}>{user.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#BBB", fontSize: 12 }}>{t("acc_hi")}</Text>
              <Text style={{ color: "#fff", fontSize: 17, fontWeight: "800" }}>{user.name}</Text>
              <Text style={{ color: "#BBB", fontSize: 12.5, marginTop: 1 }}>{user.phone}</Text>
            </View>
            <Pressable
              hitSlop={10}
              onPress={() => Alert.alert(t("acc_logout_q"), "", [{ text: t("no") }, { text: t("yes"), style: "destructive", onPress: signOut }])}
            >
              <Ionicons name="log-out-outline" size={22} color="#fff" />
            </Pressable>
          </View>
        ) : (
          <SignUp />
        )}

        <Pressable style={s.rewards} onPress={() => router.push("/rewards")}>
          <Ionicons name="gift" size={24} color={BRAND.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "800", fontSize: 15 }}>{t("rw_title")}</Text>
            <Text style={{ color: BRAND.muted, fontSize: 12.5, marginTop: 2 }}>{t("rw_sub")}</Text>
          </View>
          {active > 0 && (
            <View style={s.count}>
              <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>{active}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color="#AAA" />
        </Pressable>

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
        <Text style={{ textAlign: "center", color: BRAND.muted, fontSize: 12, marginTop: 10 }}>Soliches • v1.3.0</Text>
      </View>
      <Footer />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  signup: { backgroundColor: BRAND.primary, borderRadius: 6, padding: 18, gap: 9 },
  signupTitle: { color: "#fff", fontSize: 17, fontWeight: "800", marginTop: 2 },
  signupSub: { color: "#C9C9C9", fontSize: 13, lineHeight: 19, marginBottom: 4 },
  input: { backgroundColor: "#fff", borderRadius: 4, paddingHorizontal: 13, height: 46, fontSize: 14.5, color: "#111" },
  signupBtn: { backgroundColor: BRAND.accent, borderRadius: 4, height: 46, alignItems: "center", justifyContent: "center", marginTop: 2 },
  signupBtnText: { color: "#fff", fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", fontSize: 13.5 },
  profile: { backgroundColor: BRAND.primary, borderRadius: 6, padding: 16, flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: BRAND.accent, alignItems: "center", justifyContent: "center" },
  rewards: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1.2, borderColor: BRAND.accent, backgroundColor: "#FFFBF2", borderRadius: 6, padding: 14 },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: BRAND.sale, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: BRAND.card, borderRadius: 6, padding: 14 },
});
