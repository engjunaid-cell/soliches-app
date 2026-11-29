import { Image } from "expo-image";
import React, { useState } from "react";
import { ScrollView, Text } from "react-native";
import { BRAND, SIZE_CHART_URL } from "../src/config";
import { useT } from "../src/i18n";

export default function SizeGuide() {
  const t = useT();
  const [ratio, setRatio] = useState(0.8);
  return (
    <ScrollView contentContainerStyle={{ padding: 12 }} maximumZoomScale={3} minimumZoomScale={1}>
      <Image
        source={{ uri: SIZE_CHART_URL }}
        style={{ width: "100%", aspectRatio: ratio, backgroundColor: BRAND.card }}
        contentFit="contain"
        onLoad={(e) => e.source?.height && setRatio(e.source.width / e.source.height)}
      />
      <Text style={{ color: BRAND.muted, fontSize: 12.5, textAlign: "center", marginTop: 12 }}>{t("size_help")}</Text>
    </ScrollView>
  );
}
