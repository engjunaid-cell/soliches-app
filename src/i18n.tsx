import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "en" | "ur";

const dict: Record<Lang, Record<string, string>> = {
  en: {
    tab_home: "Home", tab_shop: "Shop", tab_search: "Search", tab_cart: "Cart", tab_account: "Account",
    new_arrival: "NEW ARRIVAL", collections: "Collections", best: "Best Sellers", new_in: "New In",
    pol_delivery: "Delivery Rs 249, 2–5 working days", pol_return: "15-day easy return / exchange", pol_size: "Size guide on every product page",
    search_ph: "Search products…", search_hint: "Type a product name or category.", search_none: "Nothing found. Try another word.",
    retry: "Try again", sold_out: "Sold Out", buy_now: "Buy Now", add_cart: "Add to Cart", ask_wa: "Ask on WhatsApp",
    details: "Details", quantity: "Quantity", added: "Added to cart", view_cart: "View cart", keep_shopping: "Keep shopping",
    select_option: "Select an option", not_available: "This combination is not available.", add_failed: "Could not add",
    cart_empty: "Your cart is empty", start_shopping: "Start shopping", subtotal: "Subtotal",
    cart_note: "Delivery charges and discounts are applied at checkout.", checkout: "Checkout", remove: "Remove",
    remove_q: "Remove this item?", no: "No", yes: "Yes",
    track_order: "Track your order", track_sub: "Check status and courier tracking with your order number",
    my_orders: "My orders / account", my_orders_sub: "Log in on the website to see your orders",
    return_ex: "Return / Exchange", return_sub: "Send a photo of the product and shipping label (15 days)",
    wa_support: "WhatsApp support", notif: "Turn on notifications", notif_sub: "Offers and order updates",
    notif_ok_t: "Notifications are on ✅", notif_ok_m: "You will now receive offers and updates.",
    notif_fail_t: "Notifications not enabled", notif_fail_m: "Allow them in phone Settings > Apps > Soliches > Notifications.",
    refund: "Return & refund policy", privacy: "Privacy policy", terms: "Terms of service", language: "Language: اردو",
    sort_featured: "Featured", sort_low: "Price: low → high", sort_high: "Price: high → low", sort_new: "Newest",
    col_empty: "No products in this collection yet.",
    trk_title: "Track order", trk_order: "Order number (e.g. 1234)", trk_phone: "Last 4 digits of your phone number",
    trk_go: "Track", trk_status: "Status", trk_courier: "Courier", trk_number: "Tracking number", trk_open: "Open courier tracking",
    trk_notfound: "No order found. Please check the order number and phone digits.", trk_unfulfilled: "Your order is being prepared. Tracking will appear after dispatch.",
    trk_unavailable: "Tracking is not set up yet.",
    customer_care: "Customer care", follow_us: "Follow us", contact_us: "Contact us", size_chart: "Size chart", my_orders_sub2: "Log in to see your orders and their status", track_sub2: "Enter your tracking details to see where your parcel is",
    size_help: "Measurements are in inches. Not sure about your size? Ask us on WhatsApp.",
    acc_title: "Create your Soliches account", acc_sub: "Get a gift or discount coupon after every delivered order, plus sale alerts.", acc_name: "Your name", acc_phone: "Mobile number (the one you order with)",
    acc_create: "Create account", acc_bad_phone: "Please enter a valid mobile number, e.g. 03001234567.", acc_bad_name: "Please enter your name.", acc_hi: "Assalam o Alaikum", acc_logout: "Sign out", acc_logout_q: "Sign out of this account?",
    rw_title: "My rewards", rw_sub: "Gifts and coupons from your delivered orders", rw_empty: "No rewards yet", rw_empty_hint: "When your order is delivered, your gift or coupon will appear here.", rw_need_account: "Create your account from the Account tab to receive rewards.",
    rw_soon: "Rewards will start showing here soon.", rw_use: "Use this coupon", rw_used: "Used", rw_copied: "Code copied", rw_order: "Order", rw_valid: "Valid till",
    rw_applied_t: "Coupon saved", rw_applied_now: "The coupon is applied to your cart.", rw_applied_later: "It will be applied automatically when you add something to your cart.",
    discount: "Coupon", coupon_bad: "This coupon does not apply to the items in your cart.", order_done_t: "Order placed", order_done_m: "Thank you! Your order has been received. We will confirm it shortly.",
    tab_wishlist: "Wishlist", tab_categories: "Categories", shop_now: "SHOP NOW", view_all: "View all", you_may_like: "You may also like",
    recently_viewed: "Recently viewed", reviews: "Customer reviews", based_on: "Based on", reviews_word: "reviews", product_details: "Product details",
    delivery_returns: "Delivery & returns", size_guide: "Size guide", you_save: "You save", wishlist_empty: "Your wishlist is empty",
    wishlist_hint: "Tap the heart on any product to save it here.", shop_all: "Shop all", cod: "Cash on delivery available",
    verified: "Verified buyer", items: "items", trending: "Trending now", shop_by_cat: "Shop by category",
  },
  ur: {
    tab_home: "ہوم", tab_shop: "شاپ", tab_search: "تلاش", tab_cart: "کارٹ", tab_account: "اکاؤنٹ",
    new_arrival: "نئی آمد", collections: "کلیکشنز", best: "بیسٹ سیلرز", new_in: "نیا اسٹاک",
    pol_delivery: "ڈیلیوری Rs 249، 2 سے 5 ورکنگ دن", pol_return: "15 دن آسان ریٹرن / ایکسچینج", pol_size: "ہر پروڈکٹ پیج پر سائز گائیڈ",
    search_ph: "پروڈکٹ تلاش کریں…", search_hint: "پروڈکٹ کا نام یا کیٹیگری لکھیں۔", search_none: "کچھ نہیں ملا۔ کوئی اور لفظ آزمائیں۔",
    retry: "دوبارہ کوشش کریں", sold_out: "اسٹاک ختم", buy_now: "ابھی خریدیں", add_cart: "کارٹ میں ڈالیں", ask_wa: "واٹس ایپ پر پوچھیں",
    details: "تفصیل", quantity: "تعداد", added: "کارٹ میں شامل ہو گیا", view_cart: "کارٹ دیکھیں", keep_shopping: "خریداری جاری رکھیں",
    select_option: "آپشن منتخب کریں", not_available: "یہ کمبینیشن دستیاب نہیں ہے۔", add_failed: "شامل نہیں ہو سکا",
    cart_empty: "آپ کا کارٹ خالی ہے", start_shopping: "خریداری شروع کریں", subtotal: "سب ٹوٹل",
    cart_note: "ڈیلیوری چارجز اور ڈسکاؤنٹ چیک آؤٹ پر لگیں گے۔", checkout: "چیک آؤٹ", remove: "ہٹائیں",
    remove_q: "یہ آئٹم ہٹا دیں؟", no: "نہیں", yes: "جی ہاں",
    track_order: "آرڈر ٹریک کریں", track_sub: "آرڈر نمبر سے اسٹیٹس اور کوریئر ٹریکنگ دیکھیں",
    my_orders: "میرے آرڈرز / اکاؤنٹ", my_orders_sub: "ویب سائٹ پر لاگ اِن کر کے آرڈرز دیکھیں",
    return_ex: "ریٹرن / ایکسچینج", return_sub: "پروڈکٹ اور شپنگ لیبل کی تصویر بھیجیں (15 دن)",
    wa_support: "واٹس ایپ سپورٹ", notif: "نوٹیفکیشنز آن کریں", notif_sub: "آفرز اور آرڈر اپڈیٹس",
    notif_ok_t: "نوٹیفکیشنز آن ہیں ✅", notif_ok_m: "اب آپ کو آفرز اور اپڈیٹس ملتی رہیں گی۔",
    notif_fail_t: "نوٹیفکیشنز آن نہیں ہوئے", notif_fail_m: "فون کی Settings > Apps > Soliches > Notifications میں اجازت دیں۔",
    refund: "ریٹرن اور ریفنڈ پالیسی", privacy: "پرائیویسی پالیسی", terms: "شرائطِ استعمال", language: "Language: English",
    sort_featured: "نمایاں", sort_low: "قیمت: کم سے زیادہ", sort_high: "قیمت: زیادہ سے کم", sort_new: "نیا",
    col_empty: "اس کلیکشن میں ابھی کوئی پروڈکٹ نہیں۔",
    trk_title: "آرڈر ٹریک کریں", trk_order: "آرڈر نمبر (مثلاً 1234)", trk_phone: "فون نمبر کے آخری 4 ہندسے",
    trk_go: "ٹریک کریں", trk_status: "اسٹیٹس", trk_courier: "کوریئر", trk_number: "ٹریکنگ نمبر", trk_open: "کوریئر ٹریکنگ کھولیں",
    trk_notfound: "آرڈر نہیں ملا۔ آرڈر نمبر اور فون کے ہندسے چیک کریں۔", trk_unfulfilled: "آپ کا آرڈر تیار ہو رہا ہے۔ ڈسپیچ کے بعد ٹریکنگ نظر آئے گی۔",
    trk_unavailable: "ٹریکنگ ابھی سیٹ اَپ نہیں ہوئی۔",
    customer_care: "کسٹمر کیئر", follow_us: "ہمیں فالو کریں", contact_us: "ہم سے رابطہ", size_chart: "سائز چارٹ", my_orders_sub2: "لاگ اِن کر کے اپنے آرڈرز اور اسٹیٹس دیکھیں", track_sub2: "ٹریکنگ کی تفصیل ڈال کر پارسل کی جگہ دیکھیں",
    size_help: "پیمائش انچ میں ہے۔ سائز کا یقین نہیں؟ واٹس ایپ پر پوچھ لیں۔",
    acc_title: "اپنا Soliches اکاؤنٹ بنائیں", acc_sub: "ہر ڈیلیور ہونے والے آرڈر کے بعد گفٹ یا ڈسکاؤنٹ کوپن اور سیل کی اطلاع حاصل کریں۔", acc_name: "آپ کا نام", acc_phone: "موبائل نمبر (جس سے آرڈر کرتے ہیں)",
    acc_create: "اکاؤنٹ بنائیں", acc_bad_phone: "درست موبائل نمبر لکھیں، مثلاً 03001234567۔", acc_bad_name: "اپنا نام لکھیں۔", acc_hi: "السلام علیکم", acc_logout: "سائن آؤٹ", acc_logout_q: "اس اکاؤنٹ سے سائن آؤٹ کریں؟",
    rw_title: "میرے ریوارڈز", rw_sub: "ڈیلیور ہونے والے آرڈرز کے گفٹ اور کوپن", rw_empty: "ابھی کوئی ریوارڈ نہیں", rw_empty_hint: "آرڈر ڈیلیور ہونے پر آپ کا گفٹ یا کوپن یہاں آ جائے گا۔", rw_need_account: "ریوارڈ حاصل کرنے کے لیے اکاؤنٹ ٹیب سے اکاؤنٹ بنائیں۔",
    rw_soon: "ریوارڈز جلد یہاں نظر آئیں گے۔", rw_use: "یہ کوپن استعمال کریں", rw_used: "استعمال شدہ", rw_copied: "کوڈ کاپی ہو گیا", rw_order: "آرڈر", rw_valid: "آخری تاریخ",
    rw_applied_t: "کوپن محفوظ ہو گیا", rw_applied_now: "کوپن آپ کے کارٹ پر لگ گیا ہے۔", rw_applied_later: "جب آپ کارٹ میں کچھ ڈالیں گے تو یہ خود لگ جائے گا۔",
    discount: "کوپن", coupon_bad: "یہ کوپن آپ کے کارٹ کی اشیاء پر لاگو نہیں ہوتا۔", order_done_t: "آرڈر ہو گیا", order_done_m: "شکریہ! آپ کا آرڈر موصول ہو گیا ہے۔ ہم جلد تصدیق کریں گے۔",
    tab_wishlist: "پسندیدہ", tab_categories: "کیٹیگریز", shop_now: "ابھی خریدیں", view_all: "سب دیکھیں", you_may_like: "آپ کو یہ بھی پسند آئے گا",
    recently_viewed: "حال ہی میں دیکھا", reviews: "کسٹمر ریویوز", based_on: "کل", reviews_word: "ریویوز", product_details: "پروڈکٹ کی تفصیل",
    delivery_returns: "ڈیلیوری اور ریٹرن", size_guide: "سائز گائیڈ", you_save: "آپ کی بچت", wishlist_empty: "آپ کی پسندیدہ لسٹ خالی ہے",
    wishlist_hint: "کسی بھی پروڈکٹ پر دل دبا کر یہاں محفوظ کریں۔", shop_all: "سب دیکھیں", cod: "کیش آن ڈیلیوری دستیاب",
    verified: "تصدیق شدہ خریدار", items: "آئٹمز", trending: "ٹرینڈنگ", shop_by_cat: "کیٹیگری سے خریدیں",
  },
};

type Ctx = { lang: Lang; toggle: () => void };
const LangContext = createContext<Ctx>({ lang: "en", toggle: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    AsyncStorage.getItem("soliches_lang").then((v) => v === "ur" && setLang("ur")).catch(() => {});
  }, []);
  const toggle = useCallback(() => {
    setLang((l) => {
      const n: Lang = l === "en" ? "ur" : "en";
      AsyncStorage.setItem("soliches_lang", n).catch(() => {});
      return n;
    });
  }, []);
  return <LangContext.Provider value={{ lang, toggle }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
export function useT() {
  const { lang } = useContext(LangContext);
  return (k: string) => dict[lang][k] ?? dict.en[k] ?? k;
}
