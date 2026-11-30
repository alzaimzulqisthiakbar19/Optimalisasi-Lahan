/**
 * FIELDOPS — Google Apps Script backend
 * Database: Google Sheets
 *
 * SETUP:
 * 1. Buat Google Spreadsheet kosong.
 * 2. Extensions > Apps Script, tempel kode ini ke Code.gs.
 * 3. Jalankan setup() satu kali dan berikan izin.
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me | Who has access: Anyone (atau sesuai kebijakan organisasi).
 * 5. Salin URL /exec ke config.js pada GitHub.
 *
 * Catatan: frontend GitHub Pages menggunakan JSONP (GET) agar dapat membaca
 * respons lintas domain. Jangan gunakan endpoint publik ini untuk data rahasia
 * sebelum menambahkan autentikasi dan kontrol akses yang memadai.
 */

const SHEET_NAME = 'Laporan';
const HEADERS = [
  'ID','Waktu Input','Tanggal','Surveyor','Proyek','Lokasi','Aktivitas','Status',
  'Jam Mulai','Jam Selesai','Target','Realisasi','Satuan','Personel',
  'Koordinat','Kendala','Rekomendasi'
];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Buka Apps Script dari Google Spreadsheet (Extensions > Apps Script).');
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,HEADERS.length).setFontWeight('bold').setBackground('#10243a').setFontColor('#ffffff');
    sh.autoResizeColumns(1, HEADERS.length);
  }
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  return 'Setup selesai. Spreadsheet ID tersimpan.';
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const callback = String(p.callback || 'callback').replace(/[^\w.$]/g, '');
  let result;
  try {
    if (!isAuthorized_(p.token)) throw new Error('Token tidak valid.');
    if (p.action === 'list') result = { ok:true, data:listReports_() };
    else if (p.action === 'submit') {
      const payload = JSON.parse(p.payload || '{}');
      result = { ok:true, data:saveReport_(payload) };
    } else result = { ok:false, message:'Action tidak dikenal.' };
  } catch (err) {
    result = { ok:false, message:err.message || String(err) };
  }
  const js = callback + '(' + JSON.stringify(result).replace(/</g, '\\u003c') + ');';
  return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function isAuthorized_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  // Jika API_TOKEN belum diatur, endpoint tidak meminta token.
  return !expected || token === expected;
}

function saveReport_(r) {
  validate_(r);
  const sh = getSheet_();
  const id = String(r.id || ('RPT-' + new Date().getTime()));
  const row = [
    id, new Date(), String(r.date || ''), String(r.surveyor || ''),
    String(r.project || ''), String(r.location || ''), String(r.activity || ''),
    String(r.status || 'Berjalan'), String(r.startTime || ''), String(r.endTime || ''),
    Number(r.target || 0), Number(r.actual || 0), String(r.unit || ''),
    Number(r.personnel || 1), String(r.coordinate || ''),
    String(r.issue || ''), String(r.recommendation || '')
  ];
  // Lock mencegah dua submit bersamaan menulis pada baris yang sama.
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { sh.appendRow(row); } finally { lock.releaseLock(); }
  return { id:id, saved:true };
}

function listReports_() {
  const sh = getSheet_();
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  return values.slice(1).filter(row => row[0]).map(row => ({
    id:String(row[0]),
    createdAt: row[1] instanceof Date ? row[1].toISOString() : String(row[1] || ''),
    date: normalizeDate_(row[2]),
    surveyor:String(row[3] || ''),
    project:String(row[4] || ''),
    location:String(row[5] || ''),
    activity:String(row[6] || ''),
    status:String(row[7] || 'Menunggu'),
    startTime:String(row[8] || ''),
    endTime:String(row[9] || ''),
    target:Number(row[10] || 0),
    actual:Number(row[11] || 0),
    unit:String(row[12] || ''),
    personnel:Number(row[13] || 1),
    coordinate:String(row[14] || ''),
    issue:String(row[15] || ''),
    recommendation:String(row[16] || '')
  })).reverse();
}

function validate_(r) {
  const required = ['surveyor','date','project','location','activity','status','unit'];
  required.forEach(k => { if (!String(r[k] || '').trim()) throw new Error('Kolom wajib belum diisi: ' + k); });
  if (!isFinite(Number(r.target)) || Number(r.target) < 0) throw new Error('Target tidak valid.');
  if (!isFinite(Number(r.actual)) || Number(r.actual) < 0) throw new Error('Realisasi tidak valid.');
  if (!['Berjalan','Selesai','Terkendala','Menunggu'].includes(String(r.status))) throw new Error('Status tidak valid.');
}

function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Database belum disiapkan. Jalankan setup() terlebih dahulu.');
  const ss = SpreadsheetApp.openById(id);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) throw new Error('Sheet Laporan tidak ditemukan.');
  return sh;
}

function normalizeDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '').slice(0,10);
}

/** Jalankan manual untuk mengaktifkan token API sederhana.
 * Token ini akan terlihat pada frontend, jadi hanya berguna sebagai
 * penghalang dasar, bukan autentikasi pengguna/admin.
 */
function setOptionalApiToken() {
  PropertiesService.getScriptProperties().setProperty('API_TOKEN', 'GANTI_DENGAN_TOKEN_PANJANG');
}
