import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CollectionInfo, MenuGroup, getCollectionInfos, getCollections, getMenu, img } from "../../src/api";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { ErrorView, Loading } from "../../src/ui";

export default function Shop() {
  const t = useT();
  const [groups, setGroups] = useState<MenuGroup[] | null>(null);
  const [info, setInfo] = useState<Record<string, CollectionInfo>>({});
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      let m = await getMenu();
      if (!m.length) {
        // menu na mile to saari collections dikha dein
        const cols = await getCollections();
        m = [{ title: t("collections"), handle: "all", children: cols.map((c) => ({ title: c.title, handle: c.handle })) }];
      }
      setGroups(m);
      setInfo(await getCollectionInfos(m.flatMap((g) => [g.handle, ...g.children.map((c) => c.handle)])));
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (err) return <ErrorView message={err} onRetry={load} />;
  if (!groups) return <Loading />;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      {groups.map((g) => (
        <View key={g.handle + g.title}>
          <Pressable style={s.banner} onPress={() => router.push(`/collection/${g.handle}`)}>
            <Image source={{ uri: img(info[g.handle]?.image, 900) }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <View style={s.shade} />
            <Text style={s.bannerTitle}>{g.title}</Text>
            <Text style={s.bannerSub}>{t("shop_all")}  ›</Text>
          </Pressable>
          <View style={s.grid}>
            {g.children.map((c) => (
              <Pressable key={c.handle} style={s.tile} onPress={() => router.push(`/collection/${c.handle}`)}>
                <Image source={{ uri: img(info[c.handle]?.image, 400) }} style={s.tileImg} contentFit="cover" />
                <Text numberOfLines={2} style={s.tileText}>{c.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  banner: { height: 130, justifyContent: "center", paddingHorizontal: 20, backgroundColor: "#222", marginTop: 10 },
  shade: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.42)" },
  bannerTitle: { color: "#fff", fontSize: 22, fontWeight: "800", letterSpacing: 2.5, textTransform: "uppercase" },
  bannerSub: { color: "#fff", fontSize: 12, marginTop: 6, letterSpacing: 1, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 6, paddingTop: 10 },
  tile: { width: "33.33%", padding: 5, alignItems: "center" },
  tileImg: { width: "100%", aspectRatio: 0.8, borderRadius: 4, backgroundColor: BRAND.card },
  tileText: { fontSize: 11.5, fontWeight: "600", textAlign: "center", marginTop: 6, minHeight: 30 },
});
