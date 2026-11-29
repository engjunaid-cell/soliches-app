import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Dimensions, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { CollectionInfo, MenuGroup, Product, getCollectionInfos, getCollectionProducts, getMenu, getProducts, img } from "../../src/api";
import { BRAND } from "../../src/config";
import { useT } from "../../src/i18n";
import { useStore } from "../../src/store";
import { ErrorView, Loading, ProductCard, ProductRail, SectionHeader } from "../../src/ui";

const W = Dimensions.get("window").width;
const HERO_H = Math.round(W * 1.15);

function Announce() {
  const t = useT();
  const msgs = [t("pol_delivery"), t("pol_return"), t("cod")];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % msgs.length), 3500);
    return () => clearInterval(id);
  }, [msgs.length]);
  return (
    <View style={s.announce}>
      <Text style={s.announceText}>{msgs[i]}</Text>
    </View>
  );
}

function Hero({ slides }: { slides: { title: string; handle: string; image: string | null }[] }) {
  const t = useT();
  const ref = useRef<FlatList>(null);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => {
      const n = (idxRef.current + 1) % slides.length;
      idxRef.current = n;
      setIdx(n);
      ref.current?.scrollToOffset({ offset: n * W, animated: true });
    }, 4500);
    return () => clearInterval(id);
  }, [slides.length]);
  if (!slides.length) return null;
  return (
    <View>
      <FlatList
        ref={ref}
        horizontal
        pagingEnabled
        data={slides}
        keyExtractor={(x) => x.handle}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const n = Math.round(e.nativeEvent.contentOffset.x / W);
          idxRef.current = n;
          setIdx(n);
        }}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/collection/${item.handle}`)} style={{ width: W, height: HERO_H }}>
            <Image source={{ uri: img(item.image, 1000) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            <View style={s.heroShade} />
            <View style={s.heroBox}>
              <Text style={s.heroTitle}>{item.title}</Text>
              <View style={s.heroBtn}>
                <Text style={s.heroBtnText}>{t("shop_now")}</Text>
              </View>
            </View>
          </Pressable>
        )}
      />
      {slides.length > 1 && (
        <View style={s.dots}>
          {slides.map((x, i) => (
            <View key={x.handle} style={[s.dot, i === idx && s.dotOn]} />
          ))}
        </View>
      )}
    </View>
  );
}

export default function Home() {
  const t = useT();
  const { recent } = useStore();
  const [menu, setMenu] = useState<MenuGroup[]>([]);
  const [info, setInfo] = useState<Record<string, CollectionInfo>>({});
  const [sale, setSale] = useState<{ handle: string; title: string; items: Product[] } | null>(null);
  const [best, setBest] = useState<Product[]>([]);
  const [fresh, setFresh] = useState<Product[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setErr("");
      const [m, b, n] = await Promise.all([
        getMenu(),
        getProducts({ sortKey: "BEST_SELLING", first: 10 }),
        getProducts({ sortKey: "CREATED_AT", reverse: true, first: 10 }),
      ]);
      setMenu(m);
      setBest(b.nodes);
      setFresh(n.nodes);
      const handles = m.flatMap((g) => [g.handle, ...g.children.map((c) => c.handle)]);
      getCollectionInfos(handles).then(setInfo);
      const saleGroup = m.find((g) => /sale/i.test(g.title));
      if (saleGroup)
        getCollectionProducts(saleGroup.handle)
          .then((c) => c && setSale({ handle: saleGroup.handle, title: saleGroup.title, items: c.products.nodes.slice(0, 6) }))
          .catch(() => {});
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Loading />;
  if (err) return <ErrorView message={err} onRetry={load} />;

  const slides = menu
    .map((g) => ({ title: g.title, handle: g.handle, image: info[g.handle]?.image ?? null }))
    .filter((x) => x.image);
  const cats = menu.flatMap((g) => g.children).filter((c, i, a) => a.findIndex((x) => x.handle === c.handle) === i);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#fff" }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
      <Announce />
      <Hero slides={slides} />

      {cats.length > 0 && (
        <View>
          <SectionHeader title={t("shop_by_cat")} onMore={() => router.push("/(tabs)/shop")} />
          <FlatList
            horizontal
            data={cats}
            keyExtractor={(c) => c.handle}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 10 }}
            renderItem={({ item }) => (
              <Pressable style={s.cat} onPress={() => router.push(`/collection/${item.handle}`)}>
                <Image source={{ uri: img(info[item.handle]?.image, 300) }} style={s.catImg} contentFit="cover" />
                <Text numberOfLines={2} style={s.catText}>{item.title}</Text>
              </Pressable>
            )}
          />
        </View>
      )}

      {sale && sale.items.length > 0 && (
        <View style={s.saleWrap}>
          <View style={s.saleHead}>
            <Text style={s.saleTitle}>{sale.title}</Text>
            <Pressable onPress={() => router.push(`/collection/${sale.handle}`)} hitSlop={8}>
              <Text style={s.saleMore}>{t("view_all")}</Text>
            </Pressable>
          </View>
          <View style={s.grid}>
            {sale.items.map((p) => (
              <View key={p.id} style={{ width: "50%" }}>
                <ProductCard p={p} />
              </View>
            ))}
          </View>
        </View>
      )}

      <ProductRail title={t("best")} items={best} />
      <ProductRail title={t("new_in")} items={fresh} />
      <ProductRail title={t("recently_viewed")} items={recent} />

      <View style={s.trust}>
        {[t("pol_delivery"), t("pol_return"), t("cod")].map((x) => (
          <Text key={x} style={s.trustText}>{x}</Text>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  announce: { backgroundColor: BRAND.primary, paddingVertical: 8, alignItems: "center" },
  announceText: { color: "#fff", fontSize: 11.5, letterSpacing: 0.8, fontWeight: "600" },
  heroShade: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.18)" },
  heroBox: { position: "absolute", left: 0, right: 0, bottom: 44, alignItems: "center", gap: 14, paddingHorizontal: 20 },
  heroTitle: { color: "#fff", fontSize: 30, fontWeight: "800", letterSpacing: 3, textTransform: "uppercase", textAlign: "center" },
  heroBtn: { backgroundColor: "#fff", paddingHorizontal: 26, paddingVertical: 12 },
  heroBtnText: { fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  dots: { position: "absolute", bottom: 16, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" },
  dotOn: { backgroundColor: "#fff", width: 18 },
  cat: { width: 84, marginHorizontal: 5, alignItems: "center" },
  catImg: { width: 76, height: 76, borderRadius: 38, backgroundColor: BRAND.card },
  catText: { fontSize: 11, textAlign: "center", marginTop: 7, fontWeight: "600", lineHeight: 14 },
  saleWrap: { marginTop: 26, backgroundColor: "#FAF6F2", paddingBottom: 12 },
  saleHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: 15, paddingTop: 20, paddingBottom: 10 },
  saleTitle: { fontSize: 18, fontWeight: "800", letterSpacing: 2, textTransform: "uppercase", color: BRAND.sale },
  saleMore: { fontSize: 12, fontWeight: "600", textDecorationLine: "underline" },
  grid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 5 },
  trust: { marginTop: 30, paddingVertical: 22, paddingHorizontal: 16, gap: 8, backgroundColor: BRAND.card, alignItems: "center" },
  trustText: { fontSize: 12, letterSpacing: 0.5, color: "#333" },
});
