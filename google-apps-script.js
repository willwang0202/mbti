// Google Apps Script — paste this into Extensions > Apps Script in your Google Sheet
// Then deploy as web app: Deploy > Manage deployments > edit existing > Save new version

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = JSON.parse(e.postData.contents);

  var sheet = ss.getSheetByName("responses") || ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["time", "name", "gender", "email", "phone", "newsletter", "result type", "result name", "answers"]);
    if (sheet.getName() === "Sheet1") sheet.setName("responses");
  }

  var values = [
    new Date().toISOString(),
    data.name || "",
    data.gender || "",
    data.email || "",
    data.phone || "",
    data.newsletter ? "yes" : "no",
    data.result_type || "",
    data.result_name || "",
    JSON.stringify(data.answers || [])
  ];

  var row = sheet.getLastRow() + 1;
  var range = sheet.getRange(row, 1, 1, values.length);
  range.setNumberFormat("@");
  range.setValues([values]);

  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}
