// In-app "Track order" ka backend. Google Apps Script (script.google.com) mein naya project:
// 1) Project Settings > Script properties: SHOP = soliches.com ya xxxx.myshopify.com ka myshopify domain,
//    ADMIN_TOKEN = Shopify custom app ka Admin API token (sirf scope: read_orders).
// 2) Deploy > New deployment > Web app (Execute as: Me, Access: Anyone) > URL ko src/config.ts ke TRACK_URL mein paste karein.
// Customer ko sirf order number + phone ke aakhri 4 digits se status milta hai (koi address/naam wapas nahi jata).

function doGet(e) {
  var p = PropertiesService.getScriptProperties();
  var order = String(e.parameter.order || "").replace(/\D/g, "");
  var last4 = String(e.parameter.phone || "").replace(/\D/g, "");
  if (!order || last4.length !== 4) return out({ found: false });

  var url = "https://" + p.getProperty("SHOP") + "/admin/api/2026-07/orders.json?status=any&name=" +
            encodeURIComponent("#" + order) + "&fields=name,phone,shipping_address,customer,fulfillment_status,financial_status,cancelled_at,fulfillments";
  var r = UrlFetchApp.fetch(url, { headers: { "X-Shopify-Access-Token": p.getProperty("ADMIN_TOKEN") }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return out({ found: false });

  var o = (JSON.parse(r.getContentText()).orders || [])[0];
  if (!o) return out({ found: false });

  var phones = [o.phone, o.shipping_address && o.shipping_address.phone, o.customer && o.customer.phone]
    .filter(Boolean).map(function (x) { return String(x).replace(/\D/g, "").slice(-4); });
  if (phones.indexOf(last4) === -1) return out({ found: false });

  var f = (o.fulfillments || []).filter(function (x) { return x.status !== "cancelled"; }).pop();
  var status = o.cancelled_at ? "Cancelled"
    : f ? (f.shipment_status ? cap(f.shipment_status.replace(/_/g, " ")) : "Dispatched")
    : "Processing";
  return out({
    found: true,
    status: status,
    courier: f ? f.tracking_company || "" : "",
    trackingNumber: f ? f.tracking_number || "" : "",
    trackingUrl: f ? f.tracking_url || "" : ""
  });
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
