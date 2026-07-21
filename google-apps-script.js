// Google Apps Script — paste this into Extensions > Apps Script in your Google Sheet
// Then deploy as web app: Deploy > New deployment > Web app > Execute as "Me", Access "Anyone"

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = JSON.parse(e.postData.contents);

  if (data.type === "booking") {
    var bookSheet = ss.getSheetByName("bookings") || ss.insertSheet("bookings");
    if (bookSheet.getLastRow() === 0) {
      bookSheet.appendRow(["timestamp", "name", "phone", "email", "gender", "result_type", "result_name"]);
    }
    bookSheet.appendRow([
      new Date().toISOString(),
      data.name || "",
      data.phone || "",
      data.email || "",
      data.gender || "",
      data.result_type || "",
      data.result_name || ""
    ]);
  } else {
    var sheet = ss.getSheetByName("responses") || ss.getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["timestamp", "name", "gender", "email", "phone", "newsletter", "result_type", "result_name", "answers"]);
      if (sheet.getName() === "Sheet1") sheet.setName("responses");
    }
    sheet.appendRow([
      new Date().toISOString(),
      data.name || "",
      data.gender || "",
      data.email || "",
      data.phone || "",
      data.newsletter ? "yes" : "no",
      data.result_type || "",
      data.result_name || "",
      JSON.stringify(data.answers || [])
    ]);
  }

  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}
