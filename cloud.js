'use strict';
// ═══ Cloud sync (Supabase) — ข้อมูลกลางของทีม + สิทธิ์ แก้ไข/ดูอย่างเดียว ═══════════════
// หลักการ: local-first (ยังเก็บใน localStorage ตามเดิม) แล้วซิงก์ขึ้นตาราง app_data
//  • แต่ละชุดข้อมูล (records/ppm/projects/options/opdir/flow/staff) = 1 แถว มี version
//  • บันทึกแบบ compare-and-swap; ถ้าชนกับคนอื่น → รวมข้อมูลแบบ 3-way (ตาม id ของแต่ละงาน) แล้วบันทึกซ้ำ
//  • ตารางไม่อนุญาตให้ลบ และมี app_data_history เก็บเวอร์ชันก่อนหน้าทุกครั้ง
const CFG = window.GREENERGY_CLOUD || {};
const CLOUD = { on: !!(CFG.url && CFG.anonKey && window.supabase), sb: null, user: null, role: null, base: {}, ver: {}, timers: {}, busy: {}, last: null, state: 'idle', needRefresh: false };
const cloudEdit = () => CLOUD.role === 'admin' || CLOUD.role === 'editor';
const ROLE_TH = { admin: 'ผู้ดูแลระบบ', editor: 'แก้ไขได้', viewer: 'ดูอย่างเดียว' };
const J = v => JSON.stringify(v === undefined ? null : v);
const eqv = (a, b) => J(a) === J(b);

// ── ชุดข้อมูลที่ซิงก์ ─────────────────────────────────────────────
const COL = {
  records:  { idKey: 'id',  get: () => records,   set: v => { records = v.map(migrate); nextId = Math.max(0, ...records.map(r => r.id)) + 1; _orig.save(); }, empty: v => !v.length },
  ppm:      { idKey: 'pid', get: () => ppmRecords, set: v => { ppmRecords = v; ppmNextId = Math.max(0, ...ppmRecords.map(p => p.pid || 0)) + 1; _orig.ppmSaveStore(); }, empty: v => !v.length },
  projects: { idKey: 'pid', get: () => pjRecords, set: v => { pjRecords = v.map(pjMigrate); nextPid = Math.max(0, ...pjRecords.map(p => p.pid || 0)) + 1; _orig.pjSave(); }, empty: v => !v.length },
  options:  { get: () => options, set: v => { options = v; ['typeOfWork','project','owner','operator','jobDescriptions','priority','status','report'].forEach(k => { if (!Array.isArray(options[k])) options[k] = []; }); _orig.saveOpts(); } },
  opdir:    { get: () => ({ emails: opDir.emails || {}, organizer: opDir.organizer || '', sent: opDir.sent || {} }), set: v => { opDir.emails = v.emails || {}; opDir.organizer = v.organizer || ''; opDir.sent = v.sent || {}; _orig.opSaveDir(); } },
  staff:    { idKey: 'sid', get: () => staff, set: v => { staff = v.map(staffNorm); staffNextId = Math.max(0, ...staff.map(s => s.sid || 0)) + 1; _orig.staffSave(); }, empty: v => !v.length },
  leaves:   { idKey: 'lid', get: () => leaves, set: v => { leaves = Array.isArray(v) ? v : []; lvNextId = Math.max(0, ...leaves.map(l => l.lid || 0)) + 1; _orig.lvSave(); }, empty: v => !v.length },
  welfare:  { idKey: 'wid', get: () => welfare, set: v => { welfare = Array.isArray(v) ? v : []; welNextId = Math.max(0, ...welfare.map(w => w.wid || 0)) + 1; _orig.welSave(); }, empty: v => !v.length },
  welfareCfg: { get: () => welCfg, set: v => { welCfg = welCfgFix(v); _orig.welCfgSave(); } },
  holidays: { get: () => hdRecords, set: v => { hdRecords = Array.isArray(v) ? v : []; _orig.hdSave(); }, empty: v => !v.length },
  flow:     { get: () => ({ flowUrl: opDir.flowUrl || '', autoSend: !!opDir.autoSend }), set: v => { opDir.flowUrl = v.flowUrl || ''; opDir.autoSend = !!v.autoSend; _orig.opSaveDir(); }, secret: true },   // อ่านได้เฉพาะผู้แก้ไข (RLS)
};
const KEYMAP = { save: ['records'], ppmSaveStore: ['ppm'], pjSave: ['projects'], saveOpts: ['options'], opSaveDir: ['opdir', 'flow'], staffSave: ['staff'], hdSave: ['holidays'], welSave: ['welfare'], welCfgSave: ['welfareCfg'], lvSave: ['leaves'] };
const _orig = {};

// ── รวมข้อมูล 3 ทาง (base = ตอนซิงก์ล่าสุด, local = ที่แก้ในเครื่อง, remote = ล่าสุดในคลาวด์) ──
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const isPrimArr = a => Array.isArray(a) && a.every(x => x === null || typeof x !== 'object');
function mergeById(base, local, remote, idKey) {
  const m = a => new Map((a || []).map(x => [x[idKey], x])), bm = m(base), lm = m(local), out = m(remote);
  let mx = Math.max(0, ...[...bm.keys(), ...lm.keys(), ...out.keys()].filter(Number.isFinite));
  for (const [id, l] of lm) {
    const b = bm.get(id);
    if (b && eqv(b, l)) continue;                                  // ไม่ได้แก้ในเครื่อง → ใช้ของคลาวด์
    if (!b && out.has(id) && !eqv(out.get(id), l)) { mx++; out.set(mx, { ...l, [idKey]: mx }); }   // งานใหม่ที่ id ซ้ำกับของคนอื่น → ให้ id ใหม่
    else out.set(id, l);                                           // งานใหม่/แก้ไขในเครื่อง → ชนะ
  }
  for (const id of bm.keys()) if (!lm.has(id)) out.delete(id);     // ลบในเครื่อง
  return [...out.values()];
}
function mergeVal(b, l, r) {
  if (eqv(l, b)) return r === undefined ? l : r;
  if (eqv(r, b)) return l;
  if (isObj(l) && isObj(r)) {
    const out = {}, keys = new Set([...Object.keys(l), ...Object.keys(r)]);
    keys.forEach(k => {
      const bk = isObj(b) ? b[k] : undefined;
      if (!(k in l)) { if (!eqv(r[k], bk)) out[k] = r[k]; }
      else if (!(k in r)) { if (!eqv(l[k], bk)) out[k] = l[k]; }
      else out[k] = mergeVal(bk, l[k], r[k]);
    });
    return out;
  }
  if (isPrimArr(l) && isPrimArr(r)) {                              // รายการตัวเลือก: รวมที่เพิ่ม ตัดที่ลบ
    const bb = isPrimArr(b) ? b : [], added = l.filter(x => !bb.includes(x)), removed = bb.filter(x => !l.includes(x));
    return [...new Set([...r, ...added])].filter(x => !removed.includes(x));
  }
  return l;
}
const mergeCol = (key, base, local, remote) => COL[key].idKey ? mergeById(base, local, remote, COL[key].idKey) : mergeVal(base, local, remote);

// ── สถานะ/UI ────────────────────────────────────────────────────
function cloudChip() {
  const el = $('cloud-chip'); if (!el) return;
  if (!CLOUD.on) { el.style.display = 'none'; return; }
  const st = { ok: '☁️ ซิงก์แล้ว', saving: '☁️ กำลังบันทึก…', error: '⚠️ ยังไม่ได้บันทึก (ออฟไลน์?)', auth: '⚠️ หลุดการล็อกอิน — กดเพื่อเข้าใหม่', idle: '☁️ คลาวด์' }[CLOUD.state] || '☁️';
  el.style.display = ''; el.className = 'cloud-chip ' + (CLOUD.state === 'auth' ? 'error' : CLOUD.state);
  if (CLOUD.maintOn) el.className += ' error';
  el.title = 'สถานะคลาวด์ / บัญชี' + (CLOUD.checked ? ' • ตรวจข้อมูลจากคลาวด์ล่าสุด ' + CLOUD.checked.toLocaleTimeString('th-TH') : '');
  el.innerHTML = `${CLOUD.maintOn ? "🔧 ปิดปรับปรุงอยู่ • " : ""}${st}${CLOUD.user ? ` • <b>${esc(ROLE_TH[CLOUD.role] || '')}</b>` : ''}`;
  document.body.dataset.role = CLOUD.user ? (cloudEdit() ? 'editor' : 'viewer') : '';
}
function cloudState(s) { CLOUD.state = s; if (s === 'ok') CLOUD.last = new Date(); cloudChip(); }
const modalOpen = () => !!document.querySelector('.modal-overlay.open');
function cloudRefreshUI() {
  if (modalOpen()) { CLOUD.needRefresh = true; return; }
  CLOUD.needRefresh = false;
  try { planpmInit(); if (typeof projInit === 'function') projInit(); msInitAll(); if (typeof calFillTeams === 'function') calFillTeams(); renderCur(); } catch (e) { console.warn('refresh', e); }
}

// ── ดึง/บันทึก ───────────────────────────────────────────────────
async function cloudFetchAll() {
  const { data, error } = await CLOUD.sb.from('app_data').select('key,value,version').neq('key', 'budget');   // งบประมาณโหลดเมื่อเปิดแท็บเท่านั้น
  if (error) throw error; return Object.fromEntries((data || []).map(r => [r.key, r]));
}
// เช็กเฉพาะเลขเวอร์ชัน (ไม่กี่ไบต์) แล้วโหลดเนื้อหาเฉพาะชุดที่เปลี่ยน — ประหยัดโควตา egress ของ Supabase
async function cloudFetchChanged() {
  const { data, error } = await CLOUD.sb.from('app_data').select('key,version');
  if (error) throw error;
  // v1.37: การล็อกอินหลุด (โทเคนหมดอายุ) → คลาวด์คืน 0 แถวโดยไม่แจ้ง error — เดิมเว็บเข้าใจว่า "ไม่มีอะไรเปลี่ยน" แต่ยังขึ้น ซิงก์แล้ว
  if (!(data || []).length && Object.keys(CLOUD.ver).length) throw Object.assign(new Error('หลุดการล็อกอิน'), { auth: true });
  CLOUD.checked = new Date();
  const keys =(data || []).filter(r => COL[r.key] && r.version !== CLOUD.ver[r.key]).map(r => r.key);
  if (!keys.length) return {};
  const res = await CLOUD.sb.from('app_data').select('key,value,version').in('key', keys);
  if (res.error) throw res.error; return Object.fromEntries((res.data || []).map(r => [r.key, r]));
}
function applyRemote(key, row) { COL[key].set(row.value); CLOUD.base[key] = J(COL[key].get()); CLOUD.ver[key] = row.version; }
async function cloudPull(rows) {
  rows = rows || await cloudFetchChanged(); let changed = false;
  for (const key of Object.keys(COL)) {
    const row = rows[key]; if (!row || row.version === CLOUD.ver[key]) continue;
    const local = COL[key].get(), dirty = CLOUD.base[key] !== undefined && J(local) !== CLOUD.base[key];
    if (dirty && cloudEdit()) {
      const merged = mergeCol(key, JSON.parse(CLOUD.base[key]), local, row.value);
      COL[key].set(merged); CLOUD.base[key] = J(row.value); CLOUD.ver[key] = row.version; cloudQueue(key);   // base = ของคลาวด์ → merged ต่างจาก base จึงถูกส่งต่อ
    } else applyRemote(key, row);
    changed = true;
  }
  if (changed) cloudRefreshUI();
}
// ── v1.38: ปิดปรับปรุงเว็บ (แถว 'maint' ในคลาวด์: { on, allow:[อีเมล] }) — ผู้ดูแลเปิด/ปิดได้จากเมนูคลาวด์ ไม่ต้องแก้โค้ด
async function cloudMaintGet() {
  const { data } = await CLOUD.sb.from('app_data').select('value,version').eq('key', 'maint').maybeSingle();
  return data || null;
}
function cloudMaintAllowed(m) {
  const me = ((CLOUD.user && CLOUD.user.email) || '').toLowerCase();
  return !(m && m.value && m.value.on) || (m.value.allow || []).map(e => String(e).toLowerCase()).includes(me);
}
function cloudMaintShow(on) {
  let ov = $('maint-ov');
  if (!on) { if (ov) ov.remove(); return; }
  if (ov) return;
  ov = document.createElement('div'); ov.id = 'maint-ov';
  ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#2a5444;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px';
  ov.innerHTML = '<div style="max-width:460px"><div style="font-size:56px">🔧</div><h2 style="margin:8px 0">ปิดปรับปรุงระบบชั่วคราว</h2><p style="opacity:.9;line-height:1.6">ทีมงานกำลังตรวจสอบและกู้คืนข้อมูล กรุณารอสักครู่<br>หน้านี้จะเปิดให้ใช้งานเองเมื่อปรับปรุงเสร็จ (ไม่ต้องกดอะไร)</p><button onclick="cloudLogout()" style="margin-top:12px;padding:8px 18px;border:0;border-radius:8px;cursor:pointer">ออกจากระบบ</button></div>';
  document.body.appendChild(ov);
}
// คืน true ถ้าเครื่องนี้ต้องถูกกันไว้ (ปิดปรับปรุงและอีเมลไม่อยู่ในรายชื่อที่อนุญาต)
async function cloudMaintCheck() {
  let m = null; try { m = await cloudMaintGet(); } catch (e) { return !!CLOUD.maint; }
  CLOUD.maintOn = !!(m && m.value && m.value.on);
  const block = !cloudMaintAllowed(m);
  if (block && !CLOUD.maint) {
    CLOUD.maint = true; Object.values(CLOUD.timers).forEach(clearTimeout); cloudMaintShow(true);
    clearInterval(CLOUD._mt); CLOUD._mt = setInterval(cloudMaintCheck, 20000);
  } else if (!block && CLOUD.maint) { location.reload(); }
  return block;
}
async function cloudMaintToggle() {
  try {
    const m = await cloudMaintGet(), on = !!(m && m.value && m.value.on);
    let value;
    if (on) { if (!confirm('เปิดเว็บให้ทุกคนใช้งานตามปกติ?')) return; value = { on: false, allow: (m.value.allow || []) }; }
    else {
      const s = prompt('ปิดปรับปรุงเว็บ — อีเมลที่ยังเข้าได้ (คั่นด้วย , )', CLOUD.user.email); if (s == null) return;
      const allow = [...new Set([CLOUD.user.email, ...s.split(/[,\s]+/)].map(e => e.trim().toLowerCase()).filter(Boolean))];
      value = { on: true, allow, at: new Date().toISOString() };
    }
    const email = CLOUD.user.email;
    const r = m ? await CLOUD.sb.from('app_data').update({ value, version: m.version + 1, updated_by: email, updated_at: new Date().toISOString() }).eq('key', 'maint').eq('version', m.version).select('version')
                : await CLOUD.sb.from('app_data').insert({ key: 'maint', value, version: 1, updated_by: email }).select('version');
    if (r.error) throw r.error;
    CLOUD.maintOn = value.on; cloudChip(); closeCloud();
    toast(value.on ? '🔧 ปิดปรับปรุงเว็บแล้ว — เข้าได้เฉพาะ ' + value.allow.join(', ') : '✅ เปิดเว็บให้ทุกคนแล้ว');
  } catch (e) { alert('เปลี่ยนสถานะปิดปรับปรุงไม่สำเร็จ: ' + (e.message || e)); }
}
function cloudQueue(key) {
  if (!CLOUD.on || !CLOUD.user || !cloudEdit() || CLOUD.maint) return;
  if (CLOUD.base[key] !== undefined && J(COL[key].get()) === CLOUD.base[key]) return;
  cloudState('saving'); clearTimeout(CLOUD.timers[key]); CLOUD.timers[key] = setTimeout(() => cloudPush(key), 700);
}
async function cloudPush(key, tries = 0) {
  if (CLOUD.busy[key]) { CLOUD.timers[key] = setTimeout(() => cloudPush(key, tries), 400); return; }
  const val = COL[key].get(), s = J(val); if (CLOUD.base[key] === s) { cloudDone(); return; }
  if (cloudWipeGuard(key, val)) return;
  CLOUD.busy[key] = true;
  try {
    const email = CLOUD.user.email, v = CLOUD.ver[key];
    let ok = false;
    if (v === undefined) { const { error } = await CLOUD.sb.from('app_data').insert({ key, value: val, version: 1, updated_by: email }); if (!error) { CLOUD.ver[key] = 1; ok = true; } else if (error.code !== '23505') throw error; }
    else { const { data, error } = await CLOUD.sb.from('app_data').update({ value: val, version: v + 1, updated_by: email, updated_at: new Date().toISOString() }).eq('key', key).eq('version', v).select('version'); if (error) throw error; if (data && data.length) { CLOUD.ver[key] = v + 1; ok = true; } }
    if (ok) { CLOUD.base[key] = s; cloudDone(); }
    else {                                                        // ชนกับคนอื่น → ดึงล่าสุดมารวม (cloudPull จะคิวบันทึกซ้ำให้เอง)
      CLOUD.busy[key] = false; await cloudPull(await cloudFetchChanged()); return;
    }
  } catch (e) { console.warn('push', key, e); if (e && e.auth) { cloudSessionLost(); return; } cloudState('error'); CLOUD.timers[key] = setTimeout(() => cloudPush(key, 0), 8000); }
  finally { CLOUD.busy[key] = false; }
}
// v1.38: กันข้อมูลหาย — ไม่ส่งรายการว่าง (หรือหายเกิน 80% ในครั้งเดียว) ขึ้นไปทับข้อมูลในคลาวด์ ให้โหลดของคลาวด์กลับมาแทน
function cloudWipeGuard(key, val) {
  if (!Array.isArray(val) || CLOUD.base[key] === undefined) return false;
  let base; try { base = JSON.parse(CLOUD.base[key]); } catch (e) { return false; }
  if (!Array.isArray(base)) return false;
  const n = base.length, m = val.length;
  if (!((m === 0 && n >= 5) || (n >= 50 && m < n * 0.2))) return false;
  console.warn('wipe guard', key, n, '→', m);
  COL[key].set(base); cloudRefreshUI(); cloudDone();
  toast('🛡️ ป้องกันข้อมูลหาย: ไม่ได้ส่งการลบ ' + (n - m) + ' รายการขึ้นคลาวด์ — โหลดข้อมูลล่าสุดกลับมาแล้ว');
  return true;
}
function cloudDone() { const pending = Object.keys(COL).some(k => CLOUD.base[k] !== undefined && J(COL[k].get()) !== CLOUD.base[k]); cloudState(pending ? 'saving' : 'ok'); }

// ── เข้าสู่ระบบ ─────────────────────────────────────────────────
function loginMsg(t, bad) { const m = $('login-msg'); m.textContent = t || ''; m.className = 'login-msg' + (bad ? ' bad' : ''); }
function showLogin(show) { $('login-ov').style.display = show ? 'flex' : 'none'; }
async function cloudLogin(signup) {
  const email = $('login-email').value.trim(), pw = $('login-pw').value;
  if (!email || !pw) { loginMsg('กรุณากรอกอีเมลและรหัสผ่าน', true); return; }
  if (signup && CFG.allowedDomain && !email.toLowerCase().endsWith('@' + CFG.allowedDomain.toLowerCase())) { loginMsg('สมัครได้เฉพาะอีเมล @' + CFG.allowedDomain, true); return; }
  loginMsg('กำลังดำเนินการ…');
  const r = signup ? await CLOUD.sb.auth.signUp({ email, password: pw }) : await CLOUD.sb.auth.signInWithPassword({ email, password: pw });
  if (r.error) { loginMsg(/invalid login/i.test(r.error.message) ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' : /not confirmed/i.test(r.error.message) ? 'ยังไม่ได้ยืนยันอีเมล — เช็คกล่องจดหมายก่อน' : r.error.message, true); return; }
  if (signup && !r.data.session) { loginMsg('สมัครแล้ว — กรุณายืนยันอีเมล แล้วกลับมาเข้าสู่ระบบ (สิทธิ์เริ่มต้น: ดูอย่างเดียว จนกว่าผู้ดูแลจะอนุมัติ)'); return; }
  if (signup) loginMsg('สมัครสำเร็จ (สิทธิ์เริ่มต้น: ดูอย่างเดียว)');
  if (r.data.session) cloudAfterLogin(r.data.session.user);
}
async function cloudLogout() { CLOUD.loggingOut = true; await CLOUD.sb.auth.signOut(); location.reload(); }
// v1.37: การล็อกอินหมดอายุระหว่างใช้งาน → ลองต่ออายุเอง ถ้าไม่ได้ ขึ้นหน้าล็อกอิน (งานที่แก้ค้างไว้ยังอยู่ จะซิงก์ให้หลังเข้าใหม่)
async function cloudSessionLost() {
  if (!CLOUD.user || CLOUD.loggingOut || CLOUD.lost) return;
  CLOUD.lost = true;
  try {
    const { data } = await CLOUD.sb.auth.refreshSession();
    if (data && data.session) { CLOUD.lost = false; await cloudPull(); Object.keys(COL).forEach(cloudQueue); cloudDone(); return; }
  } catch (e) { console.warn('refresh', e); }
  cloudState('auth');
  loginMsg('การเข้าสู่ระบบหมดอายุ — กรุณาเข้าสู่ระบบอีกครั้ง (งานที่แก้ไว้ยังอยู่ จะซิงก์ให้หลังเข้าสู่ระบบ)', true);
  if (CLOUD.user.email && $('login-email') && !$('login-email').value) $('login-email').value = CLOUD.user.email;
  showLogin(true);
}
async function cloudAfterLogin(user) {
  CLOUD.user = user; CLOUD.lost = false;
  let { data, error } = await CLOUD.sb.from('profiles').select('role,email,tabs,must_change_pw,display_name').eq('id', user.id).maybeSingle();
  if (error) ({ data } = await CLOUD.sb.from('profiles').select('role,email').eq('id', user.id).maybeSingle());   // ยังไม่ได้รัน cloud-users.sql
  CLOUD.role = (data && data.role) || 'viewer'; CLOUD.name = (data && data.display_name) || ''; showLogin(false);
  if (data && data.must_change_pw) { openPwChange(true); return; }   // เข้าระบบครั้งแรกด้วยรหัสชั่วคราว → ต้องตั้งรหัสใหม่ก่อน
  if (await cloudMaintCheck()) return;                             // v1.38: ปิดปรับปรุง → ไม่ซิงก์อะไรเลย
  cloudApplyTabs(data && data.tabs); cloudState('saving');
  try { await cloudInitialSync(); } catch (e) { console.warn(e); cloudState('error'); alert('เชื่อมต่อคลาวด์ไม่สำเร็จ: ' + (e.message || e)); return; }
  cloudStartWatch(); cloudState('ok'); cloudChip();
}
async function cloudInitialSync() {
  const rows = await cloudFetchAll();
  if (!rows.records) {                                            // คลาวด์ยังว่าง
    if (cloudEdit() && confirm('คลาวด์ยังไม่มีข้อมูล\nอัปโหลดข้อมูลในเครื่องนี้ขึ้นเป็นข้อมูลกลางของทีมหรือไม่?\n\n⚠️ ถ้าเครื่องนี้ยังไม่มีข้อมูลจริง (เห็นแต่ข้อมูลตัวอย่าง) ให้กด “ยกเลิก” แล้วใช้ Backup/Restore → Restore ไฟล์สำรองของคุณ')) { for (const k of Object.keys(COL)) { if (CLOUD.role !== 'admin' && k === 'flow') continue; await cloudPush(k); } toast('อัปโหลดข้อมูลขึ้นคลาวด์แล้ว'); }
    else if (!cloudEdit()) alert('คลาวด์ยังไม่มีข้อมูล — ให้ผู้ดูแลอัปโหลดข้อมูลก่อน');
    return;
  }
  try { const snap = {}; Object.keys(COL).forEach(k => { snap[k] = COL[k].get(); }); localStorage.removeItem('greenergy_local_before_cloud'); idbPut('greenergy_local_before_cloud', J({ at: new Date().toISOString(), data: snap })).catch(() => {}); } catch (e) {}   // v1.36: สำเนาก่อนซิงก์เก็บใน IndexedDB (ไม่กินพื้นที่ localStorage)
  Object.keys(COL).forEach(k => {
    if (!rows[k]) return;
    const local = COL[k].get();
    if (CLOUD.base[k] !== undefined && J(local) !== CLOUD.base[k] && cloudEdit()) {   // v1.37: เข้าใหม่หลังหลุดล็อกอิน → รวมงานที่แก้ค้างไว้กับข้อมูลล่าสุด (ไม่ทับทิ้ง)
      const merged = mergeCol(k, JSON.parse(CLOUD.base[k]), local, rows[k].value);
      COL[k].set(merged); CLOUD.base[k] = J(rows[k].value); CLOUD.ver[k] = rows[k].version; cloudQueue(k);
    } else applyRemote(k, rows[k]);
  });
  for (const k of Object.keys(COL)) { if (!rows[k] && cloudEdit() && !(k === 'flow' && CLOUD.role === 'viewer')) await cloudPush(k); }   // ชุดข้อมูลที่ยังไม่มีในคลาวด์
  cloudRefreshUI();
}
function cloudStartWatch() {
  if (CLOUD.watching) return; CLOUD.watching = true;              // v1.37: เข้าใหม่หลังหลุดล็อกอิน ไม่ต้องตั้งซ้ำ
  const fail = e => { if (e && e.auth) cloudSessionLost(); else cloudState('error'); };
  const tick = async () => { if (CLOUD.lost || CLOUD.maint) return; if (await cloudMaintCheck()) return; return cloudPull().then(() => { if (CLOUD.needRefresh && !modalOpen()) cloudRefreshUI(); if (CLOUD.state === 'idle' || CLOUD.state === 'error') cloudDone(); else cloudChip(); }).catch(fail); };
  try { CLOUD.sb.channel('app_data_watch').on('postgres_changes', { event: '*', schema: 'public', table: 'app_data' }, () => { clearTimeout(CLOUD._rt); CLOUD._rt = setTimeout(tick, 400); }).subscribe(); } catch (e) {}
  setInterval(() => { if (!document.hidden) tick(); }, 20000);
  // กลับมาที่หน้าเว็บ (สลับแอป / เปิดฝาคอม) → เช็กการล็อกอินและดึงข้อมูลล่าสุดทันที ไม่ต้องรอรอบ 20 วินาที
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !CLOUD.user || CLOUD.lost) return;
    try { const { data } = await CLOUD.sb.auth.getSession(); if (!data || !data.session) { cloudSessionLost(); return; } } catch (e) {}
    tick();
  });
  try { CLOUD.sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && CLOUD.user && !CLOUD.loggingOut) cloudSessionLost(); }); } catch (e) {}
}

// ── เมนูคลาวด์ / จัดการผู้ใช้ ──────────────────────────────────────
function openCloud() {
  if (!CLOUD.user || CLOUD.lost) { showLogin(true); return; }
  $('cloud-info').innerHTML = `<div class="ci-row"><span>บัญชี</span><b>${esc(CLOUD.user.email)}</b></div><div class="ci-row"><span>สิทธิ์</span><b>${esc(ROLE_TH[CLOUD.role])}</b></div><div class="ci-row"><span>ซิงก์ล่าสุด</span><b>${CLOUD.last ? CLOUD.last.toLocaleTimeString('th-TH') : '-'}</b></div><div class="ci-row"><span>ตรวจข้อมูลจากคลาวด์ล่าสุด</span><b>${CLOUD.checked ? CLOUD.checked.toLocaleTimeString('th-TH') : '-'}</b></div>
    ${cloudEdit() ? '' : '<div class="op-warn">คุณมีสิทธิ์ดูอย่างเดียว — ปุ่มเพิ่ม/แก้ไข/ลบถูกปิดไว้ ขอสิทธิ์แก้ไขได้จากผู้ดูแลระบบ</div>'}`;
  $('cloud-admin').style.display = CLOUD.role === 'admin' ? '' : 'none'; $('cloud-modal').classList.add('open');
}
function closeCloud() { $('cloud-modal').classList.remove('open'); }
async function cloudSyncNow() { try { cloudState('saving'); await cloudPull(); for (const k of Object.keys(COL)) await cloudPush(k); cloudDone(); toast('ซิงก์แล้ว'); closeCloud(); } catch (e) { if (e && e.auth) { closeCloud(); cloudSessionLost(); return; } cloudState('error'); alert('ซิงก์ไม่สำเร็จ: ' + e.message); } }
async function cloudForceUpload() {
  if (CLOUD.role !== 'admin') return;
  if (!confirm('อัปโหลดข้อมูลของเครื่องนี้ทับข้อมูลกลางในคลาวด์?\n(เวอร์ชันเดิมยังเก็บอยู่ในประวัติ app_data_history)')) return;
  const rows = await cloudFetchAll(); Object.keys(COL).forEach(k => { if (rows[k]) CLOUD.ver[k] = rows[k].version; else delete CLOUD.ver[k]; });
  Object.keys(COL).forEach(k => { CLOUD.base[k] = '__force__'; }); for (const k of Object.keys(COL)) await cloudPush(k); toast('อัปโหลดทับแล้ว'); closeCloud();
}
// แท็บที่กำหนดสิทธิ์เข้าถึงได้ (null/ว่าง = ทุกแท็บ; admin เห็นทุกแท็บเสมอ)
const ACCESS_TABS = [['dashboard', '📊 Dashboard'], ['worklog', '🔧 Corrective maintenance'], ['planpm', '📋 Plan PM & AN'], ['calendar', '🗓️ Calendar'], ['projects', '📑 Project list'], ['budget', '💰 Budget control + 📈 ภาพรวมโครงการ'], ['staff', '👥 รายชื่อพนักงาน'], ['welfare', '🎁 สวัสดิการ'], ['leave', '📅 ตารางลา']];
const needSql = e => /admin_create_user|admin_set_password|admin_delete_user|password_changed|must_change_pw|display_name|tabs|schema cache|does not exist/i.test(e && e.message || '');
const sqlHint = 'ยังไม่ได้ติดตั้งส่วนจัดการผู้ใช้ในฐานข้อมูล — ให้ผู้ดูแลรันไฟล์ cloud-users.sql ใน Supabase → SQL Editor ก่อน';
function cloudApplyTabs(tabs) {
  const allow = CLOUD.role === 'admin' || !Array.isArray(tabs) || !tabs.length ? null : tabs;
  CLOUD.budget = CLOUD.role === 'admin' || (Array.isArray(tabs) && tabs.includes('budget'));   // v1.41: Budget control ต้องได้รับสิทธิ์โดยตรง (ไม่รวมใน "เห็นทุกแท็บ")
  const show = k => k === 'budget' || k === 'overview' ? CLOUD.budget : !allow || allow.includes(k);
  document.querySelectorAll('.tab').forEach(t => { t.style.display = show(t.dataset.tab) ? '' : 'none'; });
  if (!show(curTab)) switchTab(allow ? allow[0] : 'dashboard');
  CLOUD.tabs = allow;
}
const genPw = () => { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', a = new Uint32Array(10); crypto.getRandomValues(a); return [...a].map(x => c[x % c.length]).join(''); };
const tabChips = (sel, dis) => `<div class="u-tabs">${ACCESS_TABS.map(([k, n]) => `<label class="u-tab"><input type="checkbox" value="${k}"${(k === 'budget' ? dis || (sel || []).includes(k) : !sel || !sel.length || sel.includes(k)) ? ' checked' : ''}${dis ? ' disabled' : ''}><span>${n}</span></label>`).join('')}</div>`;
const readTabs = box => { const all = [...box.querySelectorAll('.u-tab input')], on = all.filter(i => i.checked).map(i => i.value); return on.length === all.length - 1 && !on.includes('budget') ? null : on; };   // null = ทุกแท็บ ยกเว้น Budget control

async function openUsers() {
  closeCloud();
  let r = await CLOUD.sb.from('profiles').select('id,email,role,created_at,display_name,tabs,must_change_pw').order('created_at'), legacy = false;
  if (r.error && needSql(r.error)) { legacy = true; r = await CLOUD.sb.from('profiles').select('id,email,role,created_at').order('created_at'); }
  if (r.error) { alert(r.error.message); return; }
  $('u-new').style.display = legacy ? 'none' : ''; $('u-sqlwarn').style.display = legacy ? '' : 'none';
  $('u-pw').value = genPw(); $('u-newtabs').innerHTML = tabChips(null, false);
  $('users-list').innerHTML = `<table class="mini op-tbl u-tbl"><thead><tr><th>ผู้ใช้</th><th>สิทธิ์</th>${legacy ? '' : '<th>แท็บที่เข้าถึงได้</th><th></th>'}</tr></thead><tbody>${(r.data || []).map(u => {
    const me = u.id === CLOUD.user.id;
    return `<tr data-id="${esc(u.id)}" data-email="${esc(u.email)}"><td><b>${esc(u.display_name || u.email)}</b>${u.display_name ? `<br><small>${esc(u.email)}</small>` : ''}${me ? ' <small>(คุณ)</small>' : ''}${u.must_change_pw ? '<br><small class="u-pending">⏳ ยังไม่ได้เปลี่ยนรหัสผ่านครั้งแรก</small>' : ''}</td>
      <td><select class="filter-sel u-role" onchange="usersRoleChange(this)"${me ? ' disabled title="เปลี่ยนสิทธิ์ของตัวเองไม่ได้"' : ''}>${['viewer', 'editor', 'admin'].map(x => `<option value="${x}"${u.role === x ? ' selected' : ''}>${ROLE_TH[x]}</option>`).join('')}</select></td>
      ${legacy ? '' : `<td>${tabChips(u.tabs, u.role === 'admin')}</td><td class="u-act"><button class="btn-secondary" onclick="usersResetPw(this)" title="ตั้งรหัสผ่านชั่วคราวใหม่">🔑 รีเซ็ตรหัส</button>${me ? '' : `<button class="btn-del" onclick="usersDelete(this)" title="ลบผู้ใช้">🗑</button>`}</td>`}</tr>`;
  }).join('')}</tbody></table>`;
  $('users-modal').classList.add('open');
}
function usersRoleChange(sel) { const box = sel.closest('tr, .u-newbox').querySelector('.u-tabs'); if (box) box.querySelectorAll('input').forEach(i => { const wasAdmin = i.disabled; i.disabled = sel.value === 'admin'; if (i.disabled) i.checked = true; else if (wasAdmin && i.value === 'budget') i.checked = false; }); }   // ลดจากผู้ดูแล → ไม่ได้สิทธิ์ดูงบติดไป
async function saveUsers() {
  for (const tr of document.querySelectorAll('#users-list tr[data-id]')) {
    const role = tr.querySelector('.u-role').value, box = tr.querySelector('.u-tabs'), upd = { role };
    if (box) { const t = readTabs(box); if (t && !t.length) { alert(`${tr.dataset.email}: ต้องเลือกอย่างน้อย 1 แท็บ`); return; } upd.tabs = role === 'admin' ? null : t; }
    if (tr.dataset.id === CLOUD.user.id) delete upd.role;
    const { error } = await CLOUD.sb.from('profiles').update(upd).eq('id', tr.dataset.id); if (error) { alert(error.message); return; }
  }
  toast('บันทึกสิทธิ์แล้ว'); $('users-modal').classList.remove('open');
}
async function usersCreate() {
  const email = $('u-email').value.trim(), pw = $('u-pw').value, role = $('u-role').value, name = $('u-name').value.trim(), tabs = readTabs($('u-newtabs'));
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { alert('รูปแบบอีเมลไม่ถูกต้อง'); $('u-email').focus(); return; }
  if (pw.length < 8) { alert('รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร'); return; }
  if (tabs && !tabs.length) { alert('ต้องเลือกอย่างน้อย 1 แท็บ'); return; }
  const { error } = await CLOUD.sb.rpc('admin_create_user', { p_email: email, p_password: pw, p_role: role, p_tabs: role === 'admin' ? null : tabs, p_name: name || null });
  if (error) { alert(needSql(error) ? sqlHint : 'สร้างผู้ใช้ไม่สำเร็จ: ' + error.message); return; }
  $('u-email').value = ''; $('u-name').value = ''; await openUsers();
  usersShowCred(email, pw, 'สร้างผู้ใช้แล้ว');
}
async function usersResetPw(btn) {
  const tr = btn.closest('tr'), pw = genPw();
  if (!confirm(`ตั้งรหัสผ่านชั่วคราวใหม่ให้ ${tr.dataset.email}?\n(รหัสเดิมจะใช้ไม่ได้ทันที และผู้ใช้ต้องเปลี่ยนรหัสเองตอนเข้าระบบ)`)) return;
  const { error } = await CLOUD.sb.rpc('admin_set_password', { p_id: tr.dataset.id, p_password: pw });
  if (error) { alert(needSql(error) ? sqlHint : error.message); return; }
  await openUsers(); usersShowCred(tr.dataset.email, pw, 'ตั้งรหัสผ่านใหม่แล้ว');
}
async function usersDelete(btn) {
  const tr = btn.closest('tr');
  if (!confirm(`ลบผู้ใช้ ${tr.dataset.email}?\nผู้ใช้นี้จะเข้าระบบไม่ได้อีก (ข้อมูลงานของทีมไม่ถูกลบ)`)) return;
  const { error } = await CLOUD.sb.rpc('admin_delete_user', { p_id: tr.dataset.id });
  if (error) { alert(needSql(error) ? sqlHint : error.message); return; }
  toast('ลบผู้ใช้แล้ว'); openUsers();
}
function usersShowCred(email, pw, title) {
  $('cred-t').textContent = '✅ ' + title;
  $('cred-text').value = `เว็บ: ${location.origin + location.pathname}\nอีเมล: ${email}\nรหัสผ่านชั่วคราว: ${pw}\n(เข้าระบบครั้งแรกแล้วระบบจะให้ตั้งรหัสผ่านใหม่เอง)`;
  $('cred-modal').classList.add('open');
}
function credCopy() { const t = $('cred-text'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('คัดลอกแล้ว'), () => { document.execCommand('copy'); toast('คัดลอกแล้ว'); }); }

// ── เปลี่ยนรหัสผ่านเอง (บังคับครั้งแรก หรือกดจากเมนูบัญชี) ──
function openPwChange(force) {
  closeCloud(); CLOUD.pwForce = !!force;
  $('pw-new').value = ''; $('pw-new2').value = ''; $('pw-msg').textContent = '';
  $('pw-title').textContent = force ? '🔑 ตั้งรหัสผ่านใหม่ (เข้าระบบครั้งแรก)' : '🔑 เปลี่ยนรหัสผ่าน';
  $('pw-help').style.display = force ? '' : 'none'; $('pw-cancel').style.display = force ? 'none' : '';
  $('pw-modal').classList.add('open'); setTimeout(() => $('pw-new').focus(), 50);
}
async function savePwChange() {
  const a = $('pw-new').value, b = $('pw-new2').value, msg = t => { $('pw-msg').textContent = t; };
  if (a.length < 8) return msg('รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร');
  if (a !== b) return msg('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
  msg('กำลังบันทึก…');
  const { error } = await CLOUD.sb.auth.updateUser({ password: a });
  if (error) return msg(/different from the old/i.test(error.message) ? 'รหัสใหม่ต้องไม่ซ้ำกับรหัสเดิม' : /weak|short/i.test(error.message) ? 'รหัสผ่านง่ายเกินไป ลองใช้ตัวอักษรผสมตัวเลข' : error.message);
  await CLOUD.sb.rpc('password_changed');
  $('pw-modal').classList.remove('open'); toast('เปลี่ยนรหัสผ่านแล้ว');
  if (CLOUD.pwForce) { CLOUD.pwForce = false; cloudAfterLogin(CLOUD.user); }
}

// ชุดข้อมูลที่เคยย้ายไป IndexedDB (เครื่องที่ localStorage เต็ม) → โหลดกลับเข้าหน้าเว็บ (v1.36)
async function cloudHydrate() {
  const map = { [KEY]: 'records', [PPMKEY]: 'ppm', [PKEY]: 'projects', [OPT_KEY]: 'options', [OP_KEY]: 'opdir', [STAFF_KEY]: 'staff', [LV_KEY]: 'leaves', [WEL_KEY]: 'welfare', [WEL_CFG_KEY]: 'welfareCfg', [HDKEY]: 'holidays' }, set = {};
  Object.entries(map).forEach(([sk, ck]) => { if (COL[ck]) set[sk] = s => { const v = JSON.parse(s); if (ck === 'opdir') { COL.opdir.set(v); COL.flow.set(v); } else COL[ck].set(v); }; });
  try { if (await lsHydrate(set)) cloudRefreshUI(); } catch (e) { console.warn('hydrate', e); }
}
// ── เริ่มต้น ─────────────────────────────────────────────────────
if (CLOUD.on) {
  Object.entries(KEYMAP).forEach(([fn, keys]) => { if (typeof window[fn] !== 'function') return; _orig[fn] = window[fn]; window[fn] = function (...a) { try { _orig[fn].apply(this, a); } catch (e) { console.warn('local save', fn, e); } keys.forEach(cloudQueue); }; });   // v1.36: บันทึกในเครื่องพลาด ก็ยังส่งขึ้นคลาวด์
  ['piOpen', 'piApply', 'openAdd', 'openEdit', 'del', 'clearPpmSynced', 'addOpt', 'delOpt', 'importJSON', 'openAddProj', 'openEditProj', 'delProj', 'openAddPpm', 'openEditPpm', 'delPpm', 'calMove', 'calWpSet', 'calOpSet', 'woBackfill', 'woCodesOpen', 'woCodesSave', 'opSave', 'opAddPerson', 'opsNewName', 'opsDelName', 'calSendTo', 'openAddStaff', 'openEditStaff', 'saveStaff', 'delStaff', 'stImportFile', 'calHolEdit', 'calHdAdd', 'calHdDel', 'calDayOff', 'calDayOn', 'calDayOpsReset', 'calDayOpsSave', 'welOpenAdd', 'welOpenEdit', 'welSaveEntry', 'welDel', 'welCfgOpen', 'welCfgSaveForm', 'lvOpenAdd', 'lvOpenEdit', 'lvSaveEntry', 'lvDel', 'pvImport', 'pvApplyImport', 'pvSubSet', 'pvAdd', 'pjMatchOpen', 'pjMatchSave', 'ownerRenOpen', 'ownerRenSave'].forEach(n => {
    if (typeof window[n] !== 'function') return; const f = window[n];
    window[n] = function (...a) { if (!cloudEdit()) { toast('สิทธิ์ดูอย่างเดียว — ไม่สามารถแก้ไขได้'); return; } return f.apply(this, a); };
  });
  window.addEventListener('beforeunload', e => { if (Object.keys(COL).some(k => CLOUD.base[k] !== undefined && J(COL[k].get()) !== CLOUD.base[k]) && cloudEdit()) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('DOMContentLoaded', async () => {
    await cloudHydrate();                                         // v1.36: ข้อมูลที่ย้ายไป IndexedDB → โหลดก่อนซิงก์
    CLOUD.sb = window.supabase.createClient(CFG.url, CFG.anonKey); cloudChip(); showLogin(true);
    $('login-pw').addEventListener('keydown', e => { if (e.key === 'Enter') cloudLogin(false); });
    const { data } = await CLOUD.sb.auth.getSession(); if (data && data.session) cloudAfterLogin(data.session.user);
  });
} else { document.addEventListener('DOMContentLoaded', cloudHydrate); _orig.save = save; _orig.ppmSaveStore = ppmSaveStore; _orig.pjSave = pjSave; _orig.saveOpts = saveOpts; _orig.opSaveDir = opSaveDir; _orig.staffSave = staffSave; _orig.hdSave = hdSave; _orig.welSave = welSave; _orig.welCfgSave = welCfgSave; _orig.lvSave = lvSave; document.addEventListener('DOMContentLoaded', cloudChip); }
