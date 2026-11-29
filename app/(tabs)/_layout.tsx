import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { BRAND } from "../../src/config";
import { useCart } from "../../src/cart";
import { useT } from "../../src/i18n";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const icon = (name: IconName) => ({ color, size }: { color: any; size: number }) => (
  <Ionicons name={name} size={size} color={color} />
);

export default function TabsLayout() {
  const { count } = useCart();
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: BRAND.primary,
        tabBarInactiveTintColor: "#9A9A9A",
        headerTitleStyle: { fontWeight: "800", letterSpacing: 2 },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "SOLICHES", tabBarLabel: t("tab_home"), tabBarIcon: icon("home-outline") }} />
      <Tabs.Screen name="shop" options={{ title: t("tab_shop"), tabBarIcon: icon("grid-outline") }} />
      <Tabs.Screen name="search" options={{ title: t("tab_search"), tabBarIcon: icon("search-outline") }} />
      <Tabs.Screen
        name="cart"
        options={{ title: t("tab_cart"), tabBarIcon: icon("bag-outline"), tabBarBadge: count > 0 ? count : undefined }}
      />
      <Tabs.Screen name="account" options={{ title: t("tab_account"), tabBarIcon: icon("person-outline") }} />
    </Tabs>
  );
}
