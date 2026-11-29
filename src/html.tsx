import React, { useState } from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";

const CSS = `
  *{box-sizing:border-box} html,body{margin:0;padding:0;background:#fff}
  body{font-family:-apple-system,Roboto,sans-serif;font-size:14px;line-height:1.6;color:#333;word-wrap:break-word}
  h1,h2,h3,h4{font-size:15px;margin:18px 0 8px;color:#111;letter-spacing:.3px}
  p{margin:0 0 12px} ul,ol{padding-left:20px;margin:0 0 12px} li{margin-bottom:4px}
  img,video,iframe{max-width:100%;height:auto} hr{border:0;border-top:1px solid #eee;margin:16px 0}
  table{width:100%!important;height:auto!important;border-collapse:collapse;margin:0 0 14px;font-size:13px}
  th,td{border:1px solid #e6e6e6;padding:8px;text-align:left;width:auto!important;vertical-align:top} th{background:#f6f6f6}
  a{color:#111}
`;
const JS = `
  (function(){
    function send(){ window.ReactNativeWebView.postMessage(String(document.documentElement.scrollHeight)); }
    send(); window.addEventListener('load', send); setTimeout(send, 400); setTimeout(send, 1500);
    Array.prototype.forEach.call(document.images, function(i){ i.addEventListener('load', send); });
  })(); true;
`;

/** Product description ko website wali formatting (table, list, heading) ke saath dikhata hai. */
export function HtmlBlock({ html }: { html: string }) {
  const [h, setH] = useState(120);
  const doc = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>${CSS}</style></head><body>${html}</body></html>`;
  return (
    <WebView
      originWhitelist={["*"]}
      source={{ html: doc }}
      style={{ height: h, backgroundColor: "#fff" }}
      scrollEnabled={false}
      showsVerticalScrollIndicator={false}
      injectedJavaScript={JS}
      onMessage={(e) => {
        const n = parseInt(e.nativeEvent.data, 10);
        if (n > 0 && Math.abs(n - h) > 2) setH(n);
      }}
      onShouldStartLoadWithRequest={(req) => {
        if (req.url.startsWith("http")) {
          Linking.openURL(req.url);
          return false;
        }
        return true;
      }}
      androidLayerType="software"
    />
  );
}
