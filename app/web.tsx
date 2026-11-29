import { Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { WebView } from "react-native-webview";
import { BRAND, SHOP_DOMAIN } from "../src/config";

// Website ka header/footer chhupa dete hain taake page app ka hissa lage
const HIDE = `
  (function(){
    var st=document.createElement('style');
    st.innerHTML='header,footer,.shopify-section-group-header-group,.shopify-section-group-footer-group,.announcement-bar,#shopify-chat,.halo-sidebar_menu{display:none!important}body{padding-top:0!important}';
    document.head.appendChild(st);
  })(); true;
`;

/** Website ka koi page (tracking, orders, size chart, policies) app ke andar dikhata hai. */
export default function WebScreen() {
  const { path, title } = useLocalSearchParams<{ path: string; title?: string }>();
  const [loading, setLoading] = useState(true);
  const url = path?.startsWith("http") ? path : `https://${SHOP_DOMAIN}${path ?? "/"}`;
  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <Stack.Screen options={{ title: title ?? "" }} />
      <WebView
        source={{ uri: url }}
        injectedJavaScript={HIDE}
        onLoadEnd={() => setLoading(false)}
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        domStorageEnabled
        style={{ flex: 1 }}
      />
      {loading && (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" }}>
          <ActivityIndicator size="large" color={BRAND.primary} />
        </View>
      )}
    </View>
  );
}
