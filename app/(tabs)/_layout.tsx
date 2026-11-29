import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Tabs, router } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { img } from "../../src/api";
import { useCart } from "../../src/cart";
import { BRAND, LOGO_URL } from "../../src/config";
import { useT } from "../../src/i18n";
import { useStore } from "../../src/store";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const icon = (name: IconName, active: IconName) => ({ color, size, focused }: { color: any; size: number; focused: boolean }) => (
  <Ionicons name={focused ? active : name} size={size - 1} color={color} />
);

function Logo() {
  const { brand } = useStore();
  const [failed, setFailed] = React.useState(false);
  if (failed) return <Text style={{ fontSize: 20, fontWeight: "800", letterSpacing: 5 }}>SOLICHES</Text>;
  return <Image source={{ uri: img(brand?.logo || LOGO_URL, 500) }} style={{ width: 140, height: 40 }} contentFit="contain" onError={() => setFailed(true)} />;
}

const SearchBtn = () => (
  <Pressable onPress={() => router.push("/search")} hitSlop={10} style={{ paddingHorizontal: 16 }}>
    <Ionicons name="search-outline" size={22} color={BRAND.primary} />
  </Pressable>
);

export default function TabsLayout() {
  const { count } = useCart();
  const { wishlist } = useStore();
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: BRAND.primary,
        tabBarInactiveTintColor: "#9A9A9A",
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: "600", letterSpacing: 0.3 },
        tabBarStyle: { borderTopColor: BRAND.line },
        headerTitleAlign: "center",
        headerTitleStyle: { fontSize: 14, fontWeight: "800", letterSpacing: 2, textTransform: "uppercase" },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: BRAND.line },
        headerRight: SearchBtn,
        sceneStyle: { backgroundColor: "#fff" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ headerTitle: () => <Logo />, headerLeft: () => <View style={{ width: 54 }} />, tabBarLabel: t("tab_home"), tabBarIcon: icon("home-outline", "home") }}
      />
      <Tabs.Screen name="shop" options={{ title: t("tab_categories"), tabBarIcon: icon("grid-outline", "grid") }} />
      <Tabs.Screen
        name="wishlist"
        options={{ title: t("tab_wishlist"), tabBarIcon: icon("heart-outline", "heart"), tabBarBadge: wishlist.length || undefined, tabBarBadgeStyle: { backgroundColor: BRAND.primary, fontSize: 10 } }}
      />
      <Tabs.Screen
        name="cart"
        options={{ title: t("tab_cart"), tabBarIcon: icon("bag-outline", "bag"), tabBarBadge: count > 0 ? count : undefined, tabBarBadgeStyle: { backgroundColor: BRAND.sale, fontSize: 10 } }}
      />
      <Tabs.Screen name="account" options={{ title: t("tab_account"), tabBarIcon: icon("person-outline", "person") }} />
    </Tabs>
  );
}
