/**
 * Жин хасах уралдаан — Google Apps Script (v2)
 * Sheet "Data":  A ID | B Нэр | C Эхний жин | D Эцсийн жин | E Эхний өөх | F Эцсийн өөх |
 *                G Эхний бүсэлхий | H Эцсийн бүсэлхий | I Сүүлд шинэчилсэн | J..N томъёо |
 *                O Хүйс (m/f) | P Нас | Q Өндөр | R Хүзүү | S Ташаа
 * Sheet "Codes": A ID | B Нэр | C Код | E2 Самбарын admin key | E4 Бөглөх хуудас нээлттэй эсэх (TRUE/FALSE)
 */
const W = { w: 0.5, f: 0.3, c: 0.2 };
const OPEN_AT = new Date('2026-12-25T12:00:00+08:00'); // энэ цагаас автоматаар нээгдэнэ

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'all') {
    if (!checkAdmin_(p.key)) return json_({ ok: false, error: 'bad_key' });
    return json_({ ok: true, open: isOpen_(), at: new Date().toISOString(), people: dataRows_().map(result_) });
  }
  // Оролцогчдын (зөвхөн харах) самбар — түлхүүргүй
  if (p.action === 'board') {
    return json_({ ok: true, open: isOpen_(), at: new Date().toISOString(), people: dataRows_().map(result_) });
  }
  // Оролцогчдод зөвхөн нэрсийн жагсаалт ба нээлттэй эсэх
  return json_({ ok: true, open: isOpen_(), openAt: OPEN_AT.toISOString(), people: dataRows_().map(r => ({ id: r.id, name: r.name })) });
}

function doPost(e) {
  let req = {};
  try { req = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

  // Зохион байгуулагч: бөглөх хуудсыг бүгдэд нээх / хаах
  if (req.action === 'setOpen') {
    if (!checkAdmin_(req.key)) return json_({ ok: false, error: 'bad_key' });
    SpreadsheetApp.getActive().getSheetByName('Codes').getRange('E4').setValue(req.open ? 'TRUE' : 'FALSE');
    return json_({ ok: true, open: isOpen_() });
  }
  // Нээгдэх хүртэл зөвхөн зохион байгуулагчийн түлхүүртэй хүсэлтийг хүлээж авна
  if (!isOpen_() && !checkAdmin_(req.adminKey)) return json_({ ok: false, error: 'locked' });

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
      const sex = req.sex === 'f' ? 'f' : req.sex === 'm' ? 'm' : person.sex;
      sh.getRange(person.row, 15, 1, 5).setValues([[sex || '', opt_(req.age), opt_(req.ht), opt_(req.nk), sex === 'f' ? opt_(req.hp) : '']]);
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
  const vals = sh.getRange(2, 1, 20, 19).getValues();
  const out = [];
  vals.forEach((v, i) => {
    if (!v[0] || !v[1]) return;
    out.push({ row: i + 2, id: String(v[0]), name: String(v[1]),
      w0: num_(v[2]), w1: num_(v[3]), f0: num_(v[4]), f1: num_(v[5]),
      c0: num_(v[6]), c1: num_(v[7]),
      at: v[8] instanceof Date ? Utilities.formatDate(v[8], 'Asia/Ulaanbaatar', 'yyyy-MM-dd HH:mm') : (v[8] ? String(v[8]) : ''),
      sex: String(v[14] || '').trim().toLowerCase().startsWith('f') ? 'f' : (String(v[14] || '').trim() ? 'm' : ''),
      age: num_(v[15]), ht: num_(v[16]), nk: num_(v[17]), hp: num_(v[18]) });
  });
  return out;
}

function checkCode_(id, code) {
  const vals = SpreadsheetApp.getActive().getSheetByName('Codes').getRange(2, 1, 49, 3).getValues();
  const hit = vals.find(v => String(v[0]) === id);
  return !!hit && String(hit[2]).trim() !== '' && String(hit[2]).trim() === String(code || '').trim();
}

function isOpen_() {
  if (new Date() >= OPEN_AT) return true;
  const v = SpreadsheetApp.getActive().getSheetByName('Codes').getRange('E4').getValue();
  return v === true || String(v).trim().toUpperCase() === 'TRUE';
}

function checkAdmin_(key) {
  const k = String(SpreadsheetApp.getActive().getSheetByName('Codes').getRange('E2').getValue() || '').trim();
  return k.length >= 6 && k === String(key || '').trim();
}

function result_(p) {
  const done = p.w1 != null && p.f1 != null && p.c1 != null;
  const wl = done ? (p.w0 - p.w1) / p.w0 * 100 : null;
  const fl = done ? p.f0 - p.f1 : null;
  const cl = done ? (p.c0 - p.c1) / p.c0 * 100 : null;
  return { id: p.id, name: p.name, w0: p.w0, f0: p.f0, c0: p.c0, w1: p.w1, f1: p.f1, c1: p.c1, at: p.at,
    sex: p.sex, age: p.age, ht: p.ht, nk: p.nk, hp: p.hp,
    done: done, wl: wl, fl: fl, cl: cl, score: done ? wl * W.w + fl * W.f + cl * W.c : null };
}

function opt_(v) { const n = num_(v); return n == null ? '' : n; }

function num_(v) {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return isFinite(n) ? n : null;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
