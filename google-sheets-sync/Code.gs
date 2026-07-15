/**
 * 立可檢 地獄體質測驗 — Supabase → Google Sheet 同步（只寫入）
 *
 * 作用：接收 Supabase Database Webhook 的 INSERT 事件，把每一筆
 *       作答／預約 append 到試算表對應分頁，讓團隊直接看。
 *
 * 特色：
 *   - 只寫入「給人看」的乾淨欄位，不含資料庫內部欄位（id、session_id、
 *     原始作答陣列），也不含任何資料庫金鑰。
 *   - 這支腳本本身「不需要」也「不存放」任何 Supabase 金鑰——是 Supabase
 *     主動把資料推過來，不是這裡去讀資料庫。
 *
 * 部署步驟見同資料夾的 README.md。
 */

var SHEET_ID = '1MIaRNAOBuQ8f5ocw4Oa3hOi7NsniA7I9NAKikkORd34';
var SECRET   = 'CHANGE_ME_TO_A_RANDOM_STRING';   // 換成一段亂數，並填進 Webhook 網址的 ?secret=
var TIMEZONE = 'Asia/Taipei';

// Supabase 資料表 -> 試算表分頁名稱
var TAB_NAME = { quiz_responses: '作答紀錄', bookings: '預約名單' };

// 資料表 -> 欄位定義 [表頭, 取值函式]。只列給人看的欄位。
var SCHEMA = {
  quiz_responses: [
    ['時間',     function (r) { return ts(r.created_at); }],
    ['性別',     function (r) { return r.gender || ''; }],
    ['體質結果', function (r) { return r.result_name || r.result_type || ''; }],
    ['Email',    function (r) { return r.email || ''; }],
    ['想收優惠', function (r) { return r.news ? '是' : ''; }]
  ],
  bookings: [
    ['時間',     function (r) { return ts(r.created_at); }],
    ['姓名',     function (r) { return r.name || ''; }],
    ['電話',     function (r) { return r.phone || ''; }],
    ['Email',    function (r) { return r.email || ''; }],
    ['體質結果', function (r) { return r.result_name || r.result_type || ''; }]
  ]
};

function doPost(e) {
  // 驗證共享密鑰（放在網址 ?secret=...；Apps Script 讀不到自訂 HTTP header）
  if (SECRET && SECRET !== 'CHANGE_ME_TO_A_RANDOM_STRING') {
    if (!e || !e.parameter || e.parameter.secret !== SECRET) {
      return out({ ok: false, msg: 'unauthorized' });
    }
  }

  var payload;
  try { payload = JSON.parse(e.postData.contents); }
  catch (err) { return out({ ok: false, msg: 'bad json' }); }

  var table  = payload && payload.table;
  var record = payload && payload.record;   // Supabase webhook: { type, table, record, ... }
  if (!table || !record || !SCHEMA[table]) return out({ ok: true, msg: 'ignored' });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);                     // 同時多筆寫入時排隊，避免互相蓋掉
  try { appendRow(table, record); }
  finally { lock.releaseLock(); }
  return out({ ok: true });
}

function appendRow(table, record) {
  var ss    = SpreadsheetApp.openById(SHEET_ID);
  var name  = TAB_NAME[table] || table;
  var cols  = SCHEMA[table];
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {           // 第一次先寫表頭
    sheet.appendRow(cols.map(function (c) { return c[0]; }));
    sheet.getRange(1, 1, 1, cols.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  sheet.appendRow(cols.map(function (c) { return c[1](record); }));
}

function ts(iso) {
  if (!iso) return '';
  return Utilities.formatDate(new Date(iso), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
