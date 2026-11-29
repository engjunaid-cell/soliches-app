import { Image } from "expo-image";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { img } from "./api";

/**
 * Product description ko native Text/View mein dikhata hai (WebView ke baghair):
 * paragraphs, headings, bold/italic, lists, tables, lines aur tasveerein.
 */
type Node = { tag: string; attrs: string; children: Node[]; text?: string };

const VOID = new Set(["br", "hr", "img", "meta", "link", "input"]);
const SKIP = new Set(["style", "script", "iframe", "video", "svg"]);
const INLINE = new Set(["#text", "strong", "b", "em", "i", "u", "span", "a", "br", "small", "sup", "sub", "font", "mark", "s", "del", "ins", "label", "code"]);

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", bull: "•", rarr: "→", times: "×", deg: "°" };
const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);

function parse(html: string): Node[] {
  const root: Node = { tag: "root", attrs: "", children: [] };
  const stack: Node[] = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  let skipUntil: string | null = null;
  while ((m = re.exec(html))) {
    const [, close, rawTag, attrs, text] = m;
    if (rawTag) {
      const tag = rawTag.toLowerCase();
      if (skipUntil) {
        if (close && tag === skipUntil) skipUntil = null;
        continue;
      }
      if (close) {
        for (let i = stack.length - 1; i > 0; i--) {
          if (stack[i].tag === tag) {
            stack.length = i;
            break;
          }
        }
      } else if (SKIP.has(tag)) {
        if (!/\/\s*$/.test(attrs)) skipUntil = tag;
      } else {
        const node: Node = { tag, attrs: attrs ?? "", children: [] };
        stack[stack.length - 1].children.push(node);
        if (!VOID.has(tag) && !/\/\s*$/.test(attrs ?? "")) stack.push(node);
      }
    } else if (text !== undefined && !skipUntil) {
      stack[stack.length - 1].children.push({ tag: "#text", attrs: "", children: [], text: decode(text).replace(/\s+/g, " ") });
    }
  }
  return root.children;
}

const attr = (n: Node, name: string) => new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(n.attrs)?.slice(1).find(Boolean) ?? "";
const isInline = (n: Node) => INLINE.has(n.tag);
const isBlank = (n: Node) => n.tag === "#text" && !n.text?.trim();

function AutoImage({ uri }: { uri: string }) {
  const [ratio, setRatio] = useState(1.3);
  return (
    <Image
      source={{ uri: img(uri.startsWith("//") ? "https:" + uri : uri, 900) }}
      style={{ width: "100%", aspectRatio: ratio, marginBottom: 12, backgroundColor: "#f4f4f4" }}
      contentFit="contain"
      onLoad={(e) => e.source?.height && setRatio(e.source.width / e.source.height)}
    />
  );
}

function inline(nodes: Node[], key = "i"): React.ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}${i}`;
    if (n.tag === "#text") return n.text;
    if (n.tag === "br") return "\n";
    const kids = inline(n.children, k);
    if (n.tag === "strong" || n.tag === "b") return <Text key={k} style={s.bold}>{kids}</Text>;
    if (n.tag === "em" || n.tag === "i") return <Text key={k} style={{ fontStyle: "italic" }}>{kids}</Text>;
    if (n.tag === "u" || n.tag === "ins") return <Text key={k} style={{ textDecorationLine: "underline" }}>{kids}</Text>;
    if (n.tag === "s" || n.tag === "del") return <Text key={k} style={{ textDecorationLine: "line-through" }}>{kids}</Text>;
    return <Text key={k}>{kids}</Text>;
  });
}

/** Inline aur block bachon ko alag alag groups mein render karta hai. */
function flow(nodes: Node[], key: string, textStyle: object = s.p): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let run: Node[] = [];
  const flush = () => {
    while (run.length && isBlank(run[0])) run.shift();
    while (run.length && isBlank(run[run.length - 1])) run.pop();
    if (run.length) out.push(<Text key={`${key}t${out.length}`} style={textStyle}>{inline(run)}</Text>);
    run = [];
  };
  nodes.forEach((n, i) => {
    if (isInline(n)) run.push(n);
    else {
      flush();
      out.push(block(n, `${key}b${i}`));
    }
  });
  flush();
  return out;
}

function rowsOf(n: Node): Node[] {
  const rows: Node[] = [];
  const walk = (x: Node) => x.children.forEach((c) => (c.tag === "tr" ? rows.push(c) : walk(c)));
  walk(n);
  return rows;
}

function block(n: Node, key: string): React.ReactNode {
  switch (n.tag) {
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6":
      return <Text key={key} style={s.h}>{inline(n.children)}</Text>;
    case "hr":
      return <View key={key} style={s.hr} />;
    case "img": {
      const src = attr(n, "src") || attr(n, "data-src");
      return src ? <AutoImage key={key} uri={src} /> : null;
    }
    case "ul":
    case "ol": {
      const items = n.children.filter((c) => c.tag === "li");
      return (
        <View key={key} style={{ marginBottom: 10 }}>
          {items.map((li, i) => (
            <View key={i} style={s.li}>
              <Text style={s.bullet}>{n.tag === "ol" ? `${i + 1}.` : "•"}</Text>
              <View style={{ flex: 1 }}>{flow(li.children, `${key}l${i}`, s.liText)}</View>
            </View>
          ))}
        </View>
      );
    }
    case "table": {
      const rows = rowsOf(n);
      return (
        <View key={key} style={s.table}>
          {rows.map((tr, r) => {
            const cells = tr.children.filter((c) => c.tag === "td" || c.tag === "th");
            return (
              <View key={r} style={[s.tr, r === rows.length - 1 && { borderBottomWidth: 0 }]}>
                {cells.map((c, ci) => (
                  <View key={ci} style={[s.td, { flex: cells.length === 2 && ci === 1 ? 1.7 : 1 }, ci === cells.length - 1 && { borderRightWidth: 0 }, c.tag === "th" && { backgroundColor: "#F5F5F5" }]}>
                    {flow(c.children, `${key}c${r}_${ci}`, c.tag === "th" ? s.th : s.tdText)}
                  </View>
                ))}
              </View>
            );
          })}
        </View>
      );
    }
    case "p":
      return <View key={key} style={{ marginBottom: 10 }}>{flow(n.children, key)}</View>;
    default:
      // div, section, blockquote waghera: sirf andar ka content
      return <View key={key}>{flow(n.children, key)}</View>;
  }
}

export function HtmlBlock({ html }: { html: string }) {
  const nodes = React.useMemo(() => {
    try {
      return parse(html);
    } catch {
      return null;
    }
  }, [html]);
  if (!nodes) return <Text style={s.p}>{html.replace(/<[^>]+>/g, " ")}</Text>;
  return <View>{flow(nodes, "r")}</View>;
}

const s = StyleSheet.create({
  p: { fontSize: 14, lineHeight: 22, color: "#333" },
  bold: { fontWeight: "700", color: "#111" },
  h: { fontSize: 15, fontWeight: "800", color: "#111", marginTop: 12, marginBottom: 8, letterSpacing: 0.3 },
  hr: { height: 1, backgroundColor: "#EAEAEA", marginVertical: 14 },
  li: { flexDirection: "row", gap: 8, marginBottom: 5 },
  bullet: { fontSize: 14, lineHeight: 22, color: "#333", minWidth: 12 },
  liText: { fontSize: 14, lineHeight: 22, color: "#333" },
  table: { borderWidth: 1, borderColor: "#E2E2E2", borderRadius: 4, marginBottom: 14, overflow: "hidden" },
  tr: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#E2E2E2" },
  td: { paddingVertical: 8, paddingHorizontal: 9, borderRightWidth: 1, borderRightColor: "#E2E2E2", justifyContent: "center" },
  tdText: { fontSize: 13, lineHeight: 19, color: "#333" },
  th: { fontSize: 13, lineHeight: 19, fontWeight: "700", color: "#111" },
});
