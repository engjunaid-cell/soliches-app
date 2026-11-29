import { API_VERSION, JUDGEME_SHOP, SHOP_DOMAIN, STOREFRONT_TOKEN } from "./config";

export type Money = { amount: string; currencyCode: string };
export type Img = { url: string; altText?: string | null };
export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
  compareAtPrice?: Money | null;
  selectedOptions: { name: string; value: string }[];
  image?: Img | null;
};
export type Product = {
  id: string;
  handle: string;
  title: string;
  description?: string;
  vendor?: string;
  availableForSale: boolean;
  featuredImage?: Img | null;
  images?: { nodes: Img[] };
  options?: { name: string; values: string[] }[];
  variants?: { nodes: Variant[] };
  priceRange: { minVariantPrice: Money };
  compareAtPriceRange: { minVariantPrice: Money };
  descriptionHtml?: string;
  rating?: { value: string } | null;
  ratingCount?: { value: string } | null;
};
export type Brand = { name: string; logo?: string | null; slogan?: string | null };
export type MenuGroup = { title: string; handle: string; children: { title: string; handle: string }[] };
export type CollectionInfo = { handle: string; title: string; image: string | null };
export type Review = { author: string; score: number; title: string; body: string; date: string };
export type Collection = { id: string; handle: string; title: string; image?: Img | null };
export type CartLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: Money };
  merchandise: {
    id: string;
    title: string;
    image?: Img | null;
    price: Money;
    product: { handle: string; title: string };
  };
};
export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money; totalAmount: Money };
  discountCodes: { code: string; applicable: boolean }[];
  lines: { nodes: CartLine[] };
};

async function gql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(`https://${SHOP_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`Store se connect nahi hua (${res.status}). Token/domain check karein.`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data as T;
}

const PRODUCT_CARD = `
  id handle title availableForSale
  featuredImage { url altText }
  priceRange { minVariantPrice { amount currencyCode } }
  compareAtPriceRange { minVariantPrice { amount currencyCode } }
  rating: metafield(namespace:"reviews", key:"rating") { value }
  ratingCount: metafield(namespace:"reviews", key:"rating_count") { value }
`;

export async function getCollections(): Promise<Collection[]> {
  const d = await gql<{ collections: { nodes: Collection[] } }>(
    `{ collections(first: 30) { nodes { id handle title image { url altText } } } }`
  );
  return d.collections.nodes;
}

export async function getProducts(opts: {
  query?: string;
  sortKey?: "BEST_SELLING" | "CREATED_AT" | "PRICE" | "RELEVANCE";
  reverse?: boolean;
  after?: string | null;
  first?: number;
} = {}) {
  const d = await gql<{ products: { nodes: Product[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } }>(
    `query($q:String,$sk:ProductSortKeys,$rev:Boolean,$after:String,$first:Int){
      products(first:$first, query:$q, sortKey:$sk, reverse:$rev, after:$after){
        nodes{ ${PRODUCT_CARD} } pageInfo{ hasNextPage endCursor }
      } }`,
    { q: opts.query, sk: opts.sortKey, rev: opts.reverse, after: opts.after, first: opts.first ?? 20 }
  );
  return d.products;
}

export async function getCollectionProducts(handle: string, after?: string | null, sortKey = "COLLECTION_DEFAULT", reverse = false) {
  const d = await gql<{
    collection: { title: string; products: { nodes: Product[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } } | null;
  }>(
    `query($h:String!,$after:String,$sk:ProductCollectionSortKeys,$rev:Boolean){
      collection(handle:$h){ title
        products(first:20, after:$after, sortKey:$sk, reverse:$rev){ nodes{ ${PRODUCT_CARD} } pageInfo{ hasNextPage endCursor } } } }`,
    { h: handle, after, sk: sortKey, rev: reverse }
  );
  return d.collection;
}

export async function getProduct(handle: string): Promise<Product | null> {
  const d = await gql<{ product: Product | null }>(
    `query($h:String!){ product(handle:$h){
      ${PRODUCT_CARD} description descriptionHtml vendor
      images(first:12){ nodes{ url altText } }
      options{ name values }
      variants(first:100){ nodes{ id title availableForSale
        price{ amount currencyCode } compareAtPrice{ amount currencyCode }
        selectedOptions{ name value } image{ url altText } } }
    } }`,
    { h: handle }
  );
  return d.product;
}

const CART = `
  id checkoutUrl totalQuantity
  discountCodes { code applicable }
  cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } }
  lines(first:100){ nodes{ id quantity cost{ totalAmount{ amount currencyCode } }
    merchandise{ ... on ProductVariant { id title image{ url altText } price{ amount currencyCode }
      product{ handle title } } } } }
`;
type CartResp<K extends string> = { [P in K]: { cart: Cart | null; userErrors: { message: string }[] } };

function unwrap<K extends string>(d: CartResp<K>, k: K): Cart | null {
  const r = d[k];
  if (r.userErrors?.length) throw new Error(r.userErrors[0].message);
  return r.cart;
}

export async function getCart(id: string): Promise<Cart | null> {
  const d = await gql<{ cart: Cart | null }>(`query($id:ID!){ cart(id:$id){ ${CART} } }`, { id });
  return d.cart;
}
export async function createCart(variantId: string, quantity: number) {
  const d = await gql<CartResp<"cartCreate">>(
    `mutation($l:[CartLineInput!]){ cartCreate(input:{lines:$l}){ cart{ ${CART} } userErrors{ message } } }`,
    { l: [{ merchandiseId: variantId, quantity }] }
  );
  return unwrap(d, "cartCreate")!;
}
export async function addToCart(cartId: string, variantId: string, quantity: number) {
  const d = await gql<CartResp<"cartLinesAdd">>(
    `mutation($id:ID!,$l:[CartLineInput!]!){ cartLinesAdd(cartId:$id,lines:$l){ cart{ ${CART} } userErrors{ message } } }`,
    { id: cartId, l: [{ merchandiseId: variantId, quantity }] }
  );
  return unwrap(d, "cartLinesAdd")!;
}
export async function updateLine(cartId: string, lineId: string, quantity: number) {
  const d = await gql<CartResp<"cartLinesUpdate">>(
    `mutation($id:ID!,$l:[CartLineUpdateInput!]!){ cartLinesUpdate(cartId:$id,lines:$l){ cart{ ${CART} } userErrors{ message } } }`,
    { id: cartId, l: [{ id: lineId, quantity }] }
  );
  return unwrap(d, "cartLinesUpdate")!;
}
export async function removeLine(cartId: string, lineId: string) {
  const d = await gql<CartResp<"cartLinesRemove">>(
    `mutation($id:ID!,$l:[ID!]!){ cartLinesRemove(cartId:$id,lineIds:$l){ cart{ ${CART} } userErrors{ message } } }`,
    { id: cartId, l: [lineId] }
  );
  return unwrap(d, "cartLinesRemove")!;
}

export async function setDiscountCodes(cartId: string, codes: string[]) {
  const d = await gql<CartResp<"cartDiscountCodesUpdate">>(
    `mutation($id:ID!,$c:[String!]){ cartDiscountCodesUpdate(cartId:$id,discountCodes:$c){ cart{ ${CART} } userErrors{ message } } }`,
    { id: cartId, c: codes }
  );
  return unwrap(d, "cartDiscountCodesUpdate")!;
}

export function formatMoney(m?: Money | null) {
  if (!m) return "";
  const n = Math.round(parseFloat(m.amount));
  const cur = m.currencyCode === "PKR" ? "Rs" : m.currencyCode;
  return `${cur} ${n.toLocaleString("en-US")}`;
}


/** Shopify CDN image ko chhota kar ke mangwata hai (data aur speed ke liye). */
export function img(url?: string | null, width = 600) {
  if (!url) return undefined;
  return url + (url.includes("?") ? "&" : "?") + "width=" + width;
}

export function ratingOf(p: Product): { value: number; count: number } | null {
  try {
    const count = parseInt(p.ratingCount?.value ?? "0", 10);
    if (!p.rating?.value || !count) return null;
    return { value: parseFloat(JSON.parse(p.rating.value).value), count };
  } catch {
    return null;
  }
}

export async function getBrand(): Promise<Brand | null> {
  try {
    const d = await gql<{ shop: { name: string; brand: { slogan: string | null; logo: { image: { url: string } | null } | null } | null } }>(
      `{ shop { name brand { slogan logo { image { url } } } } }`
    );
    return { name: d.shop.name, slogan: d.shop.brand?.slogan, logo: d.shop.brand?.logo?.image?.url ?? null };
  } catch {
    return null;
  }
}

const handleOf = (url?: string | null) => {
  const m = /\/collections\/([^/?#]+)/.exec(url ?? "");
  return m ? m[1] : null;
};

/** Website ka main menu (Winter Wear, Summer Wear, Sale...) app ki categories banata hai. */
export async function getMenu(): Promise<MenuGroup[]> {
  try {
    const d = await gql<{ menu: { items: { title: string; url: string | null; items: { title: string; url: string | null }[] }[] } | null }>(
      `{ menu(handle:"main-menu") { items { title url items { title url } } } }`
    );
    const out: MenuGroup[] = [];
    for (const it of d.menu?.items ?? []) {
      const h = handleOf(it.url);
      if (!h) continue;
      const children = it.items
        .map((c) => ({ title: c.title, handle: handleOf(c.url) }))
        .filter((c): c is { title: string; handle: string } => !!c.handle);
      out.push({ title: it.title, handle: h, children });
    }
    return out;
  } catch {
    return [];
  }
}

/** Kai collections ki tasveer ek hi request mein (collection image na ho to pehle product ki). */
export async function getCollectionInfos(handles: string[]): Promise<Record<string, CollectionInfo>> {
  const uniq = Array.from(new Set(handles)).slice(0, 40);
  if (!uniq.length) return {};
  const q = uniq
    .map((h, i) => `c${i}: collection(handle:${JSON.stringify(h)}) { handle title image { url } products(first:1) { nodes { featuredImage { url } } } }`)
    .join("\n");
  try {
    const d = await gql<Record<string, { handle: string; title: string; image: { url: string } | null; products: { nodes: { featuredImage: { url: string } | null }[] } } | null>>(`{ ${q} }`);
    const out: Record<string, CollectionInfo> = {};
    for (const v of Object.values(d)) {
      if (v) out[v.handle] = { handle: v.handle, title: v.title, image: v.image?.url ?? v.products.nodes[0]?.featuredImage?.url ?? null };
    }
    return out;
  } catch {
    return {};
  }
}

export async function getRecommendations(productId: string): Promise<Product[]> {
  try {
    const d = await gql<{ productRecommendations: Product[] | null }>(
      `query($id:ID!){ productRecommendations(productId:$id){ ${PRODUCT_CARD} } }`,
      { id: productId }
    );
    return (d.productRecommendations ?? []).slice(0, 8);
  } catch {
    return [];
  }
}

const strip = (s: string) =>
  s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").trim();

/** Judge.me ke public widget se reviews. Na milein to khali list (section chhup jata hai). */
export async function getReviews(productGid: string): Promise<Review[]> {
  try {
    const id = productGid.split("/").pop();
    const url = `https://api.judge.me/reviews/reviews_for_widget?url=${JUDGEME_SHOP}&shop_domain=${JUDGEME_SHOP}&platform=shopify&page=1&per_page=8&product_id=${id}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const text = await res.text();
    let html = text;
    try {
      html = JSON.parse(text).html ?? text;
    } catch {}
    const parts = html.split(/class=['"]jdgm-rev\s/).slice(1);
    const pick = (chunk: string, re: RegExp) => strip(re.exec(chunk)?.[1] ?? "");
    return parts
      .map((c) => ({
        author: pick(c, /jdgm-rev__author['"][^>]*>([^<]*)</),
        score: parseInt(/data-score=['"](\d)/.exec(c)?.[1] ?? "0", 10),
        title: pick(c, /jdgm-rev__title['"][^>]*>([^<]*)</),
        body: pick(c, /jdgm-rev__body['"][^>]*>([\s\S]*?)<\/div>/),
        date: (/datetime=['"]([^'"]+)/.exec(c)?.[1] ?? "").slice(0, 10),
      }))
      .filter((r) => r.score > 0 && (r.body || r.title));
  } catch {
    return [];
  }
}
