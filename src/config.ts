// ====== SOLICHES APP CONFIG — sirf yahan values badalni hain ======

// Shopify admin -> Settings -> Apps and sales channels -> Develop apps -> (app banao)
// -> Storefront API scopes dein -> "Storefront API access token" yahan paste karein.
export const STOREFRONT_TOKEN = "9ad17fc061bbe59b29da85b64ae29b78";

export const SHOP_DOMAIN = "soliches.com"; // ya xxxx.myshopify.com
export const API_VERSION = "2026-07";

// Judge.me reviews ke liye store ka myshopify domain
export const JUDGEME_SHOP = "0b88dd-72.myshopify.com";

// Customer support WhatsApp (country code ke saath, + aur spaces ke baghair)
export const WHATSAPP_NUMBER = "923400458455";

// App ka backend: Google Apps Script web-app URL (backend/AppBackend.gs).
// Is se accounts, rewards aur notifications chalte hain. Khali ho to yeh features band rehte hain.
export const BACKEND_URL = "";

// Optional: in-app order tracking ka Apps Script web-app URL (backend/TrackOrder.gs)
export const TRACK_URL = "";

export const BRAND = {
  name: "Soliches",
  primary: "#111111",
  accent: "#B8860B",
  sale: "#D0021B",
  line: "#EAEAEA",
  bg: "#FFFFFF",
  card: "#F5F5F5",
  muted: "#6B6B6B",
  danger: "#C0392B",
};

export const POLICY = [
  "Delivery Rs 249, 2–5 working days",
  "15 din easy return / exchange",
  "Har product page par size guide",
];

// Website ka logo (theme header wala). Shopify brand settings mein logo ho to woh pehle istemal hota hai.
export const LOGO_URL = "https://cdn.shopify.com/s/files/1/0649/3723/0486/files/logomob.png?v=1725018513";

export const SOCIAL = [
  { icon: "logo-facebook", url: "https://www.facebook.com/soliches" },
  { icon: "logo-instagram", url: "https://www.instagram.com/soliches" },
  { icon: "logo-tiktok", url: "https://www.tiktok.com/@soliches" },
  { icon: "logo-youtube", url: "https://www.youtube.com/@soliches" },
  { icon: "logo-snapchat", url: "https://www.snapchat.com/@soliches" },
] as const;

// Website ke pages jo app ke andar khulte hain
export const PAGES = {
  track: "/pages/tracking-complain",
  orders: "/account",
  size: "/pages/size-chart",
  contact: "/pages/contact",
  returns: "/pages/refund-and-returns-policy",
  privacy: "/policies/privacy-policy",
  terms: "/policies/terms-of-service",
};

// Website ke product page wala size guide
export const SIZE_CHART_URL = "https://cdn.shopify.com/s/files/1/0649/3723/0486/files/Size-chart-Soliches.webp?v=1788607126";
