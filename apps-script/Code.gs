// ===== 舊埤里服務網站 後台（貼到 Google 試算表 → 擴充功能 → Apps Script）=====
// 工作表「案件」：民眾反映、服務申請、活動報名
// 工作表「公告」：里長自己填，網站自動顯示

const CASE_SHEET = '案件';
const NEWS_SHEET = '公告';
const PHOTO_FOLDER = '舊埤里反映照片';
const CASE_HEADERS = ['案號', '時間', '類別', '項目', '稱呼', '手機', '地點', 'GPS', '說明', '照片', '狀態', '回覆給民眾', '內部備註'];
const NEWS_HEADERS = ['日期', '分類', '標題', '內容', '顯示'];
const STATUS_LIST = ['已受理', '處理中', '已完成', '無法處理'];
// 同一支手機送件上限（防洗版）
const LIMIT_PER_HOUR = 3;
const LIMIT_PER_DAY = 10;
const NEWS_TYPES = ['停水停電', '垃圾車', '消毒', '活動', '補助消息'];

// 設定里長發公告密碼：把下面引號裡改成密碼 → 上方選 setAdminPassword → 執行 → 再把引號清空
// （密碼存在專案設定裡，不會出現在網站或 GitHub 上）
function setAdminPassword() {
  const pw = '';
  if (pw.length < 6) throw new Error('密碼至少 6 個字');
  PropertiesService.getScriptProperties().setProperty('ADMIN_PASSWORD', pw);
}

// 第一次使用：在 Apps Script 上方選 setup → 執行
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cs = getSheet_(CASE_SHEET, CASE_HEADERS);
  cs.getRange('K2:K').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS_LIST).build());
  cs.setColumnWidths(1, 13, 120);
  const ns = getSheet_(NEWS_SHEET, NEWS_HEADERS);
  ns.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(NEWS_TYPES).build());
  ns.getRange('E2:E').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['是', '否']).build());
  if (ns.getLastRow() < 2) ns.appendRow([new Date(), '活動', '里民服務網上線囉', '有任何問題都可以在網站拍照反映！', '是']);
  const s1 = ss.getSheetByName('工作表1');
  if (s1 && ss.getSheets().length > 2) ss.deleteSheet(s1);
  getFolder_();
}

function doGet(e) {
  const p = e.parameter || {};
  try {
    if (p.action === 'news') return json_({ ok: true, items: getNews_() });
    if (p.action === 'status') return json_({ ok: true, items: getStatus_(p.phone, p.caseNo) });
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'admin') return json_(admin_(d));
    // 陷阱欄位：真人看不到，有填 = 機器人，假裝成功但不存
    if (d.website) return json_({ ok: true, caseNo: makeCaseNo_() });
    const phone = String(d.phone || '').replace(/\D/g, '');
    if (!/^0\d{8,9}$/.test(phone)) return json_({ ok: false, error: '手機格式錯誤' });
    const limitMsg = checkLimit_(phone);
    if (limitMsg) return json_({ ok: false, error: limitMsg });

    const caseNo = makeCaseNo_();
    const photoLinks = (d.photos || []).slice(0, 3).map((b64, i) => savePhoto_(b64, `${caseNo}-${i + 1}.jpg`));
    getSheet_(CASE_SHEET, CASE_HEADERS).appendRow([
      caseNo, new Date(), clip_(d.category, 20), clip_(d.item, 50), clip_(d.name, 30), "'" + phone,
      clip_(d.location, 200), d.gps ? 'https://maps.google.com/?q=' + clip_(d.gps, 40) : '',
      clip_(d.desc, 2000), photoLinks.join('\n'), '已受理', '', ''
    ]);
    notify_(caseNo, d, phone, photoLinks);
    return json_({ ok: true, caseNo });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// ===== 里長專用（發公告、下架）=====
function admin_(d) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pw_fail') || 0);
  if (fails >= 10) return { ok: false, error: '密碼錯太多次，請 10 分鐘後再試' };
  const pw = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!pw) return { ok: false, error: '尚未設定密碼' };
  if (String(d.password || '') !== pw) {
    cache.put('pw_fail', String(fails + 1), 600);
    return { ok: false, error: '密碼錯誤' };
  }
  cache.remove('pw_fail');

  if (d.op === 'changepw') {
    const np = String(d.newPassword || '');
    if (np.length < 6) return { ok: false, error: '新密碼至少 6 個字' };
    PropertiesService.getScriptProperties().setProperty('ADMIN_PASSWORD', np);
    return { ok: true };
  }

  const sh = getSheet_(NEWS_SHEET, NEWS_HEADERS);

  if (d.op === 'add') {
    const type = NEWS_TYPES.includes(d.type) ? d.type : '';
    const title = clip_(d.title, 100).trim();
    if (!type || !title) return { ok: false, error: '請選分類並填標題' };
    const date = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : fmtDate_(new Date());
    sh.appendRow([date, type, title, clip_(d.content, 2000), '是']);
    return { ok: true };
  }
  if (d.op === 'hide' || d.op === 'show') {
    const row = Number(d.row);
    if (!(row >= 2 && row <= sh.getLastRow()) || sh.getRange(row, 3).getValue() !== d.title) {
      return { ok: false, error: '找不到這則公告，請重新整理' };
    }
    sh.getRange(row, 5).setValue(d.op === 'hide' ? '否' : '是');
    return { ok: true };
  }
  // list：最近 30 則（含已下架）
  if (sh.getLastRow() < 2) return { ok: true, items: [] };
  const items = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues()
    .map((r, i) => ({ row: i + 2, date: fmtDate_(r[0]), type: r[1], title: r[2], content: r[3], shown: r[4] !== '否' }))
    .filter(n => n.title)
    .sort((a, b) => b.date.localeCompare(a.date) || b.row - a.row)
    .slice(0, 30);
  return { ok: true, items };
}

function getNews_() {
  const sh = getSheet_(NEWS_SHEET, NEWS_HEADERS);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues()
    .map((r, i) => ({ i, date: fmtDate_(r[0]), type: r[1], title: r[2], content: r[3], shown: r[4] !== '否' }))
    .filter(n => n.title && n.shown)
    .sort((a, b) => b.date.localeCompare(a.date) || b.i - a.i) // 同一天：後發的在上面
    .map(({ date, type, title, content }) => ({ date, type, title, content }));
}

// 手機 + 案件編號都對才回傳；只給狀態，不回傳姓名、地點等個資
function getStatus_(phone, caseNo) {
  phone = String(phone || '').replace(/\D/g, '');
  caseNo = String(caseNo || '').replace(/\D/g, '');
  if (!/^0\d{8,9}$/.test(phone) || !caseNo) return [];
  const sh = getSheet_(CASE_SHEET, CASE_HEADERS);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues()
    .filter(r => String(r[5]).replace(/\D/g, '') === phone && String(r[0]) === caseNo)
    .map(r => ({ caseNo: r[0], date: fmtDate_(r[1]), item: r[3], status: r[10] || '已受理', reply: r[11] }));
}

// 同一支手機 1 小時、1 天內的送件次數
function checkLimit_(phone) {
  const sh = getSheet_(CASE_SHEET, CASE_HEADERS);
  const n = sh.getLastRow() - 1;
  if (n < 1) return '';
  const rows = sh.getRange(2 + Math.max(0, n - 500), 2, Math.min(n, 500), 5).getValues(); // 只看最近 500 筆
  const now = Date.now();
  let hour = 0, day = 0;
  rows.forEach(r => {
    if (String(r[4]).replace(/\D/g, '') !== phone || !(r[0] instanceof Date)) return;
    const age = now - r[0].getTime();
    if (age < 3600e3) hour++;
    if (age < 86400e3) day++;
  });
  if (hour >= LIMIT_PER_HOUR) return '這支手機 1 小時內送出太多次了，請稍後再試，急事請直接打電話。';
  if (day >= LIMIT_PER_DAY) return '這支手機今天已送出太多次了，請明天再試，急事請直接打電話。';
  return '';
}

function makeCaseNo_() {
  const today = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyMMdd');
  const props = PropertiesService.getScriptProperties();
  const key = 'seq_' + today;
  const n = Number(props.getProperty(key) || 0) + 1;
  props.setProperty(key, String(n));
  return today + String(n).padStart(3, '0');
}

function savePhoto_(dataUrl, filename) {
  const m = String(dataUrl).match(/^data:(image\/\w+);base64,(.+)$/);
  if (!m) return '';
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], filename);
  return getFolder_().createFile(blob).getUrl();
}

function getFolder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
}

// 有新案件時寄 Email 給試算表擁有者
function notify_(caseNo, d, phone, photos) {
  try {
    const to = Session.getEffectiveUser().getEmail();
    if (!to) return;
    MailApp.sendEmail(to, `【舊埤里】新${d.category}：${d.item}（${caseNo}）`, [
      `案號：${caseNo}`, `類別：${d.category} / ${d.item}`, `稱呼：${d.name || '-'}`, `手機：${phone}`,
      `地點：${d.location || '-'}`, d.gps ? `地圖：https://maps.google.com/?q=${d.gps}` : '',
      `說明：${d.desc || '-'}`, photos.length ? `照片：\n${photos.join('\n')}` : '',
      '', '處理後請到試算表更新「狀態」和「回覆給民眾」。', SpreadsheetApp.getActiveSpreadsheet().getUrl()
    ].filter(Boolean).join('\n'));
  } catch (err) { console.error(err); }
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#eaf4ec');
    sh.setFrozenRows(1);
  }
  return sh;
}

const clip_ = (s, n) => String(s || '').slice(0, n);
const fmtDate_ = v => v instanceof Date ? Utilities.formatDate(v, 'Asia/Taipei', 'yyyy-MM-dd') : String(v || '');
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
