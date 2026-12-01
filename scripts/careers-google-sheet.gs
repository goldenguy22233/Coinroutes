/**
 * Coinroutes job applications → this Google Sheet + a Drive folder for CVs.
 *
 * Setup (once):
 * 1. Create a Google Sheet (for example "Coinroutes applications").
 * 2. Extensions → Apps Script. Replace the default code with this file. Save.
 * 3. Deploy → New deployment → type Web app.
 *    Execute as: Me
 *    Who has access: Anyone
 * 4. Copy the web app URL (ends in /exec).
 * 5. Paste it into CAREERS_APPLY.googleScriptUrl in scripts/generate-careers-pages.js
 * 6. Run: node scripts/generate-careers-pages.js
 *    Then deploy the site.
 *
 * If you change this script later, deploy a new version and use the new /exec URL.
 */

var SHEET_NAME = 'Applications';
var FOLDER_NAME = 'Coinroutes CVs';

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var fileUrl = saveCv_(data);
    var sheet = getSheet_();
    sheet.appendRow([
      new Date(),
      data.role || '',
      data.name || '',
      data.email || '',
      data.portfolio || '',
      data.salary || '',
      data.linkedin || '',
      data.note || '',
      data.cvName || '',
      fileUrl,
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ ok: true });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActive();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'Submitted',
      'Role',
      'Name',
      'Email',
      'Portfolio',
      'Salary expectations',
      'LinkedIn',
      'Note',
      'CV file',
      'CV link',
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function saveCv_(data) {
  if (!data.cvBase64) return '';
  var folder = getFolder_();
  var bytes = Utilities.base64Decode(data.cvBase64);
  var name = String(data.cvName || 'resume.pdf').replace(/[^\w.\- ]+/g, '_');
  if (!/\.(pdf|docx?)$/i.test(name)) name += '.pdf';
  var mime = data.cvMime || 'application/pdf';
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  var blob = Utilities.newBlob(bytes, mime, stamp + '-' + name);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function getFolder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(FOLDER_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
