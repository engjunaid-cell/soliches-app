import * as WebBrowser from "expo-web-browser";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BRAND, TRACK_URL } from "../src/config";
import { useT } from "../src/i18n";
import { Button } from "../src/ui";

type Result = {
  found: boolean;
  status?: string;
  fulfillment?: string;
  courier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
};

export default function Track() {
  const t = useT();
  const [order, setOrder] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState("");

  const go = async () => {
    if (!TRACK_URL) return setErr(t("trk_unavailable"));
    setLoading(true);
    setErr("");
    setRes(null);
    try {
      const url = `${TRACK_URL}?order=${encodeURIComponent(order.replace(/\D/g, ""))}&phone=${encodeURIComponent(phone.replace(/\D/g, ""))}`;
      const r = await fetch(url);
      setRes(await r.json());
    } catch {
      setErr(t("trk_unavailable"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <TextInput style={s.input} placeholder={t("trk_order")} keyboardType="number-pad" value={order} onChangeText={setOrder} />
      <TextInput style={s.input} placeholder={t("trk_phone")} keyboardType="number-pad" maxLength={4} value={phone} onChangeText={setPhone} />
      <Button title={t("trk_go")} onPress={go} loading={loading} disabled={!order || phone.length < 4} />

      {!!err && <Text style={s.err}>{err}</Text>}
      {res && !res.found && <Text style={s.err}>{t("trk_notfound")}</Text>}
      {res?.found && (
        <View style={s.card}>
          <Row k={t("trk_status")} v={res.status} />
          {res.courier ? <Row k={t("trk_courier")} v={res.courier} /> : null}
          {res.trackingNumber ? <Row k={t("trk_number")} v={res.trackingNumber} /> : <Text style={{ color: BRAND.muted }}>{t("trk_unfulfilled")}</Text>}
          {res.trackingUrl ? <Button title={t("trk_open")} variant="outline" onPress={() => WebBrowser.openBrowserAsync(res.trackingUrl!)} /> : null}
        </View>
      )}
    </ScrollView>
  );
}

function Row({ k, v }: { k: string; v?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ color: BRAND.muted, fontSize: 12 }}>{k}</Text>
      <Text style={{ fontWeight: "700", fontSize: 16 }}>{v}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  input: { backgroundColor: BRAND.card, borderRadius: 10, paddingHorizontal: 14, height: 48, fontSize: 15 },
  err: { color: BRAND.danger, textAlign: "center", marginTop: 6 },
  card: { backgroundColor: BRAND.card, borderRadius: 12, padding: 16, gap: 14 },
});
