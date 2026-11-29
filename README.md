# Soliches Android App (Expo / React Native)

Features: Home, Collections, Search, Product (size/colour options), Cart, Shopify Checkout,
Order tracking (WhatsApp + website account), Push notifications, WhatsApp support.

## 1) Storefront token (zaroori)
Shopify Admin > Settings > Apps and sales channels > Develop apps > Create app >
Configure Storefront API scopes: unauthenticated_read_product_listings, _product_inventory,
_product_tags, _collection_listings, _write_checkouts, _read_checkouts (+ _write_customers optional) >
Install > "Storefront API access token" copy karein > `src/config.ts` mein `STOREFRONT_TOKEN` mein paste.

## 2) Chalane ke liye (apne PC par)
    npm install --legacy-peer-deps
    npx expo start        # phone par Expo Go se test

## 3) Play Store build (cloud build, Android Studio ki zaroorat nahi)
1. https://expo.dev par free account banayein.
2. `npm i -g eas-cli && eas login && eas init` (projectId app.json mein khud lag jayegi)
3. Push notifications ke liye: Firebase console > project > Android app (package `com.soliches.app`) >
   `google-services.json` download karke project root mein rakhein, aur app.json ke `android` mein
   `"googleServicesFile": "./google-services.json"` add karein. Phir `eas credentials` mein FCM V1 service-account key upload karein.
4. `eas build -p android --profile production`  -> `.aab` file milegi.
   (Pehle test ke liye `--profile preview` se `.apk` bana kar phone mein install karein.)

## 4) Play Store par publish
- Google Play Console developer account (one-time $25).
- Naya app > App name "Soliches" > upload `.aab` > Store listing (icon 512x512, feature graphic 1024x500, 2+ screenshots)
- Privacy policy URL: https://soliches.com/policies/privacy-policy
- Data safety form: app push token + device info collect karti hai; payment Shopify web checkout par hota hai.
- Naye personal accounts ko production se pehle 12 testers ke saath 14 din closed testing karni parti hai.

## 5) Accounts, rewards aur notifications (backend)
`backend/AppBackend.gs` ek Google Sheet ke Apps Script mein lagta hai (poore steps file ke upar likhe hain).
Web-app URL `src/config.ts` ke `BACKEND_URL` mein jata hai. Is ke baad:
- Customer app mein naam + mobile number se account banata hai (Users tab).
- Staff "Rewards" tab mein row daal kar gift/coupon de sakta hai; "Delivered" tab mein order + phone aate hi default coupon khud ban jata hai.
- Sheet ke "Soliches App" menu se sab ko sale/offer ki notification jati hai.
Push ke liye Firebase (`google-services.json`) aur Expo project ID lazmi hain (section 3).

## 6) In-app order tracking (optional, recommended)
`backend/TrackOrder.gs` Google Apps Script mein lagayein (steps file ke upar). Shopify custom app ko sirf `read_orders` scope dein,
Admin API token Script Properties mein rakhein (app ke andar kabhi nahi). Web-app URL `src/config.ts` ke `TRACK_URL` mein paste karein.
Customer order number + phone ke aakhri 4 digits dalta hai, usay status, courier aur tracking link milta hai. `TRACK_URL` khali ho to Account tab WhatsApp par chala jata hai.

## 7) Language
Account tab mein English / اردو toggle hai (choice phone mein save rehti hai). Naye alfaz `src/i18n.tsx` mein add hote hain.
