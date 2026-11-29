/**
 * SOLICHES APP BACKEND  (Google Sheet + Apps Script)
 * Accounts (mobile number), delivery rewards/coupons aur push notifications.
 *
 * SETUP (ek dafa):
 * 1. Nayi Google Sheet banayein, naam "Soliches App".
 * 2. Extensions > Apps Script > yeh poora code paste karein > Save.
 * 3. Function "setup" chalayein (Run). Ijazat maange to Allow karein. Is se 4 tabs ban jate hain:
 *    Users, Rewards, Delivered, Settings.
 * 4. Deploy > New deployment > type "Web app" > Execute as: Me, Who has access: Anyone > Deploy.
 *    Jo URL mile (…/exec) woh app ke src/config.ts mein BACKEND_URL mein jata hai.
 * 5. Function "installTrigger" ek dafa chalayein: har 15 minute mein naye rewards process aur notify honge.
 *
 * ROZ KA ISTEMAL (sheet ke upar "Soliches App" menu):
 * - Staff gift dena chahe: "Rewards" tab mein nayi row -> Phone, Title, Note, Code, Expires (ID khali chhor dein).
 * - Order deliver ho: "Delivered" tab mein OrderNo aur Phone likh dein (ya apni tracking sheet se
 *   IMPORTRANGE/QUERY se le aayein). Settings wala default coupon khud us customer ko mil jata hai.
 * - Sab ko sale/offer ki notification: menu > "Sab ko notification bhejein".
 */

var SHEETS = {
  Users: ["Phone", "Name", "Token", "Registered", "LastSeen"],
  Rewards: ["ID", "Phone", "Title", "Note", "Code", "Expires", "OrderNo", "Used", "Notified", "Created"],
  Delivered: ["OrderNo", "Phone", "Processed"],
  Settings: ["Key", "Value"]
};
var DEFAULTS = [
  ["reward_title", "Thank you gift: 15% off your next order"],
  ["reward_note", "Your order was delivered. Use this coupon on your next purchase in the app."],
  ["reward_code", "STAR15"],
  ["reward_valid_days", 30],
  ["push_reward_title", "Your gift is ready 🎁"],
  ["push_reward_body", "Open the Soliches app to see your coupon."]
];

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Soliches App")
    .addItem("Sab ko notification bhejein", "menuSendToAll")
    .addItem("Delivered orders process karein", "runNow")
    .addItem("Sheets setup / repair", "setup")
    .addToUi();
}

function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(SHEETS[name]);
      sh.getRange(1, 1, 1, SHEETS[name].length).setFontWeight("bold");
      sh.setFrozenRows(1);
    }
  });
  var st = ss.getSheetByName("Settings");
  var have = rows_("Settings").map(function (r) { return r.Key; });
  DEFAULTS.forEach(function (d) { if (have.indexOf(d[0]) === -1) st.appendRow(d); });
  // phone columns text rahein taake 0 se shuru hone wale number kharab na hon
  ["Users", "Rewards"].forEach(function (n) { ss.getSheetByName(n).getRange("A:B").setNumberFormat("@"); });
  ss.getSheetByName("Delivered").getRange("A:B").setNumberFormat("@");
}

function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "runNow") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("runNow").timeBased().everyMinutes(15).create();
}

/* ---------------- helpers ---------------- */

function phone_(raw) {
  var d = String(raw == null ? "" : raw).replace(/\D/g, "").slice(-10);
  return d.length === 10 && d.charAt(0) === "3" ? "0" + d : "";
}
function sheet_(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function rows_(name) {
  var sh = sheet_(name), v = sh.getDataRange().getValues(), head = v[0], out = [];
  for (var i = 1; i < v.length; i++) {
    var o = { _row: i + 1 };
    for (var c = 0; c < head.length; c++) o[head[c]] = v[i][c];
    out.push(o);
  }
  return out;
}
function col_(name, header) { return SHEETS[name].indexOf(header) + 1; }
function set_(name, row, header, value) { sheet_(name).getRange(row, col_(name, header)).setValue(value); }
function setting_(key) {
  var r = rows_("Settings").filter(function (x) { return x.Key === key; })[0];
  return r ? r.Value : "";
}
function dateStr_(d) {
  if (!d) return "";
  if (Object.prototype.toString.call(d) !== "[object Date]") return String(d);
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------------- web app (app yahan baat karti hai) ---------------- */

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents || "{}");
    if (d.action !== "register") return json_({ ok: false });
    var token = String(d.token || "");
    if (token && token.indexOf("ExponentPushToken") !== 0) token = "";
    var phone = phone_(d.phone), name = String(d.name || "").slice(0, 60);
    if (!token && !phone) return json_({ ok: false });

    var users = rows_("Users"), now = new Date(), hit = null;
    if (token) hit = users.filter(function (u) { return u.Token === token; })[0];
    if (!hit && phone) hit = users.filter(function (u) { return phone_(u.Phone) === phone && (!u.Token || !token); })[0];
    if (hit) {
      if (phone) set_("Users", hit._row, "Phone", phone);
      if (name) set_("Users", hit._row, "Name", name);
      if (token) set_("Users", hit._row, "Token", token);
      set_("Users", hit._row, "LastSeen", now);
    } else {
      sheet_("Users").appendRow([phone, name, token, now, now]);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var p = e.parameter || {};
  if (p.action !== "rewards") return json_({ ok: true });
  var phone = phone_(p.phone);
  if (!phone) return json_({ rewards: [] });
  var today = dateStr_(new Date());
  var list = rows_("Rewards").filter(function (r) {
    if (phone_(r.Phone) !== phone || !r.Title) return false;
    var exp = dateStr_(r.Expires);
    return !exp || exp >= today;
  }).map(function (r) {
    return {
      id: String(r.ID || "row" + r._row), title: String(r.Title), note: String(r.Note || ""), code: String(r.Code || ""),
      expires: dateStr_(r.Expires), orderNo: String(r.OrderNo || ""), used: String(r.Used || "").toLowerCase() === "yes"
    };
  }).reverse();
  return json_({ rewards: list });
}

/* ---------------- rewards ---------------- */

/** Trigger har 15 minute mein yeh chalata hai; menu se bhi chal sakta hai. */
function runNow() {
  processDelivered();
  notifyNewRewards();
}

/** "Delivered" tab ki nayi rows par default coupon ka reward banata hai. */
function processDelivered() {
  var title = setting_("reward_title"), note = setting_("reward_note"), code = setting_("reward_code");
  var days = Number(setting_("reward_valid_days")) || 30;
  var done = {};
  rows_("Rewards").forEach(function (r) { if (r.OrderNo) done[String(r.OrderNo)] = true; });
  rows_("Delivered").forEach(function (d) {
    if (d.Processed || !d.OrderNo) return;
    var phone = phone_(d.Phone), order = String(d.OrderNo).replace(/^#/, "");
    if (!phone) return set_("Delivered", d._row, "Processed", "bad phone");
    if (!done[order]) {
      var exp = new Date(); exp.setDate(exp.getDate() + days);
      sheet_("Rewards").appendRow([Utilities.getUuid().slice(0, 8), phone, title, note, code, exp, order, "", "", new Date()]);
      done[order] = true;
    }
    set_("Delivered", d._row, "Processed", new Date());
  });
}

/** Jin rewards ki notification abhi nahi gayi, un customers ko push bhejta hai. */
function notifyNewRewards() {
  var users = rows_("Users");
  rows_("Rewards").forEach(function (r) {
    if (r.Notified || !r.Title) return;
    if (!r.ID) set_("Rewards", r._row, "ID", Utilities.getUuid().slice(0, 8));
    if (!r.Created) set_("Rewards", r._row, "Created", new Date());
    var phone = phone_(r.Phone);
    if (!phone) return set_("Rewards", r._row, "Notified", "bad phone");
    var tokens = users.filter(function (u) { return phone_(u.Phone) === phone && u.Token; }).map(function (u) { return u.Token; });
    if (!tokens.length) return; // app abhi install/register nahi: jab karega tab reward app mein nazar aa jayega
    push_(tokens, setting_("push_reward_title"), setting_("push_reward_body"), { screen: "rewards" });
    set_("Rewards", r._row, "Notified", new Date());
  });
}

/* ---------------- notifications ---------------- */

function menuSendToAll() {
  var ui = SpreadsheetApp.getUi();
  var t = ui.prompt("Notification ka title", "Maslan: Winter Sale 🔥", ui.ButtonSet.OK_CANCEL);
  if (t.getSelectedButton() !== ui.Button.OK || !t.getResponseText()) return;
  var b = ui.prompt("Notification ka message", "Maslan: Up to 30% off, sirf aaj", ui.ButtonSet.OK_CANCEL);
  if (b.getSelectedButton() !== ui.Button.OK) return;
  var c = ui.prompt("Tap karne par kya khule? (optional)", "Collection ka handle likhein, maslan 11-11-sale. Khali chhor dein to app ka Home khulega.", ui.ButtonSet.OK_CANCEL);
  if (c.getSelectedButton() !== ui.Button.OK) return;
  var handle = c.getResponseText().trim();
  var n = sendToAll(t.getResponseText(), b.getResponseText(), handle ? { collection: handle } : {});
  ui.alert(n + " phones ko notification bhej di gayi.");
}

function sendToAll(title, body, data) {
  var seen = {}, tokens = [];
  rows_("Users").forEach(function (u) { if (u.Token && !seen[u.Token]) { seen[u.Token] = true; tokens.push(u.Token); } });
  push_(tokens, title, body, data || {});
  return tokens.length;
}

function push_(tokens, title, body, data) {
  for (var i = 0; i < tokens.length; i += 100) {
    var msgs = tokens.slice(i, i + 100).map(function (t) {
      return { to: t, title: title, body: body, data: data || {}, channelId: "default", sound: "default" };
    });
    UrlFetchApp.fetch("https://exp.host/--/api/v2/push/send", {
      method: "post", contentType: "application/json", payload: JSON.stringify(msgs), muteHttpExceptions: true
    });
  }
}
