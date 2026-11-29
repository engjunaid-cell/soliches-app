import { API_VERSION, SHOP_DOMAIN, STOREFRONT_TOKEN } from "./config";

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
};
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
      ${PRODUCT_CARD} description vendor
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

export function formatMoney(m?: Money | null) {
  if (!m) return "";
  const n = Math.round(parseFloat(m.amount));
  const cur = m.currencyCode === "PKR" ? "Rs" : m.currencyCode;
  return `${cur} ${n.toLocaleString("en-US")}`;
}
