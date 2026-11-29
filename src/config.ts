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

// Optional: Google Apps Script web-app URL jo push tokens sheet mein save kare (README dekhein)
export const PUSH_REGISTER_URL = "";

// Optional: in-app order tracking ka Apps Script web-app URL (push-tools/TrackOrder.gs)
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
