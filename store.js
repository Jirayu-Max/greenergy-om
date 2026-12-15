// ═══ ที่เก็บข้อมูลในเครื่อง (v1.36) ═══════════════════════════════════════
// localStorage มีเพดาน (Safari บน iPhone / iPad / Mac ≈ 2.5 ล้านตัวอักษร) — ถ้าเต็ม บันทึกไม่สำเร็จ
// lsSave: ลอง localStorage ก่อน ถ้าเต็ม → เก็บใน IndexedDB (พื้นที่หลายร้อย MB) แทน และไม่โยน error
// ทำให้การบันทึกในเครื่องไม่ขวางการซิงก์ขึ้นคลาวด์อีก
const LS_IDB_INDEX = 'greenergy_idb_keys';            // รายชื่อชุดข้อมูลที่ย้ายไปเก็บใน IndexedDB
let lsIdbKeys = [];
try { lsIdbKeys = JSON.parse(localStorage.getItem(LS_IDB_INDEX) || '[]') || []; } catch (e) { lsIdbKeys = []; }
let lsIdbDb = null;
function lsIdb() {
  if (lsIdbDb) return lsIdbDb;
  lsIdbDb = new Promise((ok, no) => {
    try {
      const rq = indexedDB.open('greenergy_store', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onsuccess = () => ok(rq.result); rq.onerror = () => no(rq.error);
    } catch (e) { no(e); }
  });
  return lsIdbDb;
}
async function idbPut(k, v) { const db = await lsIdb(); return new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(true); t.onerror = () => no(t.error); }); }
async function idbGet(k) { const db = await lsIdb(); return new Promise((ok, no) => { const rq = db.transaction('kv').objectStore('kv').get(k); rq.onsuccess = () => ok(rq.result); rq.onerror = () => no(rq.error); }); }
async function idbDel(k) { const db = await lsIdb(); return new Promise(ok => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = () => ok(true); t.onerror = () => ok(false); }); }
function lsIdxSet(k, on) {
  const has = lsIdbKeys.includes(k); if (has === on) return;
  lsIdbKeys = on ? [...lsIdbKeys, k] : lsIdbKeys.filter(x => x !== k);
  try { localStorage.setItem(LS_IDB_INDEX, JSON.stringify(lsIdbKeys)); } catch (e) {}
}
let lsWarned = false;
// v1.38: สำเนาล่าสุดของชุดข้อมูลที่ย้ายไป IndexedDB — โค้ดที่โหลดข้อมูลซ้ำ (เช่น หลังซิงก์) อ่านผ่าน lsGet
// (v1.36 อ่านจาก localStorage อย่างเดียว → ได้ "ว่าง" แล้วบันทึกทับ ทำให้ Plan PM ในคลาวด์หาย)
const lsMem = {};
function lsGet(k) {
  const v = localStorage.getItem(k);
  if (v != null) return v;
  return lsMem[k] != null ? lsMem[k] : null;
}
// บันทึกข้อความ (JSON) ของชุดข้อมูล — คืน true ถ้าเก็บใน localStorage ได้, false ถ้าย้ายไป IndexedDB
function lsSave(k, s) {
  try {
    localStorage.setItem(k, s); delete lsMem[k];
    if (lsIdbKeys.includes(k)) { lsIdxSet(k, false); idbDel(k).catch(() => {}); }
    return true;
  } catch (e) {
    try { localStorage.removeItem(k); } catch (x) {}          // ลบสำเนาเก่าที่ค้าง (กันโหลดข้อมูลเก่าขึ้นมา) และคืนพื้นที่ให้ชุดอื่น
    lsMem[k] = s; lsIdxSet(k, true);
    idbPut(k, s).catch(err => console.warn('IndexedDB', k, err));
    if (!lsWarned) { lsWarned = true; console.info('พื้นที่ localStorage เต็ม → เก็บ', k, 'ใน IndexedDB แทน'); }
    return false;
  }
}
// โหลดชุดข้อมูลที่ย้ายไป IndexedDB กลับเข้าหน้าเว็บ (เรียกตอนเปิดเว็บ ก่อนซิงก์คลาวด์)
// setters: { [storageKey]: text => void }
async function lsHydrate(setters) {
  let n = 0;
  for (const k of lsIdbKeys.slice()) {
    if (!setters[k] || localStorage.getItem(k) != null) continue;
    try { const s = await idbGet(k); if (typeof s === 'string' && s) { lsMem[k] = s; setters[k](s); n++; } } catch (e) { console.warn('hydrate', k, e); }
  }
  return n;
}
