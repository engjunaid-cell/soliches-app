// Google Sheet mein: Extensions > Apps Script > yeh code paste > Deploy > Web app
// (Execute as: Me, Access: Anyone) -> URL ko src/config.ts ke PUSH_REGISTER_URL mein daalein.
// Sheet ka pehla tab "Tokens" rakhein. Columns: token | platform | ts

function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  if (!d.token || String(d.token).indexOf("ExponentPushToken") !== 0) return ContentService.createTextOutput("bad");
  var sh = SpreadsheetApp.getActive().getSheetByName("Tokens") || SpreadsheetApp.getActive().insertSheet("Tokens");
  var tokens = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().flat();
  if (tokens.indexOf(d.token) === -1) sh.appendRow([d.token, d.platform, d.ts]);
  return ContentService.createTextOutput("ok");
}

// Sab ko notification bhejne ke liye is function ko edit karke run karein.
function sendToAll() {
  var title = "Soliches Sale 🔥";
  var body  = "Pack of 2 par khaas offer — abhi dekhein!";
  var data  = { collection: "all" }; // ya { handle: "product-handle" }  (tap par wahi page khulega)

  var sh = SpreadsheetApp.getActive().getSheetByName("Tokens");
  var tokens = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().flat().filter(String);
  for (var i = 0; i < tokens.length; i += 100) {
    var msgs = tokens.slice(i, i + 100).map(function (t) {
      return { to: t, title: title, body: body, data: data, channelId: "default", sound: "default" };
    });
    UrlFetchApp.fetch("https://exp.host/--/api/v2/push/send", {
      method: "post", contentType: "application/json", payload: JSON.stringify(msgs)
    });
  }
}
