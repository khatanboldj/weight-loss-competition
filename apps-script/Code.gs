/**
 * Жин хасах уралдаан — GitHub хуудаснаас ирэх хэмжээсийг Google Sheet-д бичнэ.
 * Sheet "Data": A ID | B Нэр | C Эхний жин | D Эцсийн жин | E Эхний өөх | F Эцсийн өөх |
 *               G Эхний бүсэлхий | H Эцсийн бүсэлхий | I Сүүлд шинэчилсэн | J..N томъёо
 * Sheet "Codes": A ID | B Нэр | C Код
 */
const W = { w: 0.5, f: 0.3, c: 0.2 };

function doGet() {
  // Зөвхөн нэрсийн жагсаалт буцаана (хэмжээс, код буцаахгүй)
  const rows = dataRows_();
  return json_({ ok: true, people: rows.map(r => ({ id: r.id, name: r.name })) });
}

function doPost(e) {
  let req = {};
  try { req = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const person = dataRows_().find(r => r.id === String(req.id || ''));
    if (!person) return json_({ ok: false, error: 'not_found' });
    if (!checkCode_(person.id, req.code)) return json_({ ok: false, error: 'bad_code' });

    const sh = SpreadsheetApp.getActive().getSheetByName('Data');
    if (req.action === 'save') {
      const w1 = num_(req.w1), f1 = num_(req.f1), c1 = num_(req.c1);
      if (w1 == null || f1 == null || c1 == null) return json_({ ok: false, error: 'missing' });
      if (w1 < 20 || w1 > 300 || f1 < 2 || f1 > 70 || c1 < 30 || c1 > 200) return json_({ ok: false, error: 'range' });
      const stamp = Utilities.formatDate(new Date(), 'Asia/Ulaanbaatar', 'yyyy-MM-dd HH:mm');
      sh.getRange(person.row, 4).setValue(w1);
      sh.getRange(person.row, 6).setValue(f1);
      sh.getRange(person.row, 8, 1, 2).setValues([[c1, stamp]]);
    } else if (req.action === 'clear') {
      sh.getRange(person.row, 4).clearContent();
      sh.getRange(person.row, 6).clearContent();
      sh.getRange(person.row, 8, 1, 2).clearContent();
    } else if (req.action !== 'get') {
      return json_({ ok: false, error: 'bad_action' });
    }
    SpreadsheetApp.flush();
    const p = dataRows_().find(r => r.id === person.id);
    return json_({ ok: true, person: result_(p) });
  } finally {
    lock.releaseLock();
  }
}

function dataRows_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Data');
  const vals = sh.getRange(2, 1, 20, 9).getValues();
  const out = [];
  vals.forEach((v, i) => {
    if (!v[0] || !v[1]) return;
    out.push({ row: i + 2, id: String(v[0]), name: String(v[1]),
      w0: num_(v[2]), w1: num_(v[3]), f0: num_(v[4]), f1: num_(v[5]),
      c0: num_(v[6]), c1: num_(v[7]), at: v[8] ? String(v[8]) : '' });
  });
  return out;
}

function checkCode_(id, code) {
  const vals = SpreadsheetApp.getActive().getSheetByName('Codes').getRange(2, 1, 49, 3).getValues();
  const hit = vals.find(v => String(v[0]) === id);
  return !!hit && String(hit[2]).trim() !== '' && String(hit[2]).trim() === String(code || '').trim();
}

function result_(p) {
  const done = p.w1 != null && p.f1 != null && p.c1 != null;
  const wl = done ? (p.w0 - p.w1) / p.w0 * 100 : null;
  const fl = done ? p.f0 - p.f1 : null;
  const cl = done ? (p.c0 - p.c1) / p.c0 * 100 : null;
  return { id: p.id, name: p.name, w0: p.w0, f0: p.f0, c0: p.c0, w1: p.w1, f1: p.f1, c1: p.c1, at: p.at,
    done: done, wl: wl, fl: fl, cl: cl, score: done ? wl * W.w + fl * W.f + cl * W.c : null };
}

function num_(v) {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return isFinite(n) ? n : null;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
