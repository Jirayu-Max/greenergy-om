'use strict';
// ── Storage keys ──────────────────────────────────────────────
const KEY     = 'greenergy_maint_v3';
const OPT_KEY = 'greenergy_maint_opts_v3';

// ── Default work types (full names) ───────────────────────────
const DEFAULT_TYPES = ['Preventive Maintenance','Corrective Maintenance','Emergency Maintenance','Inspection','Testing'];

// ── Sample data ───────────────────────────────────────────────
// Fields: date(=Start), finish, plan, project, owner, typeOfWork,
//         jobDescriptions[], detail, operator, priority, status
const SAMPLE = [
  {id:1,  date:'2026-01-15',finish:'2026-01-15',plan:'2026-01-08',project:'Plant A',     owner:'Phoowadol J.', typeOfWork:'Preventive Maintenance', detail:'ตรวจเช็คระบบน้ำมันและกรองอากาศ',  operator:'สมชาย ใจดี',         priority:'Medium',status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['เปลี่ยนไส้กรองอากาศ','ตรวจระดับน้ำมันเครื่อง']},
  {id:2,  date:'2026-02-10',finish:'2026-02-10',plan:'2026-02-03',project:'Plant A',     owner:'Phoowadol J.', typeOfWork:'Preventive Maintenance', detail:'ทำความสะอาดใบพัดและตรวจน้ำ',      operator:'วิชัย มั่นคง',        priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['เปลี่ยน nozzle 2 ตัว','ล้างใบพัด']},
  {id:3,  date:'2026-03-05',finish:'2026-03-06',plan:'2026-02-26',           project:'Plant B',     owner:'Jirayu C.',    typeOfWork:'Corrective Maintenance', detail:'ซ่อมแซมรอยรั่วสายลม',            operator:'ประสิทธิ์ แกล้วกล้า', priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['เปลี่ยน O-ring','ทดสอบแรงดัน']},
  {id:4,  date:'2026-03-20',finish:'2026-03-20',plan:'2026-03-13',project:'Plant B',     owner:'Jirayu C.',    typeOfWork:'Preventive Maintenance', detail:'ตรวจสอบแบริ่งและ seal',          operator:'สมชาย ใจดี',         priority:'Low',   status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:[]},
  {id:5,  date:'2026-04-08',finish:'2026-04-08',plan:'2026-04-01',project:'Substation',  owner:'Anucha K.',    typeOfWork:'Inspection',             detail:'ตรวจวัดกระแสและแรงดันไฟฟ้า',     operator:'อนุชา เก่งกาจ',       priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['ผลปกติ']},
  {id:6,  date:'2026-04-22',finish:'2026-04-22',plan:'2026-04-15',           project:'Control Room',owner:'Anucha K.',    typeOfWork:'Preventive Maintenance', detail:'เปลี่ยนไส้กรองและตรวจน้ำยา',       operator:'วิชัย มั่นคง',        priority:'Medium',status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:[]},
  {id:7,  date:'2026-05-14',finish:'2026-05-14',plan:'2026-05-07',           project:'Plant A',     owner:'Jirayu C.',    typeOfWork:'Corrective Maintenance', detail:'แก้ไขปัญหา over-temperature',     operator:'ประสิทธิ์ แกล้วกล้า', priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['เปลี่ยน thermostat']},
  {id:8,  date:'2026-05-28',finish:'2026-05-28',plan:'2026-05-21',project:'Solar Farm',  owner:'Anucha K.',    typeOfWork:'Testing',                detail:'ตรวจสอบ parameter และ firmware',   operator:'อนุชา เก่งกาจ',       priority:'Medium',status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:[]},
  {id:9,  date:'2026-06-03',finish:'2026-06-03',plan:'2026-05-27',project:'Solar Farm',  owner:'Jirayu C.',    typeOfWork:'Inspection',             detail:'ตรวจวัด SOC และ cell voltage',     operator:'สมชาย ใจดี',         priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:[]},
  {id:10, date:'2026-06-10',finish:'2026-06-10',plan:'2026-06-03',           project:'Plant B',     owner:'Jirayu C.',    typeOfWork:'Preventive Maintenance', detail:'เปลี่ยนน้ำมันและไส้กรอง',         operator:'วิชัย มั่นคง',        priority:'Medium',status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['เปลี่ยนน้ำมัน','เปลี่ยนไส้กรอง']},
  {id:11, date:'2026-06-19',finish:'',          plan:'2026-06-12',project:'Utility',     owner:'Jirayu C.',    typeOfWork:'Corrective Maintenance', detail:'ซ่อมปั๊มสูบน้ำ #2',               operator:'ประสิทธิ์ แกล้วกล้า', priority:'High',  status:'กำลังดำเนินการ',report:'อยู่ระหว่างจัดทำ', jobDescriptions:['รอชิ้นส่วน']},
  {id:12, date:'2026-06-24',finish:'2026-06-24',plan:'2026-06-17',project:'Substation',  owner:'Anucha K.',    typeOfWork:'Testing',                detail:'ตรวจวัดค่า insulation resistance', operator:'อนุชา เก่งกาจ',       priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:[]},
  {id:13, date:'2026-06-26',finish:'2026-06-26',plan:'2026-06-19',           project:'Plant A',     owner:'Jirayu C.',    typeOfWork:'Emergency Maintenance',  detail:'แก้ไขพัดลมหยุดทำงาน',             operator:'สมชาย ใจดี',         priority:'High',  status:'เสร็จแล้ว',report:'นำส่งแล้ว',      jobDescriptions:['เปลี่ยน motor']},
  {id:14, date:'2026-06-26',finish:'',          plan:'2026-06-19',project:'Plant B',     owner:'Jirayu C.',    typeOfWork:'Preventive Maintenance', detail:'ตรวจสอบตามแผน preventive',        operator:'วิชัย มั่นคง',        priority:'Low',   status:'รอดำเนินการ',report:'ยังไม่จัดทำ',    jobDescriptions:[]},
];

const MONTHS = ['','มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
                'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];

// Report# = สถานะการจัดทำรายงาน (ภาษาทางการ)
const REPORT_STATES = ['ยังไม่จัดทำ','อยู่ระหว่างจัดทำ','นำส่งแล้ว'];

// ── State ─────────────────────────────────────────────────────
let records = [];
let options = { typeOfWork:[], project:[], owner:[], operator:[] };
let nextId  = 1;
let editId  = null;
let curTab  = 'dashboard';
let srch    = '', fFrom = '', fTo = '';
const fType = [], fStat = [], fPrio = [], fOwner = [], fProject = [], fSla = [];   // multi-select
let pSrch   = '', pRegion = '', pType = '', pStatus = '', pOmexp = '', pOwner = '';
let pjRecords = [], nextPid = 1, editPid = null;
const PKEY = 'greenergy_projects_v1';
let wpTitle = '', wpSubtitle = '', wpStart = '', wpEnd = '', wpRows = [];
let wpColW = [110,360,150,230,150], wpRowH = 72, wpOps = [];
const WPKEY = 'greenergy_workplan_v1';
let hdRecords = [];
const HDKEY = 'greenergy_holidays_v1';
let dbStart = '', dbEnd = '';
let chartGran = 'month';
let barChart = null, typeChart = null, statChart = null, ownerChart = null;

// ── Storage ───────────────────────────────────────────────────
function load() {
  try {
    const raw = lsGet(KEY);
    if (raw) { records = JSON.parse(raw).map(migrate); }
    else { records = JSON.parse(JSON.stringify(SAMPLE)).map(migrate); save(); }
  } catch(e) { records = JSON.parse(JSON.stringify(SAMPLE)).map(migrate); }
  nextId = Math.max(0, ...records.map(r => r.id)) + 1;
}
function migrate(r) {
  if (!Array.isArray(r.jobDescriptions)) r.jobDescriptions = r.remarks ? [r.remarks] : [];
  if (!Array.isArray(r.details)) r.details = r.detail ? [r.detail] : (r.description ? [r.description] : []);
  if (r.detail     == null) r.detail     = r.description || '';
  if (r.project    == null) r.project    = r.location   || '';
  if (r.operator   == null) r.operator   = r.technician || '';
  if (!Array.isArray(r.operators)) r.operators = opsOf(r);
  if (r.typeOfWork == null) r.typeOfWork = r.workType   || '';
  if (r.owner      == null) r.owner      = '';
  if (r.finish     == null) r.finish     = '';
  if (r.received   == null) r.received   = '';
  if (r.report     == null) r.report     = 'ยังไม่จัดทำ';
  if (r.slaHours   == null) r.slaHours   = '';   // SLA เป้าหมาย (ชม.)
  if (r.slaActual  == null) r.slaActual  = '';   // SLA ใช้จริง (ชม.) ว่าง = คำนวณ
  if (r.slaDue     == null) r.slaDue     = '';   // SLA (ข้อมูลเก่าไม่มี → ว่าง)
  if (r.slaStatus  == null) r.slaStatus  = '';   // '' = คำนวณอัตโนมัติ
  return r;
}
function save() { lsSave(KEY, JSON.stringify(records)); }

function loadOpts() {
  try {
    const raw = lsGet(OPT_KEY);
    if (raw) { options = JSON.parse(raw); }
    else throw 0;
  } catch(e) {
    options = {
      typeOfWork: DEFAULT_TYPES.slice(),
      project:    uniq(records.map(r=>r.project)),
      owner:      uniq(records.map(r=>r.owner)),
      operator:   uniq(records.flatMap(opsOf)),
      jobDescriptions: uniq(records.flatMap(r=>r.jobDescriptions||[])),
    };
    saveOpts();
  }
  // ensure every type in data is present in options
  records.forEach(r => { if (r.typeOfWork && !options.typeOfWork.includes(r.typeOfWork)) options.typeOfWork.push(r.typeOfWork); });
  // ensure jobDescriptions option list exists (backward-compat)
  if (!Array.isArray(options.jobDescriptions)) options.jobDescriptions = uniq(records.flatMap(r=>r.jobDescriptions||[]));
  if (!Array.isArray(options.priority)) options.priority = ['High','Medium','Low'];
  if (!Array.isArray(options.status))   options.status   = ['เสร็จแล้ว','กำลังดำเนินการ','รอดำเนินการ'];
  if (!Array.isArray(options.report))   options.report   = ['ยังไม่จัดทำ','อยู่ระหว่างจัดทำ','นำส่งแล้ว'];
  saveOpts();
}
function saveOpts() { lsSave(OPT_KEY, JSON.stringify(options)); }

// ── Work Order: เลขที่ใบสั่งงาน GRN-YYMM-### (นับต่อเนื่องรายเดือน ใช้ร่วมกันทั้งบันทึกงานและ Plan PM&AN) ──
// v1.47: ขึ้นต้นด้วย GRN (เดิม WO) • เลข WO- เดิมยังอ่านได้ นับลำดับต่อกัน และค้นหาเจอ
const WO_BASE = /^(?:WO|GRN)-(\d{4}-\d{3,})/;
const woSeq = w => { const m = WO_BASE.exec(String(w || '')); return m ? m[1] : ''; };
function woNext(dateStr, extra) {
  const d = /^\d{4}-\d{2}/.test(dateStr || '') ? dateStr : today(), ym = `${d.slice(2,4)}${d.slice(5,7)}-`;
  const used = [...records, ...(ppmRecords || []), ...(extra || [])].map(r => woSeq(r.workOrder)).filter(s => s.startsWith(ym)).map(s => parseInt(s.slice(ym.length), 10) || 0);
  return `GRN-${ym}${String(used.reduce((a, b) => Math.max(a, b), 0) + 1).padStart(3, '0')}`;
}
// คำค้นที่เป็นเลข: WO-2612-073-... หรือ GRN-2612-073-... → เทียบด้วยเลขลำดับ จึงหาเจอทั้งเลขเก่าและเลขใหม่
function woHit(text, q) {
  text = String(text).toLowerCase(); q = String(q || '').trim().toLowerCase(); if (text.includes(q)) return true;
  const m = /^(?:wo|grn)-(\d{4}-\d{3,}|\d[\d-]*$)/.exec(q); return !!m && (text.includes('grn-' + m[1]) || text.includes('wo-' + m[1]));
}
// ── รูปแบบ: GRN-ปปดด-ลำดับ-<รหัส Type of work>-<รหัสโครงการ> • Corrective maintenance ใช้ Ref.code (ERP) • Plan PM & AN ใช้ Project code (OM) ──
const WO_WORDS = { WARRANTY: 'WTY', WTY: 'WTY' };
function woAutoCode(name, kind) {
  const s = String(name || '').trim(); if (!s) return '';
  if (kind === 'project') return s.toUpperCase().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 16);
  const words = s.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return s.replace(/\s+/g, '').slice(0, 6);
  if (words.length === 1) return WO_WORDS[words[0]] || words[0].slice(0, 3);
  return words.map(w => WO_WORDS[w] || (/^\d+$/.test(w) ? w : w[0])).join('');
}
const woCodeMap = kind => ((options.woCodes || {})[kind]) || {};
const woTypeCode = t => String(woCodeMap('type')[t] || '').trim() || woAutoCode(t, 'type');
// รหัสโครงการจาก Project list OM: as = 'ref' → Ref.code (ERP), 'code' → Project code (OM) • ไม่มีรหัสนั้น → ใช้อีกรหัส แล้วจึงใช้ชื่อย่อ
function woProjAuto(name, as) {
  const p = (pjRecords || []).find(x => x.name === name) || {}, c = v => { const s = String(v || '').trim(); return /ยังไม่/.test(s) ? '' : s.toUpperCase().replace(/\s+/g, '-'); };
  return (as === 'ref' ? c(p.refErp) || c(p.codeOm) : c(p.codeOm) || c(p.refErp)) || woAutoCode(name, 'project');
}
const woProjCode = (name, as) => String(woCodeMap('project')[name] || '').trim() || woProjAuto(name, as);
function woCompose(base, type, project, as) { return [base, woTypeCode(type), woProjCode(pjCanon(project), as)].filter(Boolean).join('-'); }
// เลขเดิมที่มีชื่อซ้ำท้าย (เช่น ...-2024OM-RYOBI-RYOBI) → ตัดส่วนที่ซ้ำออก (เลขลำดับและรหัสอื่นไม่เปลี่ยน)
function woDedupe(wo) {
  const m = WO_BASE.exec(String(wo || '')); if (!m) return wo;
  const seg = String(wo).slice(m[0].length).split('-').filter(Boolean);
  for (let changed = true; changed;) {
    changed = false;
    for (let k = 1; k <= 3 && !changed; k++) {
      if (seg.length < 2 * k) continue;
      const a = seg.slice(-2 * k, -k).join('-').toUpperCase(), b = seg.slice(-k).join('-').toUpperCase();
      if (a === b) { seg.splice(-k, k); changed = true; }
    }
  }
  return seg.length ? `${m[0]}-${seg.join('-')}` : m[0];
}
// เลขที่พิมพ์เองแบบอื่นคงไว้ • ว่าง → ออกเลขใหม่ • รูปแบบ WO-/GRN-ปปดด-### → เป็น GRN คงเลขลำดับเดิม ต่อท้ายรหัสตาม Type of work / Project ปัจจุบัน
function woFor(cur, dateStr, type, project, as, extra) {
  const c = String(cur || '').trim(), s = woSeq(c);
  if (c && !s) return c;
  return woDedupe(woCompose(s ? 'GRN-' + s : woNext(dateStr, extra), type, project, as));
}
// สร้างเลขให้งานที่ยังไม่มี + ปรับเลขเดิมเป็น GRN และรหัสต่อท้ายปัจจุบัน (Plan PM&AN ก่อน แล้ว Corrective maintenance)
function woBackfill(quiet) {
  const pp = ppmRecords || [], byPid = new Map(pp.map(p => [p.pid, p])), link = r => r.ppmPid != null ? byPid.get(r.ppmPid) : null;
  const order = (da, ia, db, ib) => String(da || '9999').localeCompare(String(db || '9999')) || (+ia || 0) - (+ib || 0);
  const nP = p => woFor(p.workOrder, p.start, p.type, p.plant, 'code'), nR = r => { const p = link(r); return p ? nP(p) : woFor(r.workOrder, r.date || r.received, r.typeOfWork, r.project, 'ref'); };
  const newP = pp.filter(p => !p.workOrder).length, newR = records.filter(r => !r.workOrder).length;
  const fixP = pp.filter(p => p.workOrder && nP(p) !== p.workOrder).length, fixR = records.filter(r => r.workOrder && !(link(r) && !link(r).workOrder) && nR(r) !== r.workOrder).length;
  if (!newP && !newR && !fixP && !fixR) { if (!quiet) alert('เลข Work Order ของทุกงานเป็นรูปแบบล่าสุดแล้ว'); return; }
  if (!confirm(`อัปเดตเลข Work Order\n\n• สร้างเลขใหม่ให้งานที่ยังไม่มี: Plan PM&AN ${newP} • Corrective maintenance ${newR}\n• ปรับเลขเดิมเป็นรูปแบบล่าสุด: Plan PM&AN ${fixP} • Corrective maintenance ${fixR}\n\nรูปแบบ GRN-ปปดด-###-รหัสงาน-รหัสโครงการ (เลขลำดับเดิมไม่เปลี่ยน)\nCorrective maintenance ใช้ Ref.code (ERP) • Plan PM&AN ใช้ Project code (OM)`)) return;
  // เลข WO- ที่ลำดับชนกับเลข GRN ที่ออกไปแล้ว (เช่น เครื่องที่ยังเปิดหน้าเว็บรุ่นเก่า) → ออกเลขใหม่ ไม่ให้เลขซ้ำ
  const taken = new Set([...pp, ...records].filter(r => /^GRN-/.test(r.workOrder || '')).map(r => woSeq(r.workOrder)));
  const free = r => { const s = /^WO-/.test(r.workOrder || '') && woSeq(r.workOrder); if (s && taken.has(s)) r.workOrder = ''; };
  [...pp].sort((a, b) => order(a.start, a.pid, b.start, b.pid)).forEach(p => { free(p); p.workOrder = nP(p); });
  [...records].sort((a, b) => order(a.received || a.date, a.id, b.received || b.date, b.id)).forEach(r => { if (!link(r)) free(r); r.workOrder = nR(r); });
  ppmSaveStore(); save(); renderCur();
  toast(`อัปเดตเลข Work Order แล้ว ${newP + newR + fixP + fixR} งาน`);
}
// ── ตั้งรหัสที่ใช้ต่อท้าย Work Order ──
function woCodesOpen() {
  const types = uniq([...typesList(), ...DEFAULT_TYPES, ...(ppmRecords || []).map(p => p.type)]).sort((a, b) => a.localeCompare(b, 'th'));
  const projs = uniq([...records.map(r => r.project), ...(ppmRecords || []).map(p => p.plant), ...(options.project || []), ...(pjRecords || []).map(p => p.name)]).sort((a, b) => String(a).localeCompare(String(b), 'th'));
  const rows = (kind, list) => list.map(n => `<tr><td>${esc(n)}</td><td><input type="text" class="wc-in" data-kind="${kind}" data-name="${esc(n)}" value="${esc(woCodeMap(kind)[n] || '')}" placeholder="${esc(kind === 'type' ? woAutoCode(n, kind) : uniq([woProjAuto(n, 'ref'), woProjAuto(n, 'code')]).join(' | '))}"></td></tr>`).join('');
  $('wc-type').innerHTML = rows('type', types); $('wc-proj').innerHTML = rows('project', projs);
  $('wc-modal').classList.add('open');
}
function woCodesSave() {
  const out = { type: {}, project: {} };
  document.querySelectorAll('#wc-modal .wc-in').forEach(i => { const v = i.value.trim().toUpperCase().replace(/\s+/g, '-'); if (v) out[i.dataset.kind][i.dataset.name] = v; });
  options.woCodes = out; saveOpts(); $('wc-modal').classList.remove('open'); toast('บันทึกรหัส Work Order แล้ว');
  woBackfill(true);
}
const woCell = w => w ? `<span class="wo-chip">${esc(w)}</span>` : '<span style="color:#ccc">-</span>';
function uniq(arr) { return [...new Set(arr.filter(x=>x && String(x).trim()))]; }
function typesList() {
  const set = [...options.typeOfWork];
  records.forEach(r => { if (r.typeOfWork && !set.includes(r.typeOfWork)) set.push(r.typeOfWork); });
  return set;
}

// ── Utility ───────────────────────────────────────────────────
function weekNum(dateStr) {
  const d = new Date(dateStr);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
}
function mOf(r) { return new Date(r.date).getMonth()+1; }
function yOf(r) { return new Date(r.date).getFullYear(); }
function wOf(r) { return weekNum(r.date); }
// Operator หลายคนต่องาน: operators[] เป็นข้อมูลหลัก, operator (ข้อความคั่นด้วย ,) เก็บไว้เพื่อความเข้ากันได้กับข้อมูล/ไฟล์เดิม
function opsOf(r) { return Array.isArray(r.operators) && r.operators.length ? r.operators.filter(Boolean) : (r.operator ? String(r.operator).split(/\s*,\s*/).filter(Boolean) : []); }
function opsBr(r) { return opsOf(r).map(esc).join('<br>'); }
function pct(a,b) { return b ? Math.round(a/b*100) : 0; }

// ── SLA ───────────────────────────────────────────────────────
// slaStatus ว่าง = อัตโนมัติ: คำนวณจาก SLA Due Date เทียบกับ Finish (หรือวันนี้ถ้ายังไม่เสร็จ)
const SLA_NONE = 'ไม่กำหนด SLA', SLA_RUN = 'อยู่ในกำหนด', SLA_MET = 'ทันกำหนด', SLA_BREACH = 'เกิน SLA';
const SLA_MANUAL = [SLA_NONE, SLA_RUN, SLA_MET, SLA_BREACH];
function hasNum(v) { return v !== '' && v != null && !isNaN(+v); }
// ชม.ที่ใช้จริง: กรอกเอง หรือคำนวณจาก Start→Finish (ข้อมูลวันที่ละเอียดระดับวัน → วัน×24)
function slaActualH(r) {
  if (hasNum(r.slaActual)) return +r.slaActual;
  if (r.finish && r.date) return Math.max(0, Math.round((Date.parse(r.finish) - Date.parse(r.date)) / 36e5));
  return null;
}
function slaEffective(r) {
  if (hasNum(r.slaHours)) {                       // โหมดใหม่: ชั่วโมง
    const a = slaActualH(r);
    if (a != null) return a <= +r.slaHours ? SLA_MET : SLA_BREACH;
    const el = Math.round((Date.parse(today()) - Date.parse(r.date)) / 36e5);
    return el > +r.slaHours ? SLA_BREACH : SLA_RUN;
  }
  if (r.slaStatus) return r.slaStatus;            // ข้อมูลเก่า (วันที่/สถานะ)
  if (!r.slaDue)   return SLA_NONE;
  if (r.finish)    return r.finish <= r.slaDue ? SLA_MET : SLA_BREACH;
  return today() > r.slaDue ? SLA_BREACH : SLA_RUN;
}
// วันที่ตามเวลาไทย (UTC+7) — toISOString เป็นเวลาสากล ช่วง 00:00–07:00 จะได้วันเมื่อวาน
const thaiDate = t => new Date(new Date(t).getTime() + 7 * 36e5).toISOString().slice(0, 10);
function today() { return thaiDate(Date.now()); }

// นับจาก Received Date (งานเก่าที่ยังไม่มี ใช้ Start Plan) ถึง Finish — ยังไม่มี Finish นับถึงวันนี้
function daysPassed(r) {
  const from = r.received || r.date; if (!from) return '-';
  const start = new Date(from);
  const end   = r.finish ? new Date(r.finish) : new Date(today());
  const d = Math.round((end - start) / 86400000);
  return (d >= 0 ? d : 0) + ' วัน';
}
// Bucket key/label for the Type-of-work graph (adapts to granularity)
function chartKey(r, gran) {
  if (!r.date) return '';
  if (gran==='day')  return r.date;
  if (gran==='week') return r.date.slice(0,4) + '-W' + String(weekNum(r.date)).padStart(2,'0');
  if (gran==='year') return r.date.slice(0,4);
  return r.date.slice(0,7); // month YYYY-MM
}
function chartLabel(key, gran) {
  if (!key) return '-';
  if (gran==='day')  return key.slice(5);              // MM-DD
  if (gran==='week') return 'W' + key.split('-W')[1] + ' (' + key.slice(0,4) + ')';
  if (gran==='year') return key;
  const [y,m] = key.split('-'); return (MONTHS[+m]||m) + ' ' + y.slice(2);
}

// ── Colors ────────────────────────────────────────────────────
const C = { primary:'#35654E', secondary:'#789474', accent:'#A9947A', danger:'#C00000', gray:'#BCBEC0' };
const TYPE_COLORS = ['#35654E','#A9947A','#789474','#C00000','#5B8C5A','#8E6C88','#C9A227','#5A7D9A'];
// Inline plugin: draw the value on each bar (works for vertical & horizontal bars)
const valueLabelPlugin = {
  id: 'valueLabels',
  afterDatasetsDraw(chart) {
    const ctx = chart.ctx, horiz = chart.options.indexAxis === 'y';
    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di); if (meta.hidden) return;
      meta.data.forEach((el, i) => {
        const v = ds.data[i]; if (v == null || v === 0) return;
        ctx.save(); ctx.fillStyle = '#333'; ctx.font = 'bold 11px Tahoma, sans-serif';
        if (horiz) { ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.fillText(v, el.x + 5, el.y); }
        else { ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillText(v, el.x, el.y - 3); }
        ctx.restore();
      });
    });
  }
};
function typeColor(t) { const i = typesList().indexOf(t); return TYPE_COLORS[(i<0?0:i) % TYPE_COLORS.length]; }

function badge(cls, txt) { return `<span class="badge ${cls}">${esc(txt)}</span>`; }
function statBadge(s)  { return badge({'เสร็จแล้ว':'b-done','กำลังดำเนินการ':'b-inprog','รอดำเนินการ':'b-pending'}[s]||'b-pending', s); }
function reportBadge(s) { return badge({'นำส่งแล้ว':'b-done','อยู่ระหว่างจัดทำ':'b-inprog','ยังไม่จัดทำ':'b-pending'}[s]||'b-pending', s||'ยังไม่จัดทำ'); }
function prioBadge(p)  { return badge({High:'b-high',Medium:'b-medium',Low:'b-low'}[p]||'b-medium', p); }
function slaBadge(r)   { const st = slaEffective(r); return badge({[SLA_MET]:'b-done',[SLA_RUN]:'b-blue',[SLA_BREACH]:'b-high',[SLA_NONE]:'b-pending'}[st]||'b-pending', st); }
function typeChip(t) {
  if (!t) return '<span style="color:#ccc">-</span>';
  const c = typeColor(t);
  return `<span class="type-chip-sm" style="background:${c}1A;color:${c};border-color:${c}">${esc(t)}</span>`;
}
function progBar(v) {
  return `<div class="prog-wrap"><div class="prog-bar"><div class="prog-fill" style="width:${v}%"></div></div><span class="prog-pct">${v}%</span></div>`;
}
function jdCell(arr) {
  if (!arr || !arr.length) return '<span style="color:#ccc">-</span>';
  return `<span title="${esc(arr.join(' • '))}">${esc(arr.map(j=>'• '+j).join('  '))}</span>`;
}
// รายละเอียดแต่ละข้อมี วันที่ + ผู้อัปเดต (เก็บใน r.detailLog คู่กับ r.details ตามลำดับ)
const dlogTxt = m => m && (m.at || m.by) ? [m.at ? fmtStamp(m.at) : '', m.by || ''].filter(Boolean).join(' • ') : '';
function fmtStamp(iso) { const d = new Date(iso); if (isNaN(d)) return String(iso); const p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; }
function detailCell(arr, log) {
  if (!arr || !arr.length) return '<span style="color:#ccc">-</span>';
  return arr.map((j, i) => { const m = dlogTxt((log || [])[i]); return `<div class="dt-line">• ${esc(j)}${m ? ` <span class="dt-meta">🕒 ${esc(m)}</span>` : ''}</div>`; }).join('');
}
function detailsText(r) { return (r.details || []).map((d, i) => { const m = dlogTxt((r.detailLog || [])[i]); return m ? `${d} [${m}]` : d; }); }

// ── Charts ────────────────────────────────────────────────────
function mkCharts(data) {
  const types = typesList();

  // Type-of-work bar — buckets adapt to selected granularity & date range
  const gran = chartGran;
  const keys = [...new Set(data.map(r=>chartKey(r,gran)).filter(Boolean))].sort();
  const barDatasets = types.map(t => ({
    label: t,
    data: keys.map(k => data.filter(r=>chartKey(r,gran)===k && r.typeOfWork===t).length),
    backgroundColor: typeColor(t), borderRadius: 3,
  }));
  if (barChart) barChart.destroy();
  barChart = new Chart($('barChart').getContext('2d'), {
    type:'bar',
    data:{ labels: keys.map(k=>chartLabel(k,gran)), datasets: barDatasets },
    options:{ responsive:true, maintainAspectRatio:false,
      onClick:(e,els)=>{ if(els.length){ const k=keys[els[0].index], t=types[els[0].datasetIndex];
        openDrill(`${chartLabel(k,gran)} — ${t}`, r=>chartKey(r,gran)===k && r.typeOfWork===t); } },
      plugins:{legend:{position:'bottom',labels:{boxWidth:10,font:{size:10}}}},
      scales:{x:{grid:{display:false},ticks:{font:{size:10}}},y:{beginAtZero:true,grid:{color:'#f0ede8'},ticks:{font:{size:10},precision:0}}}
    }
  });

  // Type doughnut
  const tcount = types.map(t=>data.filter(r=>r.typeOfWork===t).length);
  if (typeChart) typeChart.destroy();
  typeChart = new Chart($('typeChart').getContext('2d'), {
    type:'bar',
    data:{labels:types,datasets:[{data:tcount,backgroundColor:types.map(typeColor),borderRadius:4}]},
    options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:14}},
      onClick:(e,els)=>{ if(els.length){ const t=types[els[0].index]; openDrill(`ประเภท: ${t}`, r=>r.typeOfWork===t); } },
      plugins:{legend:{display:false}},
      scales:{x:{grid:{display:false},ticks:{font:{size:10}}},y:{beginAtZero:true,grid:{color:'#f0ede8'},ticks:{font:{size:10},precision:0}}}},
    plugins:[valueLabelPlugin]
  });

  // Status doughnut
  const stats = ['เสร็จแล้ว','กำลังดำเนินการ','รอดำเนินการ'];
  const scount = stats.map(s=>data.filter(r=>r.status===s).length);
  if (statChart) statChart.destroy();
  statChart = new Chart($('statChart').getContext('2d'), {
    type:'doughnut',
    data:{labels:stats,datasets:[{data:scount,backgroundColor:[C.primary,C.accent,C.gray],borderWidth:2,borderColor:'#fff'}]},
    options:{responsive:true,maintainAspectRatio:false,cutout:'58%',
      onClick:(e,els)=>{ if(els.length){ const s=stats[els[0].index]; openDrill(`สถานะ: ${s}`, r=>r.status===s); } },
      plugins:{legend:{position:'bottom',labels:{boxWidth:9,font:{size:10}}}}}
  });

  // Owner share (pie)
  const owners = [...new Set(data.map(r=>r.owner).filter(Boolean))];
  const ocount = owners.map(o=>data.filter(r=>r.owner===o).length);
  if (ownerChart) ownerChart.destroy();
  ownerChart = new Chart($('ownerChart').getContext('2d'), {
    type:'bar',
    data:{labels:owners,datasets:[{data:ocount,backgroundColor:owners.map((_,i)=>TYPE_COLORS[i%TYPE_COLORS.length]),borderRadius:4}]},
    options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,layout:{padding:{right:22}},
      onClick:(e,els)=>{ if(els.length){ const o=owners[els[0].index]; openDrill(`Owner: ${o}`, r=>r.owner===o); } },
      plugins:{legend:{display:false}},
      scales:{x:{beginAtZero:true,grid:{color:'#f0ede8'},ticks:{font:{size:9},precision:0}},y:{grid:{display:false},ticks:{font:{size:10}}}}},
    plugins:[valueLabelPlugin]
  });
}

// ── Drill-down modal ──────────────────────────────────────────
let drillCtx = null;
function openDrill(title, predicate) {
  drillCtx = { title, predicate };
  renderDrill();
  $('drill-modal').classList.add('open');
}
function renderDrill() {
  if (!drillCtx) return;
  const jobs = dashRecords().filter(drillCtx.predicate);
  $('drill-title').textContent = `${drillCtx.title} — ${jobs.length} รายการ`;
  $('drill-tbody').innerHTML = jobs.length ? jobs.map(r => `
    <tr>
      <td>${r.date||'-'}</td><td>${r.finish||'-'}</td><td title="${esc(r.project)}">${esc(cmProj(r.project))}</td>
      <td>${typeChip(r.typeOfWork)}</td>
      <td style="max-width:210px;font-size:11px">${detailCell(r.details, r.detailLog)}</td>
      <td>${opsBr(r)}</td><td>${statBadge(r.status)}</td><td>${reportBadge(r.report)}</td>
      <td><button class="btn-edit" onclick="openEdit(${r.id})">✏️ แก้ไข</button></td>
    </tr>`).join('') : '<tr><td colspan="9" class="empty">ไม่มีรายการ</td></tr>';
}
function drillType(t) { openDrill('ประเภท: ' + t, r => r.typeOfWork === t); }
function closeDrill() { drillCtx = null; $('drill-modal').classList.remove('open'); }
function drillOpen() { return $('drill-modal').classList.contains('open'); }

// ── Dashboard ─────────────────────────────────────────────────
function dashRecords() {
  return records.filter(r => {
    if (dbStart && r.date < dbStart) return false;
    if (dbEnd   && r.date > dbEnd)   return false;
    return true;
  });
}
function initDashDates() { if (typeof dashSetPeriod === 'function') dashSetPeriod(dashPeriod || 'year', true); }
function applyRange() { dashPeriod = 'custom'; renderDashboard(); }
function resetRange() { dashSetPeriod('all'); }


function renderDashboard() {
  const R = dashRange(); dbStart = R.from; dbEnd = R.to;
  renderExec();
}

// ── Work Log ──────────────────────────────────────────────────
// ── Multi-select dropdown (checkbox) ──────────────────────────
const MS = {};
function msSet(id, items, selArr, lab) {   // lab: ฟังก์ชันแปลงค่าเป็นข้อความที่แสดง (เช่น ชื่อโครงการ → Ref.code)
  const el = $(id); if (!el) return;
  if (!MS[id]) {
    MS[id] = {};
    el.addEventListener('click', e => {
      if (e.target.closest('.ms-btn')) { document.querySelectorAll('.ms.open').forEach(x => { if (x !== el) x.classList.remove('open'); }); el.classList.toggle('open'); return; }
      if (e.target.closest('.ms-clear')) { MS[id].sel.length = 0; msRender(id); renderWorkLog(); }
    });
    el.addEventListener('change', e => {
      const cb = e.target.closest('input[type=checkbox]'); if (!cb) return;
      const v = MS[id].items[+cb.dataset.i], a = MS[id].sel, k = a.indexOf(v);
      if (cb.checked && k < 0) a.push(v); else if (!cb.checked && k >= 0) a.splice(k, 1);
      msRender(id); renderWorkLog();
    });
  }
  MS[id].items = items; MS[id].sel = selArr; MS[id].lab = lab || (v => v);
  selArr.splice(0, selArr.length, ...selArr.filter(v => items.includes(v)));
  msRender(id);
}
function msRender(id) {
  const m = MS[id], el = $(id), sel = m.sel;
  const txt = !sel.length ? 'ทั้งหมด' : sel.length === 1 ? m.lab(sel[0]) : `เลือก ${sel.length} รายการ`;
  el.innerHTML = `<button type="button" class="ms-btn${sel.length?' has':''}"><span>${esc(txt)}</span><i>▾</i></button>
    <div class="ms-panel"><div class="ms-head"><span>เลือกได้หลายรายการ</span><a class="ms-clear">ล้าง</a></div>
    ${m.items.map((v,i)=>`<label class="ms-opt"><input type="checkbox" data-i="${i}"${sel.includes(v)?' checked':''}><span title="${esc(v)}">${esc(m.lab(v))}</span></label>`).join('') || '<div class="ms-empty">ไม่มีรายการ</div>'}</div>`;
}
document.addEventListener('click', e => { if (!e.target.closest('.ms')) document.querySelectorAll('.ms.open').forEach(x => x.classList.remove('open')); });
function refreshTypeFilter()  { msSet('f-type',   typesList(), fType); }
function refreshOwnerFilter() { msSet('f-ownerf', uniq([...(options.owner||[]), ...records.map(r=>r.owner)]), fOwner); }
function filtered() {
  return records.filter(r => {
    if (srch   && !woHit(JSON.stringify(r) + ' ' + cmProj(r.project), srch)) return false;
    if (fType.length  && !fType.includes(r.typeOfWork))      return false;
    if (fStat.length  && !fStat.includes(r.status))          return false;
    if (fPrio.length  && !fPrio.includes(r.priority))        return false;
    if (fOwner.length && !fOwner.includes(r.owner))          return false;
    if (fProject.length && !fProject.includes(r.project))    return false;
    if (fSla.length   && !fSla.includes(slaEffective(r)))    return false;
    const end = r.finish || r.date;                                   // ช่วงวันที่: งานที่คาบเกี่ยวช่วงที่เลือก
    if (fFrom && end && end < fFrom) return false;
    if (fTo   && r.date && r.date > fTo) return false;
    return true;
  });
}
function refreshProjectFilter() {
  if (!$('f-projectf')) return;
  const seen = new Set(), names = [];
  (pjRecords||[]).forEach(p => { if (p.name && !seen.has(p.name)) { seen.add(p.name); names.push(p.name); } });
  (options.project||[]).forEach(n => { if (n && !seen.has(n)) { seen.add(n); names.push(n); } });
  names.sort((a, b) => cmProj(a).localeCompare(cmProj(b), 'th'));
  msSet('f-projectf', names, fProject, cmProj);   // v1.39: แสดงเป็น Ref.code (ERP)
}
function msInitAll() {
  msSet('f-stat', ['เสร็จแล้ว','กำลังดำเนินการ','รอดำเนินการ'], fStat);
  msSet('f-prio', ['High','Medium','Low'], fPrio);
  msSet('f-sla',  SLA_MANUAL, fSla);
  refreshTypeFilter(); refreshOwnerFilter(); refreshProjectFilter();
}
function renderWlDash(rows) {
  const n = st => rows.filter(r => r.status === st).length;
  const total = rows.length, done = n('เสร็จแล้ว'), inprog = n('กำลังดำเนินการ'), pend = n('รอดำเนินการ');
  $('wl-k-total').textContent  = total;
  $('wl-k-done').textContent   = done;
  $('wl-k-inprog').textContent = inprog;
  $('wl-k-pend').textContent   = pend;
  $('wl-k-done-sub').textContent   = pct(done, total)   + '% ของงานที่แสดง';
  $('wl-k-inprog-sub').textContent = pct(inprog, total) + '% ของงานที่แสดง';
  $('wl-k-pend-sub').textContent   = pct(pend, total)   + '% ของงานที่แสดง';
  const sl = rows.map(slaEffective);
  const met = sl.filter(x => x === SLA_MET).length, br = sl.filter(x => x === SLA_BREACH).length, run = sl.filter(x => x === SLA_RUN).length;
  const measured = met + br;                       // งานที่ตัดสินผล SLA ได้แล้ว
  const v = measured ? Math.round(met / measured * 100) : null;
  $('wl-k-sla').textContent = v == null ? '–' : v + '%';
  $('wl-k-sla-sub').textContent = `ทันกำหนด ${met} · เกิน ${br} · อยู่ในกำหนด ${run}`;
  const card = $('wl-k-sla-card');
  card.classList.remove('blue', 'amber', 'danger', 'moss');
  card.classList.add(v == null ? 'gray' : v >= 90 ? 'moss' : v >= 70 ? 'amber' : 'danger');
  if (v == null) card.classList.add('gray'); else card.classList.remove('gray');
}
function clearWlFilters() {
  srch = fFrom = fTo = '';
  [fType,fStat,fPrio,fOwner,fProject,fSla].forEach(a => { a.length = 0; });
  $('srch').value = ''; $('wl-from').value = ''; $('wl-to').value = '';
  msInitAll(); renderWorkLog();
}
function clearPpmSynced() {
  const n = records.filter(r => r.ppmPid != null).length;
  if (!n) return;
  if (!confirm(`ลบ ${n} รายการที่เคยถูกดึงมาจาก Plan PM&AN อัตโนมัติ?\n(รายการที่คุณเพิ่มเองไม่ถูกลบ • ข้อมูลใน Plan PM&AN ไม่เปลี่ยน)`)) return;
  records = records.filter(r => r.ppmPid == null); save(); renderWorkLog();
}
// คลิกที่แถว = เปิดแก้ไข (ยกเว้นคลิกปุ่ม/ลิงก์ในแถว, ลากเลือกข้อความ หรือสิทธิ์ดูอย่างเดียว)
function rowEdit(e, src, id) {
  if (e.target.closest('button, a, input, select, label, summary')) return;
  if (String(window.getSelection && getSelection()).trim()) return;
  if (document.body.dataset.role === 'viewer') return;
  if (src === 'ppm') openEditPpm(id); else openEdit(id);
}
function renderWorkLog() {
  const rows = filtered();
  $('btn-clear-ppm').style.display = records.some(r => r.ppmPid != null) ? '' : 'none';
  renderWlDash(rows);
  $('wl-count').textContent = rows.length + ' รายการ';
  $('wl-tbody').innerHTML = rows.length ? rows.map((r,i) => `
    <tr class="row-click" onclick="rowEdit(event,'rec',${r.id})" title="คลิกเพื่อแก้ไข">
      <td style="white-space:nowrap;text-align:center">${r.received?esc(r.received):'<span style=\"color:#ccc\">-</span>'}</td>
      <td style="white-space:nowrap">${woCell(r.workOrder)}</td>
      <td style="white-space:nowrap;text-align:center">${r.date||'-'}</td>
      <td style="white-space:nowrap;text-align:center">${r.finish||'<span style=\"color:#ccc\">-</span>'}</td>
      <td style="white-space:nowrap;text-align:center">${hasNum(r.slaHours)?(slaActualH(r)!=null?slaActualH(r)+' / ':'')+(+r.slaHours)+' H':(r.slaDue?esc(r.slaDue):'<span style=\"color:#ccc\">-</span>')}</td>
      <td class="wl-strong" title="${esc(r.project)}">${esc(cmProj(r.project))}</td>
      <td class="wl-strong">${esc(r.owner)}</td>
      <td>${typeChip(r.typeOfWork)}</td>
      <td style="max-width:190px;font-size:11px">${jdCell(r.jobDescriptions)}</td>
      <td style="min-width:340px;max-width:460px;font-size:11px">${detailCell(r.details, r.detailLog)}</td>
      <td class="wl-strong" style="white-space:nowrap">${opsBr(r)}</td>
      <td style="text-align:center">${daysPassed(r)}</td>
      <td>${prioBadge(r.priority)}</td>
      <td>${statBadge(r.status)}</td>
      <td>${slaBadge(r)}</td>
      <td>${reportBadge(r.report)}</td>
      <td>
        <button class="btn-edit" onclick="openEdit(${r.id})">✏️</button>
        <button class="btn-del"  onclick="del(${r.id})">🗑️</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="17" class="empty">ไม่พบรายการ</td></tr>';
}

// ── Daily ─────────────────────────────────────────────────────
function renderDaily() {
  const d = $('daily-date').value;
  const rs = records.filter(r => r.date === d);
  $('d-total').textContent  = rs.length;
  $('d-done').textContent   = rs.filter(r=>r.status==='เสร็จแล้ว').length;
  $('d-inprog').textContent = rs.filter(r=>r.status==='กำลังดำเนินการ').length;
  $('d-tbody').innerHTML = rs.length ? rs.map(r => `
    <tr>
      <td>${r.finish||'-'}</td><td title="${esc(r.project)}">${esc(cmProj(r.project))}</td><td>${esc(r.owner)}</td><td>${typeChip(r.typeOfWork)}</td>
      <td style="font-size:11px">${jdCell(r.jobDescriptions)}</td>
      <td style="font-size:11px">${detailCell(r.details, r.detailLog)}</td><td style="white-space:nowrap">${opsBr(r)}</td>
      <td style="text-align:center">${daysPassed(r)}</td>
      <td>${prioBadge(r.priority)}</td><td>${statBadge(r.status)}</td><td>${reportBadge(r.report)}</td>
    </tr>`).join('') : `<tr><td colspan="11" class="empty">ไม่มีรายการสำหรับ ${d}</td></tr>`;
}

// ── Summary (dynamic per-type, with completion %) ─────────────
function renderSummary(theadId, tbodyId, colLabel, groups) {
  const types = typesList();
  let h = `<tr><th>${colLabel}</th>`;
  types.forEach(t => h += `<th style="border-bottom:3px solid ${typeColor(t)}">${esc(t)}<div class="th-sub">งาน • %สำเร็จ</div></th>`);
  h += '<th>รวมงาน</th><th>เสร็จแล้ว</th><th>% สำเร็จรวม</th></tr>';
  $(theadId).innerHTML = h;

  const tot = {}; types.forEach(t=>tot[t]={n:0,d:0});
  let gT=0, gD=0;
  let body = groups.map(g => {
    let rt=0, rd=0, cells='';
    types.forEach(t => {
      const tr = g.recs.filter(r=>r.typeOfWork===t);
      const n = tr.length, dn = tr.filter(r=>r.status==='เสร็จแล้ว').length;
      tot[t].n+=n; tot[t].d+=dn; rt+=n; rd+=dn;
      cells += n ? `<td><b>${n}</b><div class="mini">${pct(dn,n)}%</div></td>`
                 : `<td><span style="color:#ccc">-</span></td>`;
    });
    gT+=rt; gD+=rd;
    return `<tr${rt===0?' style="opacity:.4"':''}><td><b>${esc(g.label)}</b></td>${cells}<td><b>${rt}</b></td><td>${rd}</td><td>${rt?progBar(pct(rd,rt)):'-'}</td></tr>`;
  }).join('');

  let trow = `<td>รวมทั้งหมด</td>`;
  types.forEach(t => trow += `<td><b>${tot[t].n}</b>${tot[t].n?`<div class="mini">${pct(tot[t].d,tot[t].n)}%</div>`:''}</td>`);
  trow += `<td><b>${gT}</b></td><td><b>${gD}</b></td><td>${gT?progBar(pct(gD,gT)):'-'}</td>`;
  body += `<tr style="background:#d6e5dc;font-weight:700">${trow}</tr>`;
  $(tbodyId).innerHTML = body;
}
function renderWeekly() {
  const weeks = [...new Set(records.map(wOf))].sort((a,b)=>a-b);
  if (!weeks.length) { $('wk-thead').innerHTML=''; $('wk-tbody').innerHTML='<tr><td class="empty">ยังไม่มีข้อมูล</td></tr>'; return; }
  renderSummary('wk-thead','wk-tbody','สัปดาห์ที่', weeks.map(w=>({label:'สัปดาห์ที่ '+w, recs:records.filter(r=>wOf(r)===w)})));
}
function renderMonthly() {
  renderSummary('mo-thead','mo-tbody','เดือน', Array.from({length:12},(_,i)=>({label:MONTHS[i+1], recs:records.filter(r=>mOf(r)===i+1)})));
}
function renderAnnual() {
  const years = [...new Set(records.map(yOf))].sort();
  if (!years.length) { $('yr-thead').innerHTML=''; $('yr-tbody').innerHTML='<tr><td class="empty">ยังไม่มีข้อมูล</td></tr>'; return; }
  renderSummary('yr-thead','yr-tbody','ปี', years.map(y=>({label:String(y), recs:records.filter(r=>yOf(r)===y)})));
}

// ── Custom option dropdowns (add + delete) ────────────────────
function fillSelect(id, list, cur) {
  const el = $(id);
  const vals = [...list];
  if (cur && !vals.includes(cur)) vals.unshift(cur);
  el.innerHTML = vals.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)}</option>`).join('');
}
function ownerList() { return uniq([...(options.owner||[]), ...(pjRecords||[]).map(p=>p.owner), ...records.map(r=>r.owner)]); }
function fillOwnerSelect(cur) {
  const list = ownerList(); if (cur && !list.includes(cur)) list.unshift(cur);
  $('f-owner').innerHTML = '<option value="">— เลือก Owner —</option>' + list.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)}</option>`).join('');
}
// แสดงโครงการเป็น Ref.code (ERP) + Project code (OM) เช่น "Ryobi · 2024OM-RYOBI" (ไม่มีรหัส → ใช้ชื่อ) — ค่าที่บันทึกยังเป็นชื่อโครงการ
function pjCodes(name) { const p = (pjRecords || []).find(x => x.name === name); return p ? [p.refErp, p.codeOm].map(x => String(x || '').trim()).filter(Boolean) : []; }
function pjOptLabel(name) { const c = pjCodes(name); return c.length ? c.join(' · ') : name; }
// ── Drop-down Project: Ref.code (ERP) และ Project code (OM) แยกเป็นคนละบรรทัด เลือกอันไหนแสดงอันนั้น ──
// <select> เดิมยังเก็บค่า (ชื่อโครงการ) และยิง onchange • ชื่อที่เลือกเก็บใน select.dataset.as = 'ref' | 'code' | 'name' แล้วบันทึกเป็น projectAs
// ── ชื่อโครงการให้ตรงกับ Project list OM: RYOBI / Ryobi / 2024OM-RYOBI → ชื่อโครงการเดียวกัน (แสดงเป็น Project code / Ref.code ตามแท็บ) ──
const pjKey = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
// v1.25: จับคู่ชื่อแบบยืดหยุ่น — ตัดหมายเหตุท้ายชื่อ เช่น "(เลื่อนไปเดือน Jul)", "AN1/5" • เทียบโดยไม่สนช่องว่าง/ขีด/ตัวพิมพ์
// กับชื่อโครงการ, ชื่อย่อ (ตัด "O&M Services-" และ "(xxx kW)"), Project code (ตัด 2024OM-), Ref.code, ชื่อ ERP • ชื่อสั้นที่ขึ้นต้นตรงกับโครงการเดียว (≥ 4 ตัว)
// • ชื่อที่จับคู่เองไม่ได้ → ผู้ใช้เลือกใน 🔗 จับคู่ชื่อโครงการ (เก็บใน options.pjAlias)
const pjNk = s => String(s || '').toLowerCase().replace(/[^a-z0-9ก-๙]/g, '');
const pjShort = n => String(n || '').replace(/^.*?o&m\s*services?\s*(\(?renew\)?)?\s*-?\s*/i, '').replace(/\([^)]*?(kw|kwp|kwdc)[^)]*\)/ig, '').replace(/-?\s*mdg.*$/i, '');
function pjSplitNote(raw) {
  const notes = []; let t = String(raw || '');
  t = t.replace(/\s*\(([^)]*)\)\s*/g, (m, x) => { if (x.trim()) notes.push(x.trim()); return ' '; });
  t = t.replace(/\s+(AN|QPM|PM)\s*\d+\s*\/\s*\d+\s*$/i, m => { notes.push(m.trim()); return ''; });
  t = t.replace(/\s+[ก-๙].*$/, m => { notes.push(m.trim()); return ''; });
  return { t: t.replace(/\s+/g, ' ').trim(), note: notes.join(' ') };
}
let pjIdx = null, pjIdxOf = null, pjIdxN = -1;
function pjCanon(name) {
  const n = pjKey(name); if (!n) return name;
  const list = pjRecords || [];
  if (list.some(p => p.name === name)) return name;
  const hit = list.find(p => pjKey(p.name) === n) || list.find(p => [p.codeOm, p.refErp, p.nameErp].some(x => x && pjKey(x) === n));
  if (hit) return hit.name;
  const k = pjNk(pjSplitNote(name).t); if (!k) return name;
  const al = typeof options !== 'undefined' && options && options.pjAlias ? options.pjAlias[k] : null;
  if (al && list.some(p => p.name === al)) return al;
  if (pjIdxOf !== list || pjIdxN !== list.length) {
    pjIdxOf = list; pjIdxN = list.length;
    pjIdx = list.map(p => ({ name: p.name, keys: [p.name, pjShort(p.name), p.codeOm, String(p.codeOm || '').replace(/^\d*OM(RE)?-?/i, ''), p.refErp, p.nameErp].map(pjNk).filter(x => x.length > 1) }));
  }
  let h = pjIdx.filter(x => x.keys.includes(k)); if (h.length === 1) return h[0].name;
  if (k.length >= 4) { h = pjIdx.filter(x => x.keys.some(y => y.startsWith(k))); if (h.length === 1) return h[0].name; }
  return name;
}
// ชื่อโครงการในงานที่ยังไม่ตรงกับ Project list OM → [ชื่อ, จำนวนงาน]
function pjUnmatched() {
  const names = new Set((pjRecords || []).map(p => p.name)), cnt = {};
  (ppmRecords || []).forEach(r => { if (r.plant && !names.has(r.plant)) cnt[r.plant] = (cnt[r.plant] || 0) + 1; });
  (records || []).forEach(r => { if (r.project && !names.has(r.project)) cnt[r.project] = (cnt[r.project] || 0) + 1; });
  return Object.entries(cnt).sort((a, b) => a[0].localeCompare(b[0], 'th'));
}
function pjMatchBadge() {
  const n = typeof cpCanEdit === 'function' && cpCanEdit() ? pjUnmatched().length : 0;
  document.querySelectorAll('.pj-mt').forEach(b => { b.style.display = n ? '' : 'none'; const s = b.querySelector('.pj-mt-n'); if (s) s.textContent = n; });
}
// เปลี่ยนชื่อ Owner (v1.28) — เก็บใน options.ownerAlias (ข้อมูลในระบบ ไม่อยู่ในโค้ด) • ชื่อที่มีชื่อบริษัทชุดเดียวกัน (ลำดับ/เครื่องหมายต่างกัน) ถือเป็น Owner เดียวกัน
function ownerNk(s) { return String(s ?? '').split(/[\/,&+]|\band\b/i).map(x => x.toUpperCase().replace(/[^A-Z0-9฀-๿]/g, '')).filter(Boolean).sort().join('|'); }
function ownerCanon(o) { if (!o) return o; const a = (options.ownerAlias || {})[ownerNk(o)]; return a || o; }
function ownerAll() { return uniq([...(options.owner || []), ...(options.pjOwner || []), ...(options.ppmOwner || []), ...(records || []).map(r => r.owner), ...(pjRecords || []).map(p => p.owner), ...(ppmRecords || []).map(r => r.owner)]).filter(Boolean).sort((a, b) => a.localeCompare(b, 'th')); }
function ownerRenOpen() {
  const cnt = o => (records || []).filter(r => r.owner === o).length + (pjRecords || []).filter(p => p.owner === o).length + (ppmRecords || []).filter(r => r.owner === o).length;
  const all = ownerAll();
  $('own-from').innerHTML = '<option value="">— เลือก Owner —</option>' + all.map(o => `<option value="${esc(o)}">${esc(o)} (${cnt(o)})</option>`).join('');
  $('own-list').innerHTML = all.map(o => `<option value="${esc(o)}">`).join('');
  $('own-to').value = ''; $('own-modal').classList.add('open');
}
function ownerRenSave() {
  const from = $('own-from').value, to = $('own-to').value.replace(/\s+/g, ' ').trim();
  if (!from || !to) { toast('เลือก Owner และพิมพ์ชื่อใหม่'); return; }
  $('own-modal').classList.remove('open'); if (from === to) return;
  options.ownerAlias = options.ownerAlias || {};
  Object.keys(options.ownerAlias).forEach(k => { if (options.ownerAlias[k] === from) options.ownerAlias[k] = to; });
  options.ownerAlias[ownerNk(from)] = to; options.ownerAlias[ownerNk(to)] = to;
  saveOpts();
  dataUnify(); if (typeof planpmInit === 'function') planpmInit(); renderCur();
}
function pjMatchOpen() {
  const list = pjUnmatched(), pj = (pjRecords || []).slice().sort((a, b) => pjOptLabel(a.name).localeCompare(pjOptLabel(b.name), 'th'));
  const opts = '<option value="">— ยังไม่จับคู่ —</option>' + pj.map(p => `<option value="${esc(p.name)}">${esc(pjOptLabel(p.name))}${pjOptLabel(p.name) !== p.name ? ' — ' + esc(p.name) : ''}</option>`).join('');
  $('pjm-rows').innerHTML = list.length ? list.map(([n, c]) => `<tr><td>${esc(n)}</td><td class="c">${c}</td><td><select class="filter-sel pjm-sel" data-n="${esc(n)}" style="width:100%">${opts}</select></td></tr>`).join('')
    : '<tr><td colspan="3" class="empty">ชื่อโครงการทุกงานตรงกับ Project list OM แล้ว</td></tr>';
  $('pjm-modal').classList.add('open');
}
function pjMatchSave() {
  const sel = [...document.querySelectorAll('.pjm-sel')].filter(s => s.value);
  $('pjm-modal').classList.remove('open'); if (!sel.length) return;
  options.pjAlias = options.pjAlias || {};
  sel.forEach(s => { const k = pjNk(pjSplitNote(s.dataset.n).t); if (k) options.pjAlias[k] = s.value; });
  saveOpts();
  dataUnify(); if (typeof planpmInit === 'function') planpmInit(); renderCur();
}
// ปรับข้อมูลเดิม: ชื่อโครงการเป็นชื่อเดียวกับ Project list OM และตัดชื่อซ้ำท้ายเลข Work Order — เฉพาะผู้มีสิทธิ์แก้ไข
// ชื่อ Activity มาตรฐาน (v1.20): Cleaning → Inspection & Cleaning • IV Test → V-I Test • Thermo Scan → Thermography
const ACT_REN = [[/^cleaning$/i, 'Inspection & Cleaning'], [/^(i\s*-?\s*v|v\s*-?\s*i)\s*-?\s*test$/i, 'V-I Test'], [/^thermo\s*-?\s*scan(ning)?$/i, 'Thermography'], [/^insulation\s*cable\s*(ac|dc)$/i, m => 'Insulation Cable ' + m[1].toUpperCase()]];
function actCanon(a) {
  const s = String(a ?? '').replace(/\s+/g, ' ').trim(); if (!s) return s;
  for (const [re, to] of ACT_REN) { const m = s.match(re); if (m) return typeof to === 'function' ? to(m) : to; }
  return s;
}
function dataUnify() {
  if (typeof cpCanEdit === 'function' && !cpCanEdit()) return;
  let nP = 0, nW = 0, nA = 0;
  const moved = new Set();   // งานที่ชื่อโครงการเพิ่งถูกแก้ → รวมกับรอบแผนที่ตรงกัน (v1.25)
  (ppmRecords || []).forEach(r => {
    const c = pjCanon(r.plant); if (c !== r.plant) { const { note } = pjSplitNote(r.plant); if (note && !String(r.remark || '').includes(note)) r.remark = [r.remark, note].filter(Boolean).join(' • '); r.plant = c; nP++; moved.add(r.pid); }
    const w = woDedupe(r.workOrder); if (w !== r.workOrder) { r.workOrder = w; nW++; }
    const a = actCanon(r.activity); if (a !== r.activity) { r.activity = a; nA++; }
    if (r.pmKey) { const k = String(r.pmKey).split('|'); if (k.length >= 5) { k[0] = r.plant; k[3] = actCanon(k[3]); const nk = k.join('|'); if (nk !== r.pmKey) { r.pmKey = nk; nA++; } } }
  });
  const nM = typeof pvMergeWeb === 'function' ? pvMergeWeb(moved) : 0;
  const dd = typeof pvDedupe === 'function' ? pvDedupe() : { del: 0, rn: 0 };
  let rP = 0, rW = 0;
  (records || []).forEach(r => { const c = pjCanon(r.project); if (c !== r.project) { r.project = c; rP++; } const w = woDedupe(r.workOrder); if (w !== r.workOrder) { r.workOrder = w; rW++; } });
  let oC = false;
  ['project', 'ppmProject', 'ppmActivity'].forEach(k => { if (!Array.isArray(options[k])) return; const seen = new Set(), v = options[k].map(k === 'ppmActivity' ? actCanon : pjCanon).filter(x => { const l = String(x).toLowerCase(); if (!x || seen.has(l)) return false; seen.add(l); return true; }); if (v.length !== options[k].length || v.some((x, i) => x !== options[k][i])) { options[k] = v; oC = true; } });
  let nO = 0, pO = 0, cO = 0;   // Owner (v1.28)
  (ppmRecords || []).forEach(r => { const o = ownerCanon(r.owner); if (o !== r.owner) { r.owner = o; nO++; } });
  (pjRecords || []).forEach(p => { const o = ownerCanon(p.owner); if (o !== p.owner) { p.owner = o; pO++; } });
  (records || []).forEach(r => { const o = ownerCanon(r.owner); if (o !== r.owner) { r.owner = o; cO++; } });
  ['owner', 'pjOwner', 'ppmOwner'].forEach(k => { if (!Array.isArray(options[k])) return; const v = uniq(options[k].map(ownerCanon)); if (v.length !== options[k].length || v.some((x, i) => x !== options[k][i])) { options[k] = v; oC = true; } });
  if (pO) pjSave();
  if (nP || nW || nA || dd.del || dd.rn || nM || nO) ppmSaveStore();
  if (rP || rW || cO) save();
  if (oC) saveOpts();
  const msg = [nO + pO + cO && `Owner ${nO + pO + cO} รายการ`, nP + rP && `ชื่อโครงการ ${nP + rP} งาน`, nM && `รวมงานเดิมเข้ากับรอบแผน ${nM} งาน`, nW + rW && `ตัดชื่อซ้ำในเลข Work Order ${nW + rW} งาน`, nA && `ชื่อ Activity ${nA} งาน`, dd.del && `รวมงานซ้ำ ${dd.del} งาน`, dd.rn && `เรียง Round ใหม่ ${dd.rn} งาน`].filter(Boolean);
  if (msg.length) toast('ปรับข้อมูลให้ตรงกัน: ' + msg.join(' • '));
}

function pjLabelAs(name, as) {
  name = pjCanon(name);
  const p = (pjRecords || []).find(x => x.name === name), ref = p ? String(p.refErp || '').trim() : '', code = p ? String(p.codeOm || '').trim() : '';
  if (as === 'ref' && ref) return ref;
  if (as === 'code' && code) return code;
  if (as === 'name') return name;
  return ref || code || name;
}
function pjPickerInit(id) {
  const sel = $(id); if (!sel || sel.dataset.pk) return;
  sel.dataset.pk = '1'; sel.classList.add('pk-hidden');
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pk-btn'; btn.id = id + '-pk';
  sel.after(btn);
  btn.addEventListener('click', e => { e.stopPropagation(); if ($('pk-panel') && $('pk-panel').dataset.for === id) pjPickerClose(); else pjPickerOpen(id); });
  new MutationObserver(() => pjPickerLabel(id)).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  sel.addEventListener('change', () => pjPickerLabel(id));
  pjPickerLabel(id);
}
function pjPickerLabel(id) {
  const sel = $(id), btn = $(id + '-pk'); if (!sel || !btn) return;
  btn.disabled = sel.disabled; const v = sel.value;
  pjInfoRender(id);
  if (!v) { btn.innerHTML = '<span class="pk-ph">— เลือก Project —</span>'; btn.title = ''; return; }
  btn.innerHTML = `<span class="pk-a">${esc(pjLabelAs(v, PJ_MODE[id] || sel.dataset.as))}</span>`; btn.title = v;
}
function pjPickerOpen(id) {
  pjPickerClose();
  const sel = $(id), btn = $(id + '-pk'), r = btn.getBoundingClientRect();
  const pan = document.createElement('div'); pan.className = 'pk-panel'; pan.id = 'pk-panel'; pan.dataset.for = id;
  pan.innerHTML = '<input type="text" class="pk-q" placeholder="🔍 ค้นหา Ref.code / Project code / ชื่อโครงการ"><div class="pk-list"></div>';
  document.body.appendChild(pan);
  const w = Math.max(r.width, 280), h = 340, below = window.innerHeight - r.bottom > h || r.top < h;
  Object.assign(pan.style, { left: Math.min(r.left, window.innerWidth - w - 8) + 'px', width: w + 'px', top: below ? (r.bottom + 4) + 'px' : '', bottom: below ? '' : (window.innerHeight - r.top + 4) + 'px' });
  // แต่ละโครงการ → บรรทัด Ref.code และบรรทัด Project code (ไม่มีรหัส → ชื่อโครงการ)
  const opts = [];
  [...sel.options].filter(o => o.value).forEach(o => {
    const p = (pjRecords || []).find(x => x.name === o.value), ref = p ? String(p.refErp || '').trim() : '', code = p ? String(p.codeOm || '').trim() : '';
    const mode = PJ_MODE[id];
    if (mode) { opts.push({ v: o.value, as: mode, t: pjLabelAs(o.value, mode), tag: '' }); return; }
    if (ref) opts.push({ v: o.value, as: 'ref', t: ref, tag: 'ERP' });
    if (code) opts.push({ v: o.value, as: 'code', t: code, tag: 'OM' });
    if (!ref && !code) opts.push({ v: o.value, as: 'name', t: o.value, tag: '' });
  });
  opts.forEach(o => { o.key = (o.t + ' ' + o.v).toLowerCase(); });
  const curAs = sel.value ? (PJ_MODE[id] || sel.dataset.as || (pjLabelAs(sel.value) === pjLabelAs(sel.value, 'ref') ? 'ref' : 'code')) : '';
  const list = pan.querySelector('.pk-list'), q = pan.querySelector('.pk-q');
  const render = () => {
    const s = q.value.trim().toLowerCase(), hit = opts.filter(o => !s || o.key.includes(s));
    list.innerHTML = `<div class="pk-opt pk-none" data-v="" data-as="">— ไม่ระบุ —</div>` + (hit.length ? hit.map(o => `<div class="pk-opt${o.v === sel.value && (o.as === curAs || o.as === 'name' || PJ_MODE[id]) ? ' on' : ''}" data-v="${esc(o.v)}" data-as="${o.as}" title="${esc(o.v)}"><span class="pk-a">${esc(o.t)}</span>${o.tag ? `<span class="pk-tag">${o.tag}</span>` : ''}</div>`).join('') : '<div class="pk-empty">ไม่พบโครงการ</div>');
  };
  const pick = (v, as) => { sel.dataset.as = v ? as : ''; sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); pjPickerClose(); btn.focus(); };
  list.addEventListener('click', e => { const o = e.target.closest('.pk-opt'); if (o) pick(o.dataset.v, o.dataset.as); });
  q.addEventListener('input', render);
  q.addEventListener('keydown', e => { if (e.key === 'Escape') { pjPickerClose(); btn.focus(); } if (e.key === 'Enter') { e.preventDefault(); const o = list.querySelector('.pk-opt:not(.pk-none)'); if (o) pick(o.dataset.v, o.dataset.as); } });
  render(); q.focus();
  const on = list.querySelector('.pk-opt.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function pjPickerClose() { const p = $('pk-panel'); if (p) p.remove(); }
document.addEventListener('click', e => { if (!e.target.closest('#pk-panel')) pjPickerClose(); });
document.addEventListener('scroll', e => { if (!(e.target.closest && e.target.closest('#pk-panel'))) pjPickerClose(); }, true);
window.addEventListener('resize', pjPickerClose);
// Corrective maintenance แสดงโครงการเป็น Ref.code (ERP) • Plan PM & AN แสดงเป็น Project code (OM) (ไม่มีรหัส → ชื่อโครงการ)
const PJ_MODE = { 'f-project': 'ref', 'pp-plant': 'code' }, PJ_INFO = { 'f-project': 'f-projinfo', 'pp-plant': 'pp-projinfo' };
const cmProj = name => pjLabelAs(name, 'ref'), pmProj = name => pjLabelAs(name, 'code');
// GPS + ติดต่อ ของโครงการที่เลือก (อ่านอย่างเดียว จาก Project list OM)
function pjInfoRender(id) {
  const box = $(PJ_INFO[id]); if (!box) return;
  const p = (pjRecords || []).find(x => x.name === $(id).value);
  if (!p) { box.innerHTML = ''; box.style.display = 'none'; return; }
  const gps = String(p.gps || '').trim(), phones = p.phones || [], emails = p.emails || [];
  const mapUrl = gps ? (/^https?:\/\//i.test(gps) ? gps : 'https://www.google.com/maps?q=' + encodeURIComponent(gps)) : '';
  const copyAll = [p.name, gps && 'GPS: ' + gps, ...phones, ...emails].filter(Boolean).join('\n');
  box.style.display = '';
  box.innerHTML = `<div class="pji-h">📍 ข้อมูลจาก Project list OM <button type="button" class="btn-mini" data-copy="${esc(copyAll)}" onclick="copyShare(this.dataset.copy)" title="คัดลอกทั้งหมดส่งต่อ">📋 คัดลอกทั้งหมด</button></div>
    <div class="pji-grid"><div><label>GPS (พิกัด / ลิงก์แผนที่)</label>${gps ? `<div class="pji-v"><span>${esc(gps)}</span> <button type="button" class="btn-mini" data-copy="${esc(gps)}" onclick="copyShare(this.dataset.copy)">📋</button> <a class="btn-mini" href="${esc(mapUrl)}" target="_blank" rel="noopener">🗺️ แผนที่</a></div>` : '<div class="pji-none">ยังไม่มีพิกัด</div>'}</div>
    <div><label>☎ ติดต่อ</label>${phones.length || emails.length ? `<div class="pji-v">${phones.map(x => `<span class="phone-chip">☎ ${esc(x)}</span>`).join('')}${emails.map(x => `<a class="phone-chip" href="mailto:${esc(x)}">✉ ${esc(x)}</a>`).join('')}</div>` : '<div class="pji-none">ยังไม่มีข้อมูลติดต่อ</div>'}</div></div>`;
}
document.addEventListener('DOMContentLoaded', () => { pjPickerInit('f-project'); pjPickerInit('pp-plant'); });
function fillProjectSelect(cur) {
  const ow = $('f-owner').value, seen = new Set(), names = [];
  const add = n => { if (n && !seen.has(n)) { seen.add(n); names.push(n); } };
  const all = () => { (pjRecords||[]).forEach(p => add(p.name)); (options.project||[]).forEach(add); };
  if (ow) {                                   // เฉพาะ Project ของ Owner นี้ (จาก Project list OM + ประวัติบันทึกงาน)
    (pjRecords||[]).filter(p => p.owner === ow).forEach(p => add(p.name));
    records.filter(r => r.owner === ow).forEach(r => add(r.project));
    if (!names.length) all();                 // ไม่พบความเชื่อมโยง → แสดงทั้งหมด ไม่ให้ฟอร์มค้าง
  } else all();
  if (cur && !seen.has(cur)) names.unshift(cur);
  $('f-project').innerHTML = '<option value="">— เลือก Project —</option>' +
    names.map(n=>`<option value="${esc(n)}"${n===cur?' selected':''}>${esc(pjOptLabel(n))}</option>`).join('');
}
function buildSelects(rec) {
  $('f-project').dataset.as = (rec && rec.projectAs) || '';   // แสดง Ref.code หรือ Project code ตามที่เลือกไว้
  fillSelect('f-worktype', options.typeOfWork, rec ? rec.typeOfWork : (options.typeOfWork[0]||''));
  fillOwnerSelect(rec ? rec.owner : '');
  fillProjectSelect(rec ? rec.project : '');
  opsInit('f-ops', rec ? opsOf(rec) : []);
  fillSelect('f-priority', options.priority,   rec ? rec.priority   : 'Medium');
  fillSelect('f-status',   options.status,     rec ? rec.status     : 'เสร็จแล้ว');
  fillSelect('f-report',   options.report,     rec ? rec.report     : 'ยังไม่จัดทำ');

  // Job Description — single dropdown (blank allowed)
  const jdcur = rec ? ((rec.jobDescriptions && rec.jobDescriptions[0]) || '') : '';
  $('f-jobdesc').innerHTML = '<option value="">— ไม่ระบุ —</option>' +
    options.jobDescriptions.map(v=>`<option value="${esc(v)}"${v===jdcur?' selected':''}>${esc(v)}</option>`).join('');
}
function addOpt(field, label, selId) {
  const val = (prompt(`➕ เพิ่ม${label}ใหม่:`)||'').trim();
  if (!val) return;
  if (!Array.isArray(options[field])) options[field] = [];
  if (!options[field].includes(val)) { options[field].push(val); saveOpts(); }
  if (selId==='f-project') fillProjectSelect(val);
  else if (selId==='f-owner') { fillOwnerSelect(val); fillProjectSelect($('f-project').value); }
  else if (selId==='pp-owner') { fillPpmOwner(val); fillPpmProject($('pp-plant').value); }
  else if (selId==='pp-plant') fillPpmProject(val);
  else if (PPM_ROW_SEL.test(selId)) ppmRefreshField(field, selId, val);
  else fillSelect(selId, options[field], val);
  if (field==='typeOfWork') refreshTypeFilter();
  if (field==='owner') refreshOwnerFilter();
}
function delOpt(field, label, selId) {
  const val = $(selId).value;
  if (!val) return;
  if (!confirm(`ลบ "${val}" ออกจากรายการ ${label}?\n(รายการงานเดิมที่ใช้ค่านี้จะยังคงอยู่)`)) return;
  options[field] = (options[field]||[]).filter(x=>x!==val);
  saveOpts();
  if (selId==='f-project') fillProjectSelect('');
  else if (selId==='f-owner') { fillOwnerSelect(''); fillProjectSelect(''); }
  else if (selId==='pp-owner') { fillPpmOwner(''); fillPpmProject(''); }
  else if (selId==='pp-plant') fillPpmProject('');
  else if (PPM_ROW_SEL.test(selId)) ppmRefreshField(field, selId, '');
  else fillSelect(selId, options[field], options[field][0]||'');
  if (field==='typeOfWork') refreshTypeFilter();
  if (field==='owner') refreshOwnerFilter();
}

// ── Multiple Job Description rows ─────────────────────────────
function addDetail(val='', meta) {
  if (typeof val !== 'string') val = '';
  const wrap = document.createElement('div');
  wrap.className = 'jd-row';
  wrap.dataset.orig = val; wrap.dataset.at = (meta && meta.at) || ''; wrap.dataset.by = (meta && meta.by) || '';
  const m = dlogTxt(meta);
  wrap.innerHTML = `
    <div class="dt-wrap"><textarea class="dt-input" rows="3" placeholder="รายละเอียดงาน...">${esc(val)}</textarea>
    <div class="dt-meta">${m ? `🕒 อัปเดตล่าสุด ${esc(m)}` : val ? '🕒 ไม่มีประวัติการอัปเดต (บันทึกก่อนมีระบบนี้)' : `✏️ ใหม่ — จะบันทึกวันที่และผู้อัปเดต (${esc(curUserName() || 'ไม่ระบุ')}) ตอนกดบันทึก`}</div></div>
    <button type="button" class="jd-remove" title="ลบ">🗑</button>`;
  wrap.querySelector('.jd-remove').onclick = () => wrap.remove();
  $('detail-container').appendChild(wrap);
}
function collectDetails() {
  return [...document.querySelectorAll('#detail-container .dt-input')].map(i=>i.value.trim()).filter(Boolean);
}
// คู่กับ collectDetails(): ข้อเดิมที่ไม่ได้แก้ → คงวันที่/ผู้อัปเดตเดิม, ข้อใหม่หรือแก้ข้อความ → ประทับเวลาปัจจุบัน + ผู้ใช้ที่ล็อกอิน
function collectDetailLog() {
  const now = new Date().toISOString(), me = curUserName();
  return [...document.querySelectorAll('#detail-container .jd-row')].filter(w => w.querySelector('.dt-input').value.trim())
    .map(w => w.dataset.orig && w.querySelector('.dt-input').value.trim() === w.dataset.orig.trim() ? { at: w.dataset.at, by: w.dataset.by } : { at: now, by: me });
}
// ชื่อผู้ใช้ที่ล็อกอิน: ชื่อที่แสดง (จัดการผู้ใช้) → ชื่อในรายชื่อพนักงานที่อีเมลตรงกัน → อีเมล
function curUserName() {
  const c = typeof CLOUD !== 'undefined' && CLOUD.user ? CLOUD : null; if (!c) return '';
  if (c.name) return c.name;
  const s = typeof staff !== 'undefined' && staff.find(x => x.email && x.email.toLowerCase() === String(c.user.email).toLowerCase());
  return s ? staffLabel(s) : c.user.email;
}

// ── CRUD ──────────────────────────────────────────────────────
function openAdd() {
  editId = null;
  $('modal-title').textContent = '➕ เพิ่มรายการงาน';
  $('rec-form').reset();
  buildSelects(null);
  $('f-start').value    = '';            // รับเรื่องไว้ก่อน ค่อยวางแผนวันเริ่มทีหลัง
  $('f-finish').value   = '';
  $('f-received').value = today();
  $('f-sla-h').value    = '';
  $('f-sla-act').value  = '';
  $('f-wo').value       = ''; $('f-wo').placeholder = woNext(today()) + '-รหัสงาน-รหัสโครงการ (อัตโนมัติ)';
  $('f-status').value   = 'เสร็จแล้ว';
  $('f-priority').value = 'Medium';
  $('f-report').value   = 'ยังไม่จัดทำ';
  $('detail-container').innerHTML = ''; addDetail();
  $('rec-modal').classList.add('open');
}
function openEdit(id) {
  const r = records.find(x=>x.id===id);
  if (!r) return;
  editId = id;
  $('modal-title').textContent = '✏️ แก้ไขรายการงาน';
  buildSelects(r);
  $('f-start').value    = r.date;
  $('f-finish').value   = r.finish || '';
  $('f-received').value = r.received || '';
  $('f-sla-h').value    = hasNum(r.slaHours)  ? r.slaHours  : '';
  $('f-sla-act').value  = hasNum(r.slaActual) ? r.slaActual : '';
  $('f-wo').value       = r.workOrder || ''; $('f-wo').placeholder = woNext(r.date || r.received) + '-รหัสงาน-รหัสโครงการ (อัตโนมัติ)';
  $('f-priority').value = r.priority;
  $('f-status').value   = r.status;
  $('f-report').value   = r.report || 'ยังไม่จัดทำ';
  $('detail-container').innerHTML = '';
  if (r.details && r.details.length) r.details.forEach((d, i) => addDetail(d, (r.detailLog || [])[i]));
  else addDetail();
  $('rec-modal').classList.add('open');
}
function closeModal()  { $('rec-modal').classList.remove('open'); }
function openBackup()  { $('bk-modal').classList.add('open'); }
function closeBackup() { $('bk-modal').classList.remove('open'); }

function saveRecord() {
  const date = $('f-start').value;
  const recv = $('f-received').value;
  if (!recv) { alert('กรุณาระบุ Received Date (วันที่ได้รับเรื่อง)'); $('f-received').focus(); return; }
  const tw = $('f-worktype').value, pj = $('f-project').value;
  const ow = $('f-owner').value,    ops = opsGet('f-ops'), op = ops.join(', ');
  opsRegister(ops);
  [['typeOfWork',tw],['project',pj],['owner',ow]].forEach(([f,v])=>{
    if (v && !options[f].includes(v)) options[f].push(v);
  });
  saveOpts(); refreshTypeFilter(); refreshOwnerFilter(); refreshProjectFilter();
  const isNew = !editId;
  const rec = {
    id:          editId || nextId++,
    workOrder:   woFor($('f-wo').value, date || recv, tw, pj, editId && (records.find(x => x.id === editId) || {}).ppmPid != null ? 'code' : 'ref'),
    date,
    finish:      $('f-finish').value,
    received:    $('f-received').value,
    project:     pj,
    projectAs:   pj ? 'ref' : '',
    owner:       ow,
    typeOfWork:  tw,
    jobDescriptions: $('f-jobdesc').value ? [$('f-jobdesc').value] : [],
    details:     collectDetails(),
    detailLog:   collectDetailLog(),
    operator:    op,
    operators:   ops,
    priority:    $('f-priority').value,
    status:      $('f-status').value,
    report:      $('f-report').value,
    slaHours:    $('f-sla-h').value,
    slaActual:   $('f-sla-act').value,
    slaDue:      editId ? ((records.find(x=>x.id===editId)||{}).slaDue||'')    : '',   // เก็บค่าเดิมของข้อมูลเก่าไว้
    slaStatus:   editId ? ((records.find(x=>x.id===editId)||{}).slaStatus||'') : '',
  };
  if (!rec.owner && rec.project) { const pj = (pjRecords||[]).find(p=>p.name===rec.project); if (pj && pj.owner) rec.owner = pj.owner; }
  if (editId) { const old = records.find(x=>x.id===editId); if (old) Object.keys(old).forEach(k => { if (!(k in rec)) rec[k] = old[k]; }); }   // คงฟิลด์อื่นไว้ (ppmPid, สถานะเปิด Work ฯลฯ)
  rec.jobDescriptions.forEach(j => { if (j && !options.jobDescriptions.includes(j)) options.jobDescriptions.push(j); });
  saveOpts();
  if (editId) records[records.findIndex(x=>x.id===editId)] = rec;
  else records.push(rec);
  save();
  closeModal();
  if (isNew && typeof opAfterSave === 'function') opAfterSave('job', rec.id);
  renderCur();
  if (drillOpen()) renderDrill();   // keep the drill-down list in sync
}
function del(id) {
  if (!confirm('ต้องการลบรายการนี้?')) return;
  records = records.filter(r=>r.id!==id);
  save();
  renderCur();   // NO. column re-numbers automatically
  if (drillOpen()) renderDrill();
}

// ── Backup / Restore ──────────────────────────────────────────
function rawJSON(k, fb) { try { const v = JSON.parse(lsGet(k)); return v == null ? fb : v; } catch(e) { return fb; } }
function exportJSON() {
  const payload = {version:8, exported:new Date().toISOString(), records, options, projects:pjRecords,
    workplan:rawJSON(WPKEY,null), holidays:rawJSON(HDKEY,[]), planpm:ppmRecords, operatorDir: (typeof opDir!=='undefined'?opDir:null), staff, leaves};
  dl(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}), `maintenance_backup_${today()}.json`);
}
function importJSON() {
  const inp = document.createElement('input');
  inp.type='file'; inp.accept='.json';
  inp.onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const fr = new FileReader();
    fr.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        const arr  = data.records || data;
        if (!Array.isArray(arr)) throw new Error('Invalid format');
        if (!confirm(`นำเข้า ${arr.length} รายการ?\n(ข้อมูลปัจจุบันจะถูกแทนที่)`)) return;
        records = arr.map(migrate);
        if (data.options) {
          // รองรับไฟล์สำรองเก่า: เติมรายการตัวเลือกที่ขาด ไม่ให้ฟอร์ม/ตัวกรองพัง
          options = data.options;
          ['typeOfWork','project','owner','operator','jobDescriptions','priority','status','report'].forEach(k => { if (!Array.isArray(options[k])) options[k] = []; });
          if (!options.priority.length) options.priority = ['High','Medium','Low'];
          if (!options.status.length)   options.status   = ['เสร็จแล้ว','กำลังดำเนินการ','รอดำเนินการ'];
          if (!options.report.length)   options.report   = ['ยังไม่จัดทำ','อยู่ระหว่างจัดทำ','นำส่งแล้ว'];
          saveOpts();
        }
        if (Array.isArray(data.projects)) { pjRecords = data.projects; pjSave(); projInit(); }
        if (data.workplan) localStorage.setItem(WPKEY, JSON.stringify(data.workplan));   // เก็บข้อมูลเดิมไว้ (หน้าถูกนำออกแล้ว)
        if (Array.isArray(data.holidays)) localStorage.setItem(HDKEY, JSON.stringify(data.holidays));
        if (data.operatorDir && typeof data.operatorDir==='object' && typeof opSaveDir==='function') { opDir = Object.assign({ emails:{}, organizer:'', flowUrl:'', autoSend:false, sent:{} }, data.operatorDir); opSaveDir(); }
        if (Array.isArray(data.leaves)) { leaves = data.leaves; lvNextId = Math.max(0, ...leaves.map(l => l.lid || 0)) + 1; lvSave(); }
        if (Array.isArray(data.staff)) { staff = data.staff.map(staffNorm); staffNextId = Math.max(0, ...staff.map(s => s.sid || 0)) + 1; staffSave(); }
        if (Array.isArray(data.planpm)) { ppmRecords = data.planpm; ppmSaveStore(); planpmInit(); }
        nextId = Math.max(0, ...records.map(r=>r.id))+1;
        save(); initDashDates(); msInitAll(); renderCur(); closeBackup();
        alert('✅ นำเข้าข้อมูลสำเร็จ!');
      } catch(err) { alert('❌ ไฟล์ไม่ถูกต้อง: '+err.message); }
    };
    fr.readAsText(file);
  };
  inp.click();
}
function exportCSV() {
  const cols = ['received','workOrder','date','finish','slaHours','slaActual','project','owner','typeOfWork','jobDescriptions','details','operator','priority','status','slaStatus','report'];
  const head = ['Received Date','Work Order','Start Plan','Finish','SLA (H)','SLA ใช้จริง (H)','Project','Owner','Type of work','Job Description','Detail','Operator','Priority','Status','SLA Status','Report#'];
  const body = records.map(r => cols.map(c => {
    let v = c==='details' ? detailsText(r).join(' | ') : c==='jobDescriptions' ? (r[c]||[]).join(' | ') : c==='slaStatus' ? slaEffective(r) : String(r[c]??'');
    v = v.replace(/"/g,'""');
    return /[,"\n]/.test(v) ? `"${v}"` : v;
  }).join(','));
  dl(new Blob(['﻿'+[head.join(','),...body].join('\n')],{type:'text/csv;charset=utf-8;'}), `maintenance_export_${today()}.csv`);
}
function dl(blob, name) { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); }

// ── Project list OM (CRUD + persistence) ──────────────────────
const PJ_STATUSES = ['Start OM','Awaiting Handover','Renew OM 2026','PPM','Stop'];
// v1.53: เลยวัน Stop OM แล้ว → Status เป็น Stop เอง (วันสุดท้ายของสัญญายังไม่เปลี่ยน) • ใช้วันที่ตอนเปิดหน้า เพื่อไม่ให้ข้อมูลเปลี่ยนเองระหว่างซิงก์
const PJ_NOW = today(), pjEnded = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && d < PJ_NOW;
function pjMigrate(p) {
  if (p.status==='รอ handover' || p.status==='รอ Handover') p.status = 'Awaiting Handover';
  if (p.status==='RENEW OM 2026') p.status = 'Renew OM 2026';
  if (p.status==='Stop OM') p.status = 'Start OM';
  if (pjEnded(p.stopOM)) p.status = 'Stop';
  if (p.gps == null) p.gps = '';
  if (!Array.isArray(p.phones)) p.phones = [];
  if (!Array.isArray(p.emails)) p.emails = [];
  if (!Array.isArray(p.boq)) p.boq = [];
  if (p.budgetContract == null) p.budgetContract = '';
  if (p.budgetYear == null) p.budgetYear = '';
  ['noErp', 'refErp', 'nameErp', 'noOm', 'codeOm'].forEach(k => { if (p[k] == null) p[k] = ''; });
  if (p.startWarranty == null) p.startWarranty = p.stopWarranty ? (p.startOM || '') : '';   // เดิม Warranty นับจาก Start OM
  return p;
}
function omExpiryOf(p) { return p.stopOM ? String(p.stopOM).slice(0,4) : ''; }
function fillManaged(id, list, cur) {
  const vals = [...list];
  if (cur && !vals.includes(cur)) vals.unshift(cur);
  $(id).innerHTML = '<option value="">— เลือก / เพิ่ม ＋ —</option>' +
    vals.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)}</option>`).join('');
}
function pjLoad() {
  try {
    const raw = lsGet(PKEY);
    if (raw) pjRecords = JSON.parse(raw);
    else pjRecords = (window.PROJECTS||[]).map((p,i)=>({pid:i+1, ...p}));
  } catch(e) { pjRecords = (window.PROJECTS||[]).map((p,i)=>({pid:i+1, ...p})); }
  if (!pjRecords.some(p=>p.pid)) pjRecords = pjRecords.map((p,i)=>({pid:i+1, ...p}));
  pjRecords = pjRecords.map(pjMigrate);
  nextPid = Math.max(0, ...pjRecords.map(p=>p.pid||0)) + 1;
}
function pjSave() { lsSave(PKEY, JSON.stringify(pjRecords)); }
// Copy-to-clipboard ("คัดลอกส่งต่อ") with a small toast
function toast(msg) {
  let t = $('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), 1600);
}
function copyShare(text) {
  text = (text||'').trim(); if (!text) { toast('ไม่มีข้อมูลให้คัดลอก'); return; }
  const done = () => toast('📋 คัดลอกแล้ว');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(()=>fallbackCopy(text, done));
  } else { fallbackCopy(text, done); }
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea'); ta.value = text;
  ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch(e) {} ta.remove();
}
function addContact(containerId, cls) {
  const wrap = document.createElement('div'); wrap.className = 'jd-row';
  wrap.innerHTML = `<input type="text" class="${cls}" placeholder="${cls==='p-phone'?'เบอร์โทร เช่น 081-234-5678':'อีเมล เช่น name@company.com'}"><button type="button" class="jd-remove" title="ลบ">🗑</button>`;
  wrap.querySelector('.jd-remove').onclick = () => wrap.remove();
  $(containerId).appendChild(wrap);
}
function addContactVal(containerId, cls, val) { addContact(containerId, cls); const els=$(containerId).querySelectorAll('.'+cls); els[els.length-1].value = val; }
function collectContacts(cls) { return [...document.querySelectorAll('#proj-modal .'+cls)].map(i=>i.value.trim()).filter(Boolean); }

function pjStatusChip(s) {
  // Start OM=green, Awaiting Handover=gray, Renew OM 2026=blue, PPM=yellow, Stop=red
  const m = {'Start OM':'b-done','Awaiting Handover':'b-pending','Renew OM 2026':'b-blue','PPM':'b-inprog','Stop':'b-high'};
  return s ? `<span class="badge ${m[s]||'b-medium'}">${esc(s)}</span>` : '<span style="color:#ccc">–</span>';
}
function fillDatalist(id, vals) {
  $(id).innerHTML = [...new Set(vals.filter(Boolean))].sort().map(v=>`<option value="${esc(v)}">`).join('');
}
function projInit() {
  pjLoad();
  // seed managed option lists for the project form (independent of Job Log)
  if (!Array.isArray(options.pjOwner))  options.pjOwner  = [...new Set(pjRecords.map(p=>p.owner).filter(Boolean))].sort();
  if (!Array.isArray(options.pjStatus)) options.pjStatus = [...PJ_STATUSES];
  else {
    options.pjStatus = options.pjStatus.map(s => s==='Stop OM'?'Start OM' : s==='รอ handover'?'Awaiting Handover' : s==='RENEW OM 2026'?'Renew OM 2026' : s);
    PJ_STATUSES.forEach(s => { if (!options.pjStatus.includes(s)) options.pjStatus.push(s); });
  }
  saveOpts();
  const regions = [...new Set(pjRecords.map(p=>p.region).filter(Boolean))].sort();
  const types   = [...new Set(pjRecords.map(p=>p.type).filter(Boolean))].sort();
  const owners  = [...new Set(pjRecords.map(p=>p.owner).filter(Boolean))].sort();
  const years   = [...new Set(pjRecords.map(omExpiryOf).filter(Boolean))].sort();
  $('pj-fregion').innerHTML = '<option value="">ภูมิภาคทั้งหมด</option>' + regions.map(r=>`<option>${esc(r)}</option>`).join('');
  $('pj-ftype').innerHTML   = '<option value="">ประเภททั้งหมด</option>'   + types.map(t=>`<option>${esc(t)}</option>`).join('');
  $('pj-fstatus').innerHTML = '<option value="">สถานะทั้งหมด</option>'    + options.pjStatus.map(s=>`<option>${esc(s)}</option>`).join('');
  $('pj-fomexp').innerHTML  = '<option value="">OM Expiry ทั้งหมด</option>' + years.map(y=>`<option>${esc(y)}</option>`).join('');
  $('pj-fowner').innerHTML  = '<option value="">Owner ทั้งหมด</option>'   + owners.map(o=>`<option>${esc(o)}</option>`).join('');
  fillDatalist('dl-type',   pjRecords.map(p=>p.type));
  fillDatalist('dl-region', pjRecords.map(p=>p.region));
  refreshProjectFilter();   // keep work-log Project filter in sync
}
function pjFiltered() {
  return pjRecords.filter(p => {
    if (pSrch   && !JSON.stringify(p).toLowerCase().includes(pSrch.toLowerCase())) return false;
    if (pRegion && p.region !== pRegion) return false;
    if (pType   && p.type   !== pType)   return false;
    if (pStatus && p.status !== pStatus) return false;
    if (pOmexp  && omExpiryOf(p) !== pOmexp) return false;
    if (pOwner  && p.owner  !== pOwner)  return false;
    return true;
  });
}
// BOQ-by-Activity rows (Project form), shares the Activity option list
function boqActOptions(cur) {
  const vals = [...(options.ppmActivity||[])];
  if (cur && !vals.includes(cur)) vals.unshift(cur);
  return '<option value="">— เลือก Activity —</option>' + vals.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)}</option>`).join('');
}
function addBoqRow(act='', amt='') {
  const wrap = document.createElement('div'); wrap.className = 'jd-row boq-row';
  wrap.innerHTML = `<select class="boq-act">${boqActOptions(act)}</select>
    <button type="button" class="btn-add-opt" title="เพิ่ม Activity ใหม่" onclick="addBoqActOpt(this)">＋</button>
    <input type="number" class="boq-amt" min="0" step="0.01" placeholder="BOQ (฿)" value="${amt===''||amt==null?'':amt}">
    <button type="button" class="jd-remove" title="ลบรายการ" onclick="this.closest('.boq-row').remove()">✕</button>`;
  $('p-boq').appendChild(wrap);
}
function addBoqActOpt(btn) {
  const val = (prompt('➕ เพิ่ม Activity ใหม่:')||'').trim();
  if (!val) return;
  if (!Array.isArray(options.ppmActivity)) options.ppmActivity = [];
  if (!options.ppmActivity.includes(val)) { options.ppmActivity.push(val); saveOpts(); }
  const thisSel = btn.parentElement.querySelector('.boq-act');
  document.querySelectorAll('#p-boq .boq-act').forEach(s => { s.innerHTML = boqActOptions(s===thisSel ? val : s.value); });
}
function collectBoq() {
  return [...document.querySelectorAll('#p-boq .boq-row')].map(r => ({
    activity: r.querySelector('.boq-act').value.trim(),
    amount: parseFloat(r.querySelector('.boq-amt').value)||0,
  })).filter(b => b.activity);
}
// ═══ ลิงก์แชร์โฟลเดอร์/พอร์ต ต่อ Project ═══
function normUrl(u) {
  u = (u||'').trim(); if (!u) return '';
  if (/^(https?:)?\/\//i.test(u)) return u.startsWith('//') ? 'https:' + u : u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '';            // กัน javascript: ฯลฯ
  return 'https://' + u;
}
function addLinkRow(label='', url='') {
  const wrap = document.createElement('div'); wrap.className = 'jd-row link-row';
  wrap.innerHTML = `<input type="text" class="lk-label" placeholder="ชื่อลิงก์ (เช่น โฟลเดอร์ O&M)" value="${esc(label)}" style="max-width:200px">
    <input type="text" class="lk-url" placeholder="https://..." value="${esc(url)}">
    <button type="button" class="btn-mini" title="เปิดลิงก์" onclick="const u=normUrl(this.parentElement.querySelector('.lk-url').value);if(u)window.open(u,'_blank','noopener')">↗</button>
    <button type="button" class="jd-remove" title="ลบลิงก์" onclick="this.closest('.link-row').remove()">✕</button>`;
  $('p-links').appendChild(wrap);
}
function collectLinks() {
  return [...document.querySelectorAll('#p-links .link-row')].map(r => ({
    label: r.querySelector('.lk-label').value.trim(),
    url: normUrl(r.querySelector('.lk-url').value),
  })).filter(l => l.url);
}
function linkCell(p) {
  const ls = Array.isArray(p.links) ? p.links : [];
  if (!ls.length) return '<span style="color:#ccc">–</span>';
  return ls.map((l,i) => { const u = normUrl(l.url); if (!u) return '';
    return `<div style="white-space:nowrap"><a class="btn-mini" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(u)}">🔗 ${esc(l.label||('ลิงก์ '+(i+1)))}</a> <button class="btn-mini" data-copy="${esc(u)}" onclick="copyShare(this.dataset.copy)" title="คัดลอกลิงก์">📋</button></div>`; }).join('');
}
function contactCell(p) {
  const phones = p.phones||[];
  if (!phones.length) return '<span style="color:#ccc">–</span>';
  const chips = phones.map(x=>`<span class="phone-chip">☎ ${esc(x)}</span>`).join('');
  const all = [p.name, ...phones].filter(Boolean).join(' | ');
  return `<div class="contact-wrap"><div class="phone-list">${chips}</div><button class="btn-mini" data-copy="${esc(all)}" onclick="copyShare(this.dataset.copy)" title="คัดลอกเบอร์ติดต่อ">📋</button></div>`;
}
function pjDate(s) {
  if (!s) return null; const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(s)); if (!m) return null;
  const d = m[3] ? new Date(+m[1], +m[2]-1, +m[3]) : new Date(+m[1], +m[2], 0);   // ปี-เดือนอย่างเดียว → สิ้นเดือน
  return isNaN(d) ? null : d;
}
function renderAlertCenter() {
  const el = $('alert-center'); if (!el) return;
  const t0 = new Date(today() + 'T00:00:00'), expired = [], soon = [], warn = [];
  (pjRecords||[]).forEach(p => {
    [['stopOM','Stop OM'],['stopWarranty','Stop Warranty']].forEach(([f, lbl]) => {
      const d = pjDate(p[f]); if (!d) return;
      const left = Math.round((d - t0) / 864e5), it = {p, lbl, date: p[f], left, om: f==='stopOM'};
      if (f === 'stopOM') { if (left < 0) expired.push(it); else if (left <= 90) soon.push(it); }   // สัญญา OM: ดูที่ Stop OM
      else if (left >= 0 && left <= 30) warn.push(it);                                              // Warning: ดูที่ Stop Warranty
    });
  });
  const by = (a,b) => a.left - b.left; expired.sort((a,b)=>b.left-a.left); soon.sort(by); warn.sort(by);
  const col = (cls, ttl, hint, list, fmt) => `<div class="al-col ${cls}"><div class="al-h"><b>${ttl}</b><span class="al-n">${list.length}</span></div><div class="al-hint">${hint}</div>
    <div class="al-list">${list.length ? list.map(it=>`<div class="al-it" onclick="alertGo(this.dataset.n)" data-n="${esc(it.p.name)}"><span class="al-nm">${esc(it.p.name)}</span><span class="al-d">${esc(it.lbl)} · ${esc(it.date)}</span><span class="al-b">${fmt(it)}</span></div>`).join('') : '<div class="al-none">ไม่มีรายการ ✓</div>'}</div></div>`;
  el.innerHTML = `<div class="al-title">🔔 Alert Center <span class="hint">(คลิกรายการเพื่อค้นหาในตาราง)</span></div><div class="al-grid">
    ${col('al-soon','🟠 สัญญา OM ที่กำลังจะหมดอายุ','Stop OM ภายใน 90 วัน',soon,it=>it.left===0?'วันนี้':`อีก ${it.left} วัน`)}
    ${col('al-exp','🔴 สัญญา OM หมดอายุแล้ว','เลยกำหนดสิ้นสุด OM',expired,it=>`เกิน ${-it.left} วัน`)}
    ${col('al-warn','⚠️ Warning ภายใน 30 วัน','Stop Warranty ภายใน 30 วัน',warn,it=>it.left===0?'วันนี้':`อีก ${it.left} วัน`)}</div>`;
}
function alertGo(n) { pSrch = n; $('pj-srch').value = n; renderProjects(); }
function renderProjects() {
  renderAlertCenter();
  const rows = pjFiltered();
  // จำนวนโปรเจกต์และกำลังผลิตรวม = Start OM + Renew OM 2026 + PPM เท่านั้น (v1.52)
  const live = rows.filter(p => ['Start OM', 'Renew OM 2026', 'PPM'].includes(p.status)), mw = l => l.reduce((s, p) => s + (typeof p.capacity === 'number' ? p.capacity : (parseFloat(p.capacity) || 0)), 0);
  $('pj-total').textContent   = live.length; $('pj-total-s').textContent = `Start OM + Renew + PPM • ทุกสถานะ ${rows.length}`;
  $('pj-cap').textContent     = mw(live).toFixed(2); $('pj-cap-s').textContent = `MW • ทุกสถานะ ${mw(rows).toFixed(2)}`;
  $('pj-startom').textContent = rows.filter(p=>p.status==='Start OM').length;
  $('pj-hand').textContent    = rows.filter(p=>p.status==='Awaiting Handover').length;
  $('pj-renew').textContent   = rows.filter(p=>p.status==='Renew OM 2026').length;
  $('pj-ppm').textContent     = rows.filter(p=>p.status==='PPM').length;
  $('pj-count').textContent   = rows.length + ' โปรเจกต์';
  $('pj-tbody').innerHTML = rows.length ? rows.map(p => `
    <tr class="row-click" onclick="if(!event.target.closest('button,a'))pjOpen(${p.pid})" title="คลิกเพื่อดู / แก้ไขข้อมูล">
      <td>${esc(p.no)}</td>
      <td class="pj-cell" title="${esc(p.name)}">${p.refErp || p.codeOm ? `${p.refErp ? `<div class="pj-ref">${esc(p.refErp)}</div>` : ''}${p.codeOm ? `<div class="pj-om">${esc(p.codeOm)}</div>` : ''}` : `<div class="pj-ref">${esc(p.name)}</div>`}</td>
      <td style="text-align:right">${typeof p.capacity==='number'?p.capacity.toFixed(4):esc(p.capacity)}</td>
      <td>${esc(p.unit)}</td>
      <td>${esc(p.type)}</td>
      <td>${esc(p.region)}</td>
      <td>${esc(p.province)}</td>
      <td>${esc(p.owner)}</td>
      <td>${pjStatusChip(p.status)}</td>
      <td style="text-align:center">${esc(p.omY)}</td>
      <td>${esc(p.startOM)}</td>
      <td>${esc(p.stopOM)}</td>
      <td style="text-align:center">${esc(p.warrantyY)}</td>
      <td>${esc(p.startWarranty)}</td>
      <td>${esc(p.stopWarranty)}</td>
      <td style="white-space:nowrap">${p.gps?`<button class="btn-mini" data-copy="${esc(p.gps)}" onclick="copyShare(this.dataset.copy)" title="คัดลอกพิกัด">📋 คัดลอก</button> <a class="btn-mini" href="https://www.google.com/maps?q=${encodeURIComponent(p.gps)}" target="_blank" title="เปิดแผนที่">🗺️ แผนที่</a>`:'<span style="color:#ccc">–</span>'}</td>
      <td style="font-size:11px">${contactCell(p)}</td>
      <td style="font-size:11px">${linkCell(p)}</td>
      <td style="text-align:right" title="${esc('BOQ รวม: '+Math.round((p.boq||[]).reduce((s,b)=>s+(+b.amount||0),0)).toLocaleString()+'\nBudget 1 ปี: '+(p.budgetYear?Math.round(p.budgetYear).toLocaleString():'-'))}">${p.budgetContract?Math.round(p.budgetContract).toLocaleString():'<span style=\"color:#ccc\">–</span>'}</td>
      <td style="white-space:nowrap">
        <button class="btn-edit" onclick="openEditProj(${p.pid})">✏️</button>
        <button class="btn-del"  onclick="delProj(${p.pid})">🗑️</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="20" class="empty">ไม่พบโปรเจกต์</td></tr>';
}
// Export Project list OM เป็น Excel — ตามตัวกรองที่เลือกอยู่ (v1.35)
async function pjExport() {
  let X; try { X = await loadExcelJS(); } catch (e) { alert(e.message); return; }
  const rows = pjFiltered(), F = 'Tahoma', wb = new X.Workbook();
  const ws = wb.addWorksheet('Project list OM', { views: [{ state: 'frozen', xSplit: 3, ySplit: 1 }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  const num = v => typeof v === 'number' ? v : (v === '' || v == null || isNaN(+v) ? (v || '') : +v);
  const C = [
    ['No.', 6, p => num(p.no)], ['Project', 28, p => p.name], ['Code OM', 20, p => p.codeOm], ['Ref ERP', 12, p => p.refErp], ['ชื่อตาม ERP', 34, p => p.nameErp],
    ['No. ERP', 12, p => p.noErp], ['No. OM', 12, p => p.noOm],
    ['Capacity', 11, p => num(p.capacity), '0.0000'], ['Unit', 7, p => p.unit], ['Project Type', 14, p => p.type], ['Regional', 18, p => p.region], ['Province', 14, p => p.province],
    ['Owner', 18, p => p.owner], ['Status', 18, p => p.status], ['OM/Y', 7, p => num(p.omY)], ['Start OM', 12, p => p.startOM], ['Stop OM', 12, p => p.stopOM],
    ['Warranty (Y)', 10, p => num(p.warrantyY)], ['Start Warranty', 13, p => p.startWarranty], ['Stop Warranty', 13, p => p.stopWarranty],
    ['GPS', 22, p => p.gps], ['ติดต่อ', 26, p => (p.phones || []).join('\n')], ['Email', 26, p => (p.emails || []).join('\n')],
    ['ลิงก์', 40, p => (Array.isArray(p.links) ? p.links : []).filter(l => l && l.url).map(l => (l.label ? l.label + ': ' : '') + normUrl(l.url)).join('\n')],
    ['Budget ตามสัญญา (฿)', 16, p => num(p.budgetContract), '#,##0'], ['Budget 1 ปี (฿)', 14, p => num(p.budgetYear), '#,##0'],
    ['BOQ รวม (฿)', 14, p => Math.round((p.boq || []).reduce((s, b) => s + (+b.amount || 0), 0)) || '', '#,##0'],
  ];
  ws.columns = C.map(([h, w]) => ({ width: w }));
  ws.addRow(C.map(c => c[0]));
  rows.forEach(p => ws.addRow(C.map(c => { const v = c[2](p); return v == null ? '' : v; })));
  const bd = { style: 'thin', color: { argb: 'FFD5D2C8' } };
  ws.eachRow((r, i) => r.eachCell({ includeEmpty: true }, (c, col) => {
    c.border = { top: bd, bottom: bd, left: bd, right: bd };
    c.alignment = { vertical: 'top', wrapText: true, horizontal: typeof c.value === 'number' ? 'right' : 'left' };
    if (i === 1) { c.font = { name: F, size: 10, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2A5444' } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; return; }
    c.font = { name: F, size: 10 }; if (C[col - 1] && C[col - 1][3] && typeof c.value === 'number') c.numFmt = C[col - 1][3];
  }));
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: C.length } };
  const tot = ws.addRow(C.map(([h]) => h === 'Project' ? `รวม ${rows.length} โปรเจกต์` : h === 'Capacity' ? rows.reduce((s, p) => s + (+p.capacity || 0), 0) : ''));
  tot.eachCell(c => { c.font = { name: F, size: 10, bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF4EF' } }; });
  tot.getCell(C.findIndex(c => c[0] === 'Capacity') + 1).numFmt = '0.0000';
  const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `Project list OM_${today()}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  toast(`Export Project list OM ${rows.length} โปรเจกต์แล้ว`);
}
// ═══ จังหวัด (77) → ภาค ═══
const TH_REGIONS = {
  'ภาคเหนือ': 'เชียงราย เชียงใหม่ น่าน พะเยา แพร่ แม่ฮ่องสอน ลำปาง ลำพูน อุตรดิตถ์',
  'ภาคตะวันออกเฉียงเหนือ': 'กาฬสินธุ์ ขอนแก่น ชัยภูมิ นครพนม นครราชสีมา บึงกาฬ บุรีรัมย์ มหาสารคาม มุกดาหาร ยโสธร ร้อยเอ็ด เลย ศรีสะเกษ สกลนคร สุรินทร์ หนองคาย หนองบัวลำภู อำนาจเจริญ อุดรธานี อุบลราชธานี',
  'ภาคกลาง': 'กรุงเทพมหานคร กำแพงเพชร ชัยนาท นครนายก นครปฐม นครสวรรค์ นนทบุรี ปทุมธานี พระนครศรีอยุธยา พิจิตร พิษณุโลก เพชรบูรณ์ ลพบุรี สมุทรปราการ สมุทรสงคราม สมุทรสาคร สระบุรี สิงห์บุรี สุโขทัย สุพรรณบุรี อ่างทอง อุทัยธานี',
  'ภาคตะวันออก': 'จันทบุรี ฉะเชิงเทรา ชลบุรี ตราด ปราจีนบุรี ระยอง สระแก้ว',
  'ภาคตะวันตก': 'กาญจนบุรี ตาก ประจวบคีรีขันธ์ เพชรบุรี ราชบุรี',
  'ภาคใต้': 'กระบี่ ชุมพร ตรัง นครศรีธรรมราช นราธิวาส ปัตตานี พังงา พัทลุง ภูเก็ต ยะลา ระนอง สงขลา สตูล สุราษฎร์ธานี',
};
const TH_PROV = {}; Object.entries(TH_REGIONS).forEach(([r, l]) => l.split(' ').forEach(p => { TH_PROV[p] = r; }));
const TH_PROV_ALIAS = { 'กรุงเทพ': 'กรุงเทพมหานคร', 'กรุงเทพฯ': 'กรุงเทพมหานคร', 'กทม': 'กรุงเทพมหานคร', 'กทม.': 'กรุงเทพมหานคร', 'อยุธยา': 'พระนครศรีอยุธยา', 'จ.อยุธยา': 'พระนครศรีอยุธยา' };
function pjNormProv(v) { v = String(v || '').trim().replace(/^จ\.\s*|^จังหวัด\s*/, ''); return TH_PROV_ALIAS[v] || v; }
function pjRegionOf(prov) { return TH_PROV[pjNormProv(prov)] || ''; }
function pjFillProvince() {
  const el = $('p-province'); if (el.options.length > 1) return;
  el.innerHTML = '<option value="">— เลือกจังหวัด —</option>' + Object.entries(TH_REGIONS).map(([r, l]) => `<optgroup label="${r}">${l.split(' ').sort((a, b) => a.localeCompare(b, 'th')).map(p => `<option value="${p}">${p}</option>`).join('')}</optgroup>`).join('');
}
function pjSetProvince(v) {
  pjFillProvince(); const el = $('p-province'), n = pjNormProv(v);
  if (n && ![...el.options].some(o => o.value === n)) el.insertAdjacentHTML('beforeend', `<option value="${esc(n)}">${esc(n)} (นอกรายการ)</option>`);
  el.value = n || '';
}
function pjProvChange() { const r = pjRegionOf($('p-province').value); if (r) $('p-region').value = r; }
// Stop = Start + จำนวนปี − 1 วัน
function pjAddYears(iso, y) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m || !(y > 0)) return '';
  const d = new Date(Date.UTC(+m[1] + Math.trunc(y), +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1) d.setUTCDate(0);        // 29 ก.พ. → ปีไม่อธิกสุรทิน
  d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10);
}
function pjCalcStops(clearIfEmpty) {
  const st = $('p-start').value, sw = $('p-startw').value || st, om = pjAddYears(st, +$('p-omy').value), wr = pjAddYears(sw, +$('p-wy').value);
  if (om || clearIfEmpty) $('p-stop').value = om;
  if (wr || clearIfEmpty) $('p-stopw').value = wr;
  $('p-wstatus').innerHTML = pjWStatus($('p-stopw').value);
}
// สถานะประกัน (คำนวณจาก Stop Warranty)
function pjWStatus(stop) {
  const d = pjDate(stop); if (!d) return '<span style="color:#aaa">–</span>';
  const left = Math.round((d - new Date(today() + 'T00:00:00')) / 864e5);
  return left < 0 ? `<span class="badge b-high">หมดประกันแล้ว</span> <small>${-left} วัน</small>` : `<span class="badge ${left <= 30 ? 'b-inprog' : 'b-done'}">อยู่ในประกัน</span> <small>เหลือ ${left} วัน</small>`;
}
// คลิกแถว: ผู้แก้ไขได้ → ฟอร์มแก้ไข • ดูอย่างเดียว → ดูข้อมูล
function pjOpen(pid) { if (cpCanEdit()) openEditProj(pid); else pjView(pid); }
function pjSetReadonly(ro) {
  document.querySelectorAll('#proj-modal .modal-body input, #proj-modal .modal-body select, #proj-modal .modal-body button').forEach(el => { el.disabled = ro && !/📋|🗺️|↗/.test(el.textContent || ''); });
  $('proj-save').style.display = ro ? 'none' : ''; $('proj-del').style.display = ro || !editPid ? 'none' : '';
}
function pjFillForm(p) {
  fillManaged('p-owner',  options.pjOwner,  p.owner);
  fillManaged('p-status', options.pjStatus, p.status);
  const nz = v => v == null ? '' : v;   // ช่องว่างแทน "undefined"
  $('p-no').value=nz(p.no); $('p-name').value=nz(p.name); $('p-cap').value=nz(p.capacity); $('p-unit').value=p.unit||'MW';
  $('p-noerp').value=p.noErp||''; $('p-referp').value=p.refErp||''; $('p-nameerp').value=p.nameErp||''; $('p-noom').value=p.noOm||''; $('p-codeom').value=p.codeOm||'';
  $('p-type').value=nz(p.type); pjSetProvince(p.province); $('p-region').value=p.region||pjRegionOf(p.province)||'';
  $('p-omy').value=nz(p.omY); $('p-start').value=nz(p.startOM); $('p-stop').value=nz(p.stopOM);
  $('p-wy').value=nz(p.warrantyY); $('p-startw').value=p.startWarranty||''; $('p-stopw').value=nz(p.stopWarranty); $('p-wstatus').innerHTML = pjWStatus(p.stopWarranty);
  $('p-gps').value = p.gps || '';
  $('p-phones').innerHTML = ''; (p.phones||[]).forEach(v=>addContactVal('p-phones','p-phone',v));
  $('p-emails').innerHTML = ''; (p.emails||[]).forEach(v=>addContactVal('p-emails','p-email',v));
  $('p-links').innerHTML = ''; if (Array.isArray(p.links) && p.links.length) p.links.forEach(l=>addLinkRow(l.label, l.url)); else addLinkRow();
  $('p-boq').innerHTML = ''; if (p.boq && p.boq.length) p.boq.forEach(b=>addBoqRow(b.activity, b.amount)); else addBoqRow();
  $('p-budcontract').value = p.budgetContract||''; $('p-budyear').value = p.budgetYear||'';
}
function pjView(pid) {
  const p = pjRecords.find(x=>x.pid===pid); if (!p) return;
  editPid = pid; $('proj-title').textContent = '📄 ข้อมูล Project — ' + p.name;
  pjFillForm(p); pjSetReadonly(true); $('proj-modal').classList.add('open');
}
function openAddProj() {
  pjSetProvince('');
  editPid = null;
  $('proj-title').textContent = '➕ เพิ่ม Project';
  $('proj-form').reset();
  fillManaged('p-owner',  options.pjOwner,  '');
  fillManaged('p-status', options.pjStatus, 'Start OM');
  $('p-no').value = Math.max(0, ...pjRecords.map(p=>+p.no||0)) + 1;
  $('p-unit').value = 'MW';
  $('p-gps').value = '';
  $('p-phones').innerHTML = ''; $('p-emails').innerHTML = '';
  $('p-boq').innerHTML = ''; addBoqRow();
  $('p-links').innerHTML = ''; addLinkRow();
  $('p-budcontract').value = ''; $('p-budyear').value = '';
  ['p-noerp', 'p-referp', 'p-nameerp', 'p-noom', 'p-codeom', 'p-startw'].forEach(id => { $(id).value = ''; }); $('p-wstatus').innerHTML = pjWStatus('');
  pjSetReadonly(false);
  $('proj-modal').classList.add('open');
}
function openEditProj(pid) {
  const p = pjRecords.find(x=>x.pid===pid);
  if (!p) return;
  editPid = pid;
  $('proj-title').textContent = '✏️ แก้ไข Project — ' + p.name;
  pjFillForm(p); pjSetReadonly(false);
  $('proj-modal').classList.add('open');
}
function closeProj() { $('proj-modal').classList.remove('open'); }
function saveProj() {
  pjCalcStops(false);
  const name = $('p-name').value.trim();
  if (!name) { alert('กรุณาระบุชื่อ Project name'); return; }
  const owner = $('p-owner').value.trim(), was = (editPid && pjRecords.find(x => x.pid === editPid)) || {}, end = $('p-stop').value; let status = $('p-status').value.trim();
  if (pjEnded(end)) { if (status !== 'Stop') toast('เลยวัน Stop OM แล้ว — Status เปลี่ยนเป็น Stop ให้'); status = 'Stop'; }
  else if (status === 'Stop' && end && pjEnded(was.stopOM) && confirm('แก้วัน Stop OM เป็น ' + end + ' แล้ว แต่ Status ยังเป็น Stop\n\nเปลี่ยนเป็น Start OM เลยหรือไม่?')) status = 'Start OM';
  const numOr = (v)=>{ const f=parseFloat(v); return isNaN(f)?'' : (f===Math.trunc(f)?Math.trunc(f):f); };
  const rec = {
    pid: editPid || nextPid++,
    no:  numOr($('p-no').value) || $('p-no').value.trim(),
    name, capacity: numOr($('p-cap').value), unit: $('p-unit').value.trim()||'MW',
    type: $('p-type').value.trim(), region: $('p-region').value.trim(), province: $('p-province').value.trim(),
    owner, status,
    omY: numOr($('p-omy').value), startOM: $('p-start').value, stopOM: $('p-stop').value,
    warrantyY: numOr($('p-wy').value), startWarranty: $('p-startw').value, stopWarranty: $('p-stopw').value,
    noErp: $('p-noerp').value.trim(), refErp: $('p-referp').value.trim(), nameErp: $('p-nameerp').value.trim(), noOm: $('p-noom').value.trim(), codeOm: $('p-codeom').value.trim().toUpperCase().replace(/\s+/g, '-'),
    gps: $('p-gps').value.trim(), phones: collectContacts('p-phone'), emails: collectContacts('p-email'),
    boq: collectBoq(), links: collectLinks(), budgetContract: numOr($('p-budcontract').value), budgetYear: numOr($('p-budyear').value),
  };
  if (owner  && !options.pjOwner.includes(owner))   options.pjOwner.push(owner);
  if (status && !options.pjStatus.includes(status)) options.pjStatus.push(status);
  saveOpts();
  if (editPid) { const old = pjRecords.find(x=>x.pid===editPid) || {}; Object.keys(old).forEach(k => { if (!(k in rec)) rec[k] = old[k]; }); pjRecords[pjRecords.findIndex(x=>x.pid===editPid)] = rec; }
  else pjRecords.push(rec);
  pjSave();
  closeProj();
  projInit();
  renderProjects();
}
function delProj(pid) {
  if (!confirm('ต้องการลบ Project นี้?')) return;
  pjRecords = pjRecords.filter(p=>p.pid!==pid);
  pjSave(); closeProj();
  projInit();
  renderProjects();
}

// ── Work Plan (แผนปฏิบัติงาน) ─────────────────────────────────
const WP_DOW = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
function wpSave() {
  localStorage.setItem(WPKEY, JSON.stringify({title:wpTitle, subtitle:wpSubtitle, start:wpStart, end:wpEnd, rows:wpRows, colW:wpColW, rowH:wpRowH, ops:wpOps}));
}
function applyWpLayout() {
  const cg = $('wp-colgroup'); if (!cg) return;
  cg.innerHTML = wpColW.map(w=>`<col style="width:${w}px">`).join('') + '<col style="width:66px">';
  const tbl = document.querySelector('#wp-print table.wp-table');
  if (tbl) tbl.style.width = (wpColW.reduce((a,b)=>a+b,0) + 66) + 'px';
  document.documentElement.style.setProperty('--wp-h', wpRowH + 'px');
}
function initWpResizers() {
  document.querySelectorAll('#tab-workplan .wp-resizer').forEach(h => {
    if (h._bound) return; h._bound = true;
    h.addEventListener('mousedown', e => {
      e.preventDefault(); e.stopPropagation();
      const ci = +h.dataset.col, startX = e.clientX, startW = wpColW[ci];
      const mm = ev => { wpColW[ci] = Math.max(60, Math.min(700, startW + (ev.clientX - startX))); applyWpLayout(); };
      const mu = () => { document.removeEventListener('mousemove', mm); document.removeEventListener('mouseup', mu); wpSave(); };
      document.addEventListener('mousemove', mm); document.addEventListener('mouseup', mu);
    });
  });
}
function isoOf(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function buildWpRows() {
  // preserve manual edits: imported rows by ppmPid+date, blank-day rows by iso
  const oldDay = {}, oldByKey = {};
  wpRows.forEach(r => { if (r.ppmPid!=null) oldByKey[r.ppmPid+'|'+r.iso] = r; else if (r.iso) oldDay[r.iso] = r; });
  const [sy,sm,sd] = wpStart.split('-').map(Number);
  const [ey,em,ed] = wpEnd.split('-').map(Number);
  let d = new Date(sy, sm-1, sd); const end = new Date(ey, em-1, ed);
  const rows = []; let guard = 0;
  while (d <= end && guard++ < 400) {
    const iso = isoOf(d), day = WP_DOW[d.getDay()];
    const date = `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;
    // auto-pull Plan PM&AN for every day from Start to END (inclusive)
    const acts = (ppmRecords||[]).filter(a => { if (!a.start) return false; const e = a.end || a.start; return iso >= a.start && iso <= e; });
    if (acts.length) {
      acts.forEach(a => {
        const prev = oldByKey[a.pid+'|'+iso];
        rows.push({ iso, day, date, ppmPid: a.pid,
          detail:  prev ? prev.detail  : [a.type, a.round, a.activity].filter(Boolean).join(' '),
          project: prev ? prev.project : (a.plant||''),
          operators: prev && Array.isArray(prev.operators) ? prev.operators : [],
          remark:  prev ? prev.remark  : (a.team||''),
        });
      });
    } else {
      const ex = oldDay[iso];
      rows.push({ iso, day, date,
        detail: ex?ex.detail:'', project: ex?ex.project:'',
        operators: ex && Array.isArray(ex.operators) ? ex.operators : (ex && ex.operator ? [ex.operator] : []),
        remark: ex?ex.remark:'' });
    }
    d.setDate(d.getDate()+1);
  }
  wpRows = rows;
}
function wpInit() {
  try {
    const raw = lsGet(WPKEY);
    if (!raw) throw 0;
    const d = JSON.parse(raw);
    wpTitle=d.title||''; wpSubtitle=d.subtitle||'Maintenance'; wpStart=d.start||''; wpEnd=d.end||''; wpRows=d.rows||[];
    if (Array.isArray(d.colW) && d.colW.length===5) wpColW = d.colW;
    if (d.rowH) wpRowH = d.rowH;
    if (Array.isArray(d.ops)) wpOps = d.ops;
  } catch(e) {
    const t = new Date(); const offMon = (t.getDay()+6)%7;
    const mon = new Date(t); mon.setDate(t.getDate()-offMon);
    const sun = new Date(mon); sun.setDate(mon.getDate()+6);
    wpStart = isoOf(mon); wpEnd = isoOf(sun);
    wpTitle = 'แผนปฏิบัติงานประจำเดือน ' + String(mon.getMonth()+1).padStart(2,'0') + '-' + mon.getFullYear();
    wpSubtitle = 'Maintenance';
    buildWpRows(); wpSave();
  }
  wpRows.forEach(r => {
    if (r.project == null) r.project = '';
    if (!Array.isArray(r.operators)) r.operators = r.operator ? [r.operator] : [];
  });
  // seed operator-name dropdown list from Job Log operators + any used names
  if (!wpOps.length) wpOps = [...new Set([...(options.operator||[]), ...wpRows.flatMap(r=>r.operators||[])].filter(Boolean))];
  $('wp-title').value = wpTitle; $('wp-sub').value = wpSubtitle;
  $('wp-start').value = wpStart; $('wp-end').value = wpEnd;
  $('wp-rowh').value = wpRowH;
  applyWpLayout(); initWpResizers();
}
function holidayName(r) {
  if (r.iso) {
    const h = hdRecords.find(x => x.date === r.iso);
    if (h) return h.name || 'วันหยุด';
    const [y,m,d] = r.iso.split('-').map(Number);
    const wd = new Date(y, m-1, d).getDay();
    if (wd === 0 || wd === 6) return 'วันหยุด';
  } else if (r.day === 'เสาร์' || r.day === 'อาทิตย์') { return 'วันหยุด'; }
  return '';
}
function isHoliday(r) { return holidayName(r) !== ''; }
function renderWorkplan() {
  renderHolidays();
  $('wp-title-h').textContent = wpTitle || 'แผนปฏิบัติงาน';
  $('wp-sub-h').textContent   = wpSubtitle || '';
  if (!wpRows.length) { $('wp-tbody').innerHTML = '<tr><td colspan="6" class="empty">กด "สร้างตารางตามวันที่" หรือ "เพิ่มแถว"</td></tr>'; return; }
  let html = '';
  for (let i = 0; i < wpRows.length; ) {
    const r = wpRows[i];
    let span = 1;
    if (r.iso) { while (i+span < wpRows.length && wpRows[i+span].iso === r.iso) span++; }
    const hname = holidayName(r), hc = hname ? ' wp-holiday' : '';
    for (let j = 0; j < span; j++) {
      const idx = i+j, rr = wpRows[idx];
      html += `<tr class="wp-row${hc}" data-iso="${esc(rr.iso)}">`;
      if (j === 0) {
        html += `<td class="wp-daycell${hc}"${span>1?` rowspan="${span}"`:''}>
          <div class="wp-cell wp-day"  contenteditable data-i="${idx}" data-f="day"  oninput="wpEdit(this)">${esc(rr.day)}</div>
          <div class="wp-cell wp-date" contenteditable data-i="${idx}" data-f="date" oninput="wpEdit(this)">${esc(rr.date)}</div>
          ${hname?`<div class="wp-holtag">${esc(hname)}</div>`:''}
        </td>`;
      }
      html += `<td><div class="wp-cell" contenteditable data-i="${idx}" data-f="detail"   oninput="wpEdit(this)">${esc(rr.detail)}</div></td>`;
      html += `<td><div class="wp-cell" contenteditable data-i="${idx}" data-f="project"  oninput="wpEdit(this)">${esc(rr.project||'')}</div></td>`;
      html += `<td class="wp-opcell">${opBoxes(idx, rr.operators)}</td>`;
      html += `<td><div class="wp-cell" contenteditable data-i="${idx}" data-f="remark"   oninput="wpEdit(this)">${esc(rr.remark)}</div></td>`;
      html += `<td class="wp-noprint" style="text-align:center;white-space:nowrap">
        <button class="btn-edit" title="เพิ่มงานในวันนี้" onclick="addWpItem(${idx})">＋</button>
        <button class="btn-del"  title="ลบแถวนี้" onclick="delWpRow(${idx})">🗑️</button></td>`;
      html += `</tr>`;
    }
    i += span;
  }
  $('wp-tbody').innerHTML = html;
}
function wpEdit(el) { wpRows[+el.dataset.i][el.dataset.f] = el.innerText; wpSave(); }
// Operator field: up to 4 separate name boxes per row
function opSelect(rowIdx, oi, cur) {
  const names = [...wpOps]; if (cur && !names.includes(cur)) names.unshift(cur);
  return `<select class="wp-opsel" data-i="${rowIdx}" data-oi="${oi}" onchange="wpOpSel(this)">
    <option value="">— เลือก —</option>
    ${names.map(n=>`<option value="${esc(n)}"${n===cur?' selected':''}>${esc(n)}</option>`).join('')}
    <option value="__add__">➕ เพิ่มชื่อใหม่…</option>
  </select>`;
}
function opBoxes(rowIdx, ops) {
  ops = ops || [];
  let h = '<div class="wp-ops">';
  ops.forEach((nm, oi) => {
    h += `<div class="wp-opbox">${opSelect(rowIdx, oi, nm)}<button class="wp-opdel wp-noprint" title="ลบช่อง" onclick="delOp(${rowIdx},${oi})">✕</button></div>`;
  });
  if (ops.length < 4) h += `<button class="wp-opadd wp-noprint" title="เพิ่มช่องชื่อ (สูงสุด 4)" onclick="addOp(${rowIdx})">＋</button>`;
  return h + '</div>';
}
function wpOpSel(el) {
  const i = +el.dataset.i, oi = +el.dataset.oi;
  if (el.value === '__add__') {
    const nm = (prompt('➕ เพิ่มชื่อผู้ปฏิบัติงานใหม่:')||'').trim();
    if (nm) { if (!wpOps.includes(nm)) wpOps.push(nm); wpRows[i].operators[oi] = nm; wpSave(); renderWorkplan(); }
    else { el.value = wpRows[i].operators[oi] || ''; }
    return;
  }
  wpRows[i].operators[oi] = el.value; wpSave();
}
function addOp(i) { if (wpRows[i].operators.length < 4) { wpRows[i].operators.push(''); wpSave(); renderWorkplan(); } }
function delOp(i, oi) { wpRows[i].operators.splice(oi, 1); wpSave(); renderWorkplan(); }
function addWpItem(idx) {
  const r = wpRows[idx];
  wpRows.splice(idx+1, 0, { iso:r.iso, day:r.day, date:r.date, detail:'', project:'', operators:[], remark:'' });
  wpSave(); renderWorkplan();
}
function genWorkplan() {
  const s = $('wp-start').value, e = $('wp-end').value;
  if (!s || !e) { alert('กรุณาเลือกวันที่เริ่มและสิ้นสุด'); return; }
  if (s > e) { alert('วันที่เริ่มต้องไม่เกินวันสิ้นสุด'); return; }
  wpStart = s; wpEnd = e;
  // title follows the selected period (only if still on the default pattern)
  if (!wpTitle || wpTitle.startsWith('แผนปฏิบัติงานประจำเดือน')) {
    const [y,m] = s.split('-');
    wpTitle = 'แผนปฏิบัติงานประจำเดือน ' + m + '-' + y;
    $('wp-title').value = wpTitle;
  }
  buildWpRows(); wpSave(); renderWorkplan();
}
function addWpDate() {
  const v = $('wp-adddate').value;
  if (!v) { alert('กรุณาเลือกวันที่ที่ต้องการเพิ่ม'); return; }
  const [y,m,d] = v.split('-').map(Number); const dt = new Date(y, m-1, d);
  const row = { iso:v, day:WP_DOW[dt.getDay()],
    date:`${String(d).padStart(2,'0')}/${String(m).padStart(2,'0')}/${y}`,
    detail:'', project:'', operators:[], remark:'' };
  let pos = wpRows.length;
  for (let i=0;i<wpRows.length;i++) { if (wpRows[i].iso && wpRows[i].iso > v) { pos = i; break; } }
  wpRows.splice(pos, 0, row);
  wpSave(); renderWorkplan();
}
function delWpRow(i) {
  wpRows.splice(i, 1); wpSave(); renderWorkplan();
}
function exportWorkplanPDF() {
  const ps = $('wp-pstart').value, pe = $('wp-pend').value;
  // hide rows outside the chosen print range (rows with a date only)
  document.querySelectorAll('#wp-tbody tr').forEach(tr => {
    const iso = tr.dataset.iso || '';
    let hide = false;
    if ((ps || pe) && iso) { if (ps && iso < ps) hide = true; if (pe && iso > pe) hide = true; }
    tr.classList.toggle('wp-printhide', hide);
  });
  window.print();
}

// ── Annual Holidays (วันหยุดประจำปี) ──────────────────────────
function hdLoad() { try { const r = lsGet(HDKEY); hdRecords = r ? JSON.parse(r) : []; } catch(e) { hdRecords = []; } }
function hdSave() { lsSave(HDKEY, JSON.stringify(hdRecords)); }
function hdInit() { hdLoad(); $('hd-date').value = today(); }
function renderHolidays() {
  if (!$('hd-list')) return;
  hdRecords.sort((a,b)=>a.date.localeCompare(b.date));
  $('hd-list').innerHTML = hdRecords.length ? hdRecords.map(h => {
    const [y,m,d] = h.date.split('-').map(Number);
    return `<span class="hd-chip">${String(d).padStart(2,'0')}/${String(m).padStart(2,'0')}/${y} — ${esc(h.name)}<button title="ลบ" onclick="delHoliday('${h.date}')">✕</button></span>`;
  }).join('') : '<span class="hint">ยังไม่มีวันหยุดที่เพิ่มเอง</span>';
}
function addHoliday() {
  const date = $('hd-date').value, name = $('hd-name').value.trim();
  if (!date) { alert('กรุณาเลือกวันที่'); return; }
  if (hdRecords.some(h=>h.date===date)) { alert('มีวันหยุดของวันนี้อยู่แล้ว'); return; }
  hdRecords.push({ date, name: name || 'วันหยุด' });
  hdSave(); $('hd-name').value = '';
  renderHolidays(); renderWorkplan();   // sync red colour into the plan immediately
}
function delHoliday(date) {
  hdRecords = hdRecords.filter(h=>h.date!==date);
  hdSave(); renderHolidays(); renderWorkplan();
}

// ── Plan PM & AN (CRUD) ───────────────────────────────────────
let ppmRecords=[], ppmNextId=1, ppmEditId=null;
let ppmProj='', ppmSrch='', ppmYear='', ppmMonth='', ppmType='', ppmOwner='', ppmStatus='', ppmActivity='';
let ppmChart=null, ppmBudgetChart=null;
const PPMKEY = 'greenergy_planpm_v1';
const PPM_MN = ['','ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function ppmLoad() {
  try {
    const r = lsGet(PPMKEY);
    if (r) ppmRecords = JSON.parse(r);
    else ppmRecords = (window.PLANPM||[]).map((p,i)=>({pid:i+1, ...p}));
  } catch(e) { ppmRecords = (window.PLANPM||[]).map((p,i)=>({pid:i+1, ...p})); }
  if (!ppmRecords.some(p=>p.pid)) ppmRecords = ppmRecords.map((p,i)=>({pid:i+1, ...p}));
  ppmRecords.forEach(r => { if (r.year == null) r.year = r.start ? (parseInt(String(r.start).slice(0,4))||2026) : 2026; });
  ppmNextId = Math.max(0, ...ppmRecords.map(p=>p.pid||0)) + 1;
}
function ppmSaveStore() { if (typeof pvSubSync === "function") pvSubSync(); ppmRoundSync(); lsSave(PPMKEY, JSON.stringify(ppmRecords)); }
function ppmTypeChip(t) {
  const m = {QPM:'b-done', AN:'b-blue', PPM:'b-medium'};
  return t ? `<span class="badge ${m[t]||'b-pending'}">${esc(t)}</span>` : '<span style="color:#ccc">–</span>';
}
function planpmInit() {
  ppmLoad();
  dataUnify();
  const owners = uniq(ppmRecords.map(r=>r.owner)).sort();
  const types  = uniq(ppmRecords.map(r=>r.type)).sort();
  const acts   = uniq(ppmRecords.map(r=>r.activity)).sort();
  const years = [...new Set(ppmRecords.map(r=>r.year).filter(Boolean))].sort();
  $('ppm-fyear').innerHTML  = '<option value="">ทุกปี</option>' + years.map(y=>`<option>${y}</option>`).join('');
  $('ppm-fmonth').innerHTML = '<option value="">ทุกเดือน</option>' + Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1}. ${PPM_MN[i+1]}</option>`).join('');
  $('ppm-ftype').innerHTML  = '<option value="">ทุกประเภท</option>' + types.map(t=>`<option>${esc(t)}</option>`).join('');
  $('ppm-fowner').innerHTML = '<option value="">ทุก Owner</option>' + owners.map(o=>`<option>${esc(o)}</option>`).join('');
  ppmProjOpts();
  $('ppm-factivity').innerHTML = '<option value="">ทุก Activity</option>' + acts.map(a=>`<option>${esc(a)}</option>`).join('');
  // seed managed option lists for the form (persisted in options)
  if (!Array.isArray(options.ppmProject))  options.ppmProject  = [];
  if (!Array.isArray(options.ppmOwner))    options.ppmOwner    = uniq([...ppmRecords.map(r=>r.owner), ...(pjRecords||[]).map(p=>p.owner)]).sort();
  if (!Array.isArray(options.ppmActivity)) options.ppmActivity = uniq(ppmRecords.map(r=>r.activity)).sort();
  if (!Array.isArray(options.ppmType))     options.ppmType     = uniq(['QPM','AN','PPM', ...ppmRecords.map(r=>r.type)]);
  if (!Array.isArray(options.ppmStatus))   options.ppmStatus   = ['ยังไม่เริ่ม','กำลังดำเนินการ','เสร็จแล้ว','เลื่อน'];
  if (!Array.isArray(options.ppmOperator)) options.ppmOperator = uniq([...(options.operator||[]), ...ppmRecords.flatMap(opsOf)]).sort();
  if (!Array.isArray(options.ppmTeam))     options.ppmTeam     = uniq(ppmRecords.map(r=>r.team)).sort();
  saveOpts();
}
// ตัวกรอง Project (v1.26) — แสดงเป็น Project code • เลือก Owner แล้วเหลือเฉพาะโครงการของ Owner นั้น (v1.27)
function ppmProjOpts() {
  const ps = uniq(ppmRecords.filter(r => !ppmOwner || r.owner === ppmOwner).map(r => r.plant)).filter(Boolean).sort((a, b) => pmProj(a).localeCompare(pmProj(b), 'th'));
  if (ppmProj && !ps.includes(ppmProj)) ppmProj = '';
  $('ppm-fproject').innerHTML = '<option value="">ทุก Project</option>' + ps.map(p => `<option value="${esc(p)}"${p === ppmProj ? ' selected' : ''} title="${esc(p)}">${esc(pmProj(p))}</option>`).join('');
}
function fillPpmOwner(cur) {
  const list = uniq([...(options.ppmOwner||[]), ...(pjRecords||[]).map(p=>p.owner), ...ppmRecords.map(r=>r.owner)]).sort();
  if (cur && !list.includes(cur)) list.unshift(cur);
  $('pp-owner').innerHTML = '<option value="">— เลือก Owner —</option>' + list.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)}</option>`).join('');
}
function fillPpmProject(cur) {
  const ow = $('pp-owner').value, seen = new Set(), names = [];
  const add = n => { if (n && !seen.has(n)) { seen.add(n); names.push(n); } };
  const all = () => { (pjRecords||[]).forEach(p => add(p.name)); (options.ppmProject||[]).forEach(add); };
  if (ow) { (pjRecords||[]).filter(p=>p.owner===ow).forEach(p=>add(p.name)); ppmRecords.filter(r=>r.owner===ow).forEach(r=>add(r.plant)); if (!names.length) all(); }
  else all();
  if (cur && !seen.has(cur)) names.unshift(cur);
  $('pp-plant').innerHTML = '<option value="">— เลือก Project —</option>' +
    names.map(n=>`<option value="${esc(n)}"${n===cur?' selected':''}>${esc(pjOptLabel(n))}</option>`).join('');
}
function ppmStatusOf(r) { return r.status || (r.progress>=1 ? 'เสร็จแล้ว' : r.progress>0 ? 'กำลังดำเนินการ' : 'ยังไม่เริ่ม'); }
function ppmProgChange(k) {                       // Progress → สถานะอัตโนมัติ (ยกเว้นเลือก “เลื่อน” ไว้)
  const st = $('pp-status-' + k); if (st.value === 'เลื่อน') return;
  const v = +$('pp-progress-' + k).value || 0, want = v>=100 ? 'เสร็จแล้ว' : v>0 ? 'กำลังดำเนินการ' : 'ยังไม่เริ่ม';
  if ([...st.options].some(o=>o.value===want)) st.value = want;
}
function ppmOwnerChange() { fillPpmProject($('pp-plant').value); ppmAutofillAll(); }
function ppmFillProjInfo(name, force) {
  const p = (pjRecords||[]).find(x=>x.name===name); if (!p) return;
  const set = (id,v) => { if (force || !$(id).value) $(id).value = v ?? ''; };
  set('pp-ptype', p.type); set('pp-region', p.region); set('pp-province', p.province);
  if (force || !$('pp-cap').value) $('pp-cap').value = p.capacity ?? '';
  if (force) $('pp-unit').value = p.unit || 'MW.';
}
// ═══ ฟอร์มเพิ่มงาน PM&AN: กล่อง PM&AN เพิ่ม/ลบได้หลายงานในครั้งเดียว ═══
const PPM_ROW_SEL = /^pp-(type|activity|team|status)-\d+$/;
const PPM_FIELD_PREFIX = {ppmType:'pp-type', ppmActivity:'pp-activity', ppmTeam:'pp-team', ppmStatus:'pp-status'};
let ppRowSeq = 0;
function ppmRowIds() { return [...document.querySelectorAll('#pp-rows .ppm-row')].map(e => e.dataset.k); }
function fillPpmYearEl(el, cur) {
  const ys = []; for (let y=2024; y<=2032; y++) ys.push(y);
  if (cur && !ys.includes(+cur)) ys.push(+cur);
  ys.sort((a,b)=>a-b);
  el.innerHTML = ys.map(y=>`<option value="${y}"${+cur===y?' selected':''}>${y}</option>`).join('');
}
function fillPpmStatus(el, cur) {
  const sl = [...options.ppmStatus]; if (cur && !sl.includes(cur)) sl.unshift(cur);
  el.innerHTML = sl.map(v=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(v)}</option>`).join('');
}
function ppmRefreshField(field, originId, originVal) {   // อัปเดตรายการตัวเลือกในทุกแถวพร้อมกัน
  const pre = PPM_FIELD_PREFIX[field]; if (!pre) return;
  ppmRowIds().forEach(k => {
    const id = `${pre}-${k}`, el = $(id), cur = id === originId ? originVal : el.value;
    if (field === 'ppmStatus') fillPpmStatus(el, cur || options.ppmStatus[0]); else fillManaged(id, options[field], cur);
  });
}
function ppmCalcEnd(k) {
  const s = $('pp-start-' + k).value, d = +$('pp-days-' + k).value;
  if (!s) { $('pp-end-' + k).value = '-'; return; }   // v1.39: ไม่มีวัน Start → END เป็น -
  if (s && d>0) { const dt = new Date(s); dt.setDate(dt.getDate()+d-1); $('pp-end-' + k).value = isoOf(dt); }
}
function ppmNorm(x) { return String(x||'').replace(/\s+/g,' ').trim().toLowerCase(); }
function ppmBoqLookup(plant, act) {
  const p = (pjRecords||[]).find(x=>ppmNorm(x.name)===ppmNorm(plant));
  if (!p) return {p:null, e:null};
  const e = Array.isArray(p.boq) ? p.boq.find(b=>ppmNorm(b.activity)===ppmNorm(act)) : null;
  return {p, e};
}
// ดึง BOQ จาก Project list OM ตาม Project + Activity (ไม่ทับค่าที่ผู้ใช้พิมพ์เอง)
function ppmAutofillBOQ(k, force) {
  const inp = $('pp-budget-' + k), hint = $('pp-boqhint-' + k); if (!inp) return;
  const plant = $('pp-plant').value, act = $('pp-activity-' + k).value;
  const setHint = (t, cls) => { if (hint) { hint.textContent = t; hint.className = 'boq-hint ' + (cls||''); } };
  if (!plant || !act) { setHint(!plant ? 'เลือก Project เพื่อดึง BOQ' : 'เลือก Activity เพื่อดึง BOQ'); return; }
  const {p, e} = ppmBoqLookup(plant, act);
  if (!p) { setHint('ไม่พบ Project ใน Project list OM', 'warn'); return; }
  if (!e || e.amount === '' || e.amount == null) { setHint(`ไม่มี BOQ ของ “${act}” ใน ${plant} (Project list OM) — กรอกเองได้`, 'warn'); return; }
  const blank = inp.value === '' || +inp.value === 0;
  if (force || blank || inp.dataset.auto === '1') { inp.value = e.amount; inp.dataset.auto = '1'; setHint(`✔ ดึงจาก Project list OM: ${plant} / ${act}`, 'ok'); }
  else if (+inp.value !== +e.amount) setHint(`แก้ไขเอง (BOQ ใน Project list OM = ${Number(e.amount).toLocaleString()}) • `, 'warn'), hint.insertAdjacentHTML('beforeend', `<a href="#" onclick="ppmAutofillBOQ(${k},true);return false">↺ ใช้ค่าจาก Project list OM</a>`);
  else { inp.dataset.auto = '1'; setHint(`✔ ตรงกับ Project list OM: ${plant} / ${act}`, 'ok'); }
}
function ppmAutofillAll() { ppmRowIds().forEach(k => ppmAutofillBOQ(k)); }
function ppmOptRow(id, field, label, extra) {
  return `<div class="opt-row"><select id="${id}"${extra||''}></select><button type="button" class="btn-add-opt" title="เพิ่ม ${label}" onclick="addOpt('${field}','${label}','${id}')">＋</button><button type="button" class="btn-del-opt" title="ลบรายการที่เลือก" onclick="delOpt('${field}','${label}','${id}')">✕</button></div>`;
}
function ppmRowHtml(k) {
  const g = (l, inner) => `<div class="form-group"><label>${l}</label>${inner}</div>`;
  const months = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'].map((m,i)=>`<option value="${i+1}">${i+1}. ${m}</option>`).join('');
  return `<div class="ppm-row" data-k="${k}">
    <div class="ppm-row-h"><b class="ppm-row-n"></b><button type="button" class="btn-del-row" title="ลบงานนี้" onclick="ppmDelRow(${k})">🗑 ลบงานนี้</button></div>
    <div class="form-grid cols-4">
      ${g('PM&AN', ppmOptRow(`pp-type-${k}`,'ppmType','PM&AN'))}
      ${g('Activity', ppmOptRow(`pp-activity-${k}`,'ppmActivity','Activity',` onchange="ppmAutofillBOQ(${k})"`))}
      ${g('Work Order (GRN) <span class="lbl-hint">ว่าง = อัตโนมัติ</span>', `<input type="text" id="pp-wo-${k}" placeholder="GRN-YYMM-001">`)}
      ${g('Round <span class="lbl-hint">(อัตโนมัติ)</span>', `<input type="text" id="pp-round-${k}" placeholder="อัตโนมัติ" readonly style="background:#f1efe9" title="ระบบให้เลขรอบเองตามวันที่ของงาน">`)}
      ${g('ปี (Year)', `<select id="pp-year-${k}"></select>`)}
      ${g('เดือน', `<select id="pp-month-${k}">${months}</select>`)}
      ${g('Start', `<input type="date" id="pp-start-${k}" onchange="ppmCalcEnd(${k})">`)}
      ${g('Days', `<input type="number" id="pp-days-${k}" min="0" placeholder="จำนวนวัน" onchange="ppmCalcEnd(${k})">`)}
      ${g('END <span class="lbl-hint">(Start + Days)</span>', `<input type="text" id="pp-end-${k}" value="-" readonly style="background:#f1efe9">`)}
      ${g('BOQ (฿) <span class="lbl-hint">(เชื่อมจาก Project list OM)</span>', `<input type="number" id="pp-budget-${k}" min="0" step="0.01" oninput="this.dataset.auto='';ppmAutofillBOQ(${k})"><div class="boq-hint" id="pp-boqhint-${k}"></div>`)}
      ${g('Actual (฿)', `<input type="number" id="pp-actual-${k}" min="0" step="0.01">`)}
      ${g('Progress (%)', `<input type="number" id="pp-progress-${k}" min="0" max="100" placeholder="0–100" oninput="ppmProgChange(${k})">`)}
      ${g('สถานะ <span class="lbl-hint">(มี “เลื่อน”)</span>', ppmOptRow(`pp-status-${k}`,'ppmStatus','สถานะ'))}
      ${g('Subcontractor', ppmOptRow(`pp-team-${k}`,'ppmTeam','Subcontractor'))}
      ${g('Operator <span class="lbl-hint">(ทำหลายคน — เพิ่มช่องได้)</span>', `<div class="ops-box" id="pp-ops-${k}"></div>`)}
    </div>
  </div>`;
}
function ppmRenumber() {
  const ks = ppmRowIds();
  document.querySelectorAll('#pp-rows .ppm-row-n').forEach((e,i) => { e.textContent = `🛠️ งานที่ ${i+1}`; });
  const c = $('pp-row-count'); if (c) c.textContent = ks.length > 1 ? `(${ks.length} งาน)` : '';
  document.querySelectorAll('#pp-remarks .pp-rm-l').forEach((e,i) => { e.textContent = `งานที่ ${i+1}`; e.style.display = ks.length > 1 ? '' : 'none'; });
  document.querySelectorAll('#pp-rows .btn-del-row').forEach(b => { b.style.visibility = ks.length > 1 ? 'visible' : 'hidden'; });
}
function ppmAddRow(rec) {
  const prev = ppmRowIds().slice(-1)[0], k = ++ppRowSeq, w = document.createElement('div');
  w.innerHTML = ppmRowHtml(k); $('pp-rows').appendChild(w.firstElementChild);
  $('pp-remarks').insertAdjacentHTML('beforeend', `<div class="form-group full pp-rm" data-k="${k}"><label class="pp-rm-l">Remark (หมายเหตุ)</label><textarea id="pp-remark-${k}" rows="2" placeholder="หมายเหตุเพิ่มเติม..."></textarea></div>`);   // Remark อยู่ใต้กล่องงานย่อย (v1.28)
  const pv = id => prev ? $(`${id}-${prev}`).value : '';
  const d = rec ? null : {year: pv('pp-year') || ppmYear || 2026, month: pv('pp-month') || (new Date().getMonth()+1), type: pv('pp-type') || 'QPM', team: pv('pp-team'), ops: prev ? opsGet('pp-ops-' + prev) : []};
  fillPpmYearEl($('pp-year-' + k), rec ? rec.year : d.year);
  $('pp-month-' + k).value = rec ? rec.month : d.month;
  fillManaged('pp-type-' + k,     options.ppmType,     rec ? rec.type     : d.type);
  fillManaged('pp-activity-' + k, options.ppmActivity, rec ? rec.activity : '');
  fillManaged('pp-team-' + k,     options.ppmTeam,     rec ? rec.team     : d.team);
  opsInit('pp-ops-' + k, rec ? opsOf(rec) : d.ops);
  fillPpmStatus($('pp-status-' + k), rec ? ppmStatusOf(rec) : 'ยังไม่เริ่ม');
  if (rec) {
    $('pp-wo-' + k).value = rec.workOrder || '';
    $('pp-round-' + k).value = rec.round ? rec.round + (rec.roundTotal ? '/' + rec.roundTotal : '') : ''; $('pp-start-' + k).value = rec.start || ''; $('pp-days-' + k).value = rec.days ?? '';
    $('pp-end-' + k).value = rec.start && rec.end ? rec.end : '-'; $('pp-budget-' + k).value = rec.budget ?? ''; $('pp-actual-' + k).value = rec.actual ?? '';
    $('pp-progress-' + k).value = Math.round((rec.progress||0)*100); $('pp-remark-' + k).value = rec.remark || '';
  } else { $('pp-progress-' + k).value = 0; }
  ppmAutofillBOQ(k);
  ppmRenumber(); ppSubRender();
  if (!rec && prev) $('pp-rows').lastElementChild.scrollIntoView({behavior:'smooth', block:'nearest'});
  return k;
}
function ppmDelRow(k) {
  if (ppmRowIds().length <= 1) return;
  const el = document.querySelector(`#pp-rows .ppm-row[data-k="${k}"]`); if (el) el.remove(); const rm = document.querySelector(`#pp-remarks .pp-rm[data-k="${k}"]`); if (rm) rm.remove(); ppmRenumber(); ppSubRender();
}
function buildPpmSelects(rec) {                  // เฉพาะส่วน Project (Owner → Project)
  $('pp-plant').dataset.as = (rec && rec.projectAs) || '';
  fillPpmOwner(rec ? rec.owner : '');
  fillPpmProject(rec ? rec.plant : '');
}
function ppmProjectChange(el) {
  const p = (pjRecords||[]).find(x=>x.name===el.value);
  if (!p) return;
  ppmFillProjInfo(el.value, true);
  if (p.owner) { fillPpmOwner(p.owner); }
  ppmAutofillAll(); ppSubRender();
}
function ppmFiltered() {
  return ppmRecords.filter(r => {
    if (ppmSrch     && !woHit(JSON.stringify(r) + ' ' + pmProj(r.plant), ppmSrch)) return false;
    if (ppmYear     && r.year  !== +ppmYear)  return false;
    if (ppmMonth    && r.month !== +ppmMonth) return false;
    if (ppmType     && r.type  !== ppmType)   return false;
    if (ppmOwner    && r.owner !== ppmOwner)  return false;
    if (ppmProj     && r.plant !== ppmProj)   return false;
    if (ppmActivity && r.activity !== ppmActivity) return false;
    if (ppmStatus)  { const sv = ppmStatusOf(r), st = sv==='เลื่อน'?'postponed':sv==='เสร็จแล้ว'?'done':sv==='กำลังดำเนินการ'?'inprog':'pending'; if (st !== ppmStatus) return false; }
    return true;
  });
}
// Round อัตโนมัติ (v1.21): เรียงงานตามวันที่ในแต่ละกลุ่ม แล้วให้เลขรอบ 1, 2, 3 … / จำนวนงานในกลุ่ม
// กลุ่ม = โครงการ + ประเภท — QPM นับรวมทุก Activity, AN/PPM แยกตาม Activity • คืนจำนวนงานที่เลขรอบเปลี่ยน
// เลขรอบนับแยกตาม Activity ทั้ง QPM และ AN (v1.29) — Inspection & Cleaning กับ Thermography ของรอบเดียวกันได้เลขรอบเดียวกัน
function ppmRoundSync() {
  const grp = {}, key = r => [r.plant || '', r.type || '', String(r.activity || '').replace(/\s+/g, ' ').trim().toLowerCase()].join('|');
  const dt = r => String(r.planDate || r.start || `${r.year}-${String(r.month).padStart(2, '0')}-15`);
  (ppmRecords || []).forEach(r => (grp[key(r)] = grp[key(r)] || []).push(r));
  let n = 0;
  Object.values(grp).forEach(list => {
    list.sort((a, b) => dt(a).localeCompare(dt(b)) || String(a.workOrder || '').localeCompare(String(b.workOrder || '')) || a.pid - b.pid);
    list.forEach((r, i) => { const rd = String(i + 1); if (r.round !== rd || r.roundTotal !== list.length) { r.round = rd; r.roundTotal = list.length; n++; } });
  });
  return n;
}
function ppmRoundMap() {
  ppmRoundSync();
  return new Map((ppmRecords || []).map(r => [r.pid, `${r.round}/${r.roundTotal}`]));
}
const ppmMonthTxt = r => r.month ? `${r.month}/${r.year || ''}`.replace(/\/$/, '') : '-';
function renderPlanPM() {
  pjMatchBadge();
  if (typeof pvApplyMode === 'function' && pvApplyMode()) return;
  const rows = ppmFiltered();
  $('ppm-total').textContent  = rows.length;
  $('ppm-qpm').textContent    = rows.filter(r=>r.type==='QPM').length;
  $('ppm-an').textContent     = rows.filter(r=>r.type==='AN').length;
  $('ppm-done').textContent   = rows.filter(r=>r.progress>=1).length;
  $('ppm-pct').textContent    = (rows.length ? Math.round(rows.reduce((s,r)=>s+(r.progress||0),0)/rows.length*100) : 0) + '%';
  $('ppm-budget').textContent = '฿' + Math.round(rows.reduce((s,r)=>s+(r.budget||0),0)).toLocaleString();
  $('ppm-count').textContent  = rows.length + ' รายการ';
  const rmap = ppmRoundMap();
  // v1.40: เรียงตามปี → เดือน → โครงการ → QPM ก่อน AN → Round (ครั้งที่) → Activity — ตรวจสอบและดูง่าย
  const tOrd = t => t === 'QPM' ? 0 : t === 'AN' ? 1 : 2;
  rows.sort((a, b) => (+a.year || 0) - (+b.year || 0) || (+a.month || 0) - (+b.month || 0) || pmProj(a.plant).localeCompare(pmProj(b.plant), 'th')
    || tOrd(a.type) - tOrd(b.type) || (parseInt(a.round) || 0) - (parseInt(b.round) || 0) || String(a.activity || '').localeCompare(String(b.activity || '')) || a.pid - b.pid);
  $('ppm-tbody').innerHTML = rows.length ? rows.map((r,i) => `
    <tr class="row-click" onclick="rowEdit(event,'ppm',${r.pid})" title="คลิกเพื่อแก้ไข">
      <td style="text-align:center;white-space:nowrap">${ppmMonthTxt(r)}</td>
      <td style="text-align:center">${i+1}</td>
      <td style="font-weight:600" title="${esc(r.plant)}">${esc(pmProj(r.plant))}</td>
      <td style="white-space:nowrap">${woCell(r.workOrder)}</td>
      <td style="text-align:right">${r.capacity?(+r.capacity).toFixed(4):'-'}</td>
      <td>${esc(r.owner)}</td>
      <td>${esc(r.activity)}</td>
      <td style="text-align:center">${ppmTypeChip(r.type)}</td>
      <td style="text-align:center;white-space:nowrap">${esc(rmap.get(r.pid))}</td>
      <td style="white-space:nowrap">${esc(r.start)||'-'}</td>
      <td style="white-space:nowrap">${r.start && r.end ? esc(r.end) : '-'}</td>
      <td style="text-align:center">${r.days||'-'}</td>
      <td style="text-align:right">${r.budget?Math.round(r.budget).toLocaleString():'-'}</td>
      <td style="text-align:right">${r.actual?Math.round(r.actual).toLocaleString():'-'}</td>
      <td style="min-width:96px">${progBar(Math.round((r.progress||0)*100))}${ppmStatusOf(r)==='เลื่อน'?'<span class="badge b-inprog" style="margin-top:3px">เลื่อน</span>':''}</td>
      <td>${esc(r.team)}</td>
      <td>${opsBr(r)}</td>
      <td style="white-space:nowrap">
        <button class="btn-edit" onclick="openEditPpm(${r.pid})">✏️</button>
        <button class="btn-del"  onclick="delPpm(${r.pid})">🗑️</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="18" class="empty">ไม่พบรายการ</td></tr>';

  // Monthly chart — 3 bars/เดือน: QPM (สำเร็จ/คงเหลือ) • AN (สำเร็จ/คงเหลือ) • เลื่อน (QPM+AN)
  const qd=[],qp=[],ad=[],ap=[],qx=[],ax=[];
  for (let i=0;i<12;i++){
    const m=i+1;
    const q=rows.filter(r=>r.month===m&&r.type==='QPM'); const a=rows.filter(r=>r.month===m&&r.type==='AN');
    const pp = r => ppmStatusOf(r)==='เลื่อน';
    const qX=q.filter(pp).length, aX=a.filter(pp).length;
    const qDone=q.filter(r=>!pp(r)&&r.progress>=1).length, aDone=a.filter(r=>!pp(r)&&r.progress>=1).length;
    qd.push(qDone); qx.push(qX); qp.push(q.length-qDone-qX); ad.push(aDone); ax.push(aX); ap.push(a.length-aDone-aX);
  }
  if (ppmChart) ppmChart.destroy();
  ppmChart = new Chart($('ppmChart').getContext('2d'), {
    type:'bar',
    data:{ labels:['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],
      datasets:[
        {label:'QPM สำเร็จ', data:qd, stack:'QPM', backgroundColor:'#35654E', borderRadius:2},
        {label:'QPM คงเหลือ',data:qp, stack:'QPM', backgroundColor:'#AFC9B8', borderRadius:2},
        {label:'QPM เลื่อน', data:qx, stack:'เลื่อน', backgroundColor:'#F0A030', borderRadius:2},
        {label:'AN สำเร็จ',  data:ad, stack:'AN',  backgroundColor:'#2E6DB4', borderRadius:2},
        {label:'AN คงเหลือ', data:ap, stack:'AN',  backgroundColor:'#B9D0EC', borderRadius:2},
        {label:'AN เลื่อน',  data:ax, stack:'เลื่อน', backgroundColor:'#E07B39', borderRadius:2},
      ] },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{legend:{position:'bottom',labels:{boxWidth:10,font:{size:10}}}},
      scales:{x:{stacked:true,grid:{display:false},ticks:{font:{size:10}}},y:{stacked:true,beginAtZero:true,grid:{color:'#f0ede8'},ticks:{font:{size:10},precision:0}}} }
  });

  // BOQ + Actual by Activity (grouped horizontal bars)
  const ab={}, aa={};
  rows.forEach(r=>{ if(r.activity){ ab[r.activity]=(ab[r.activity]||0)+(+r.budget||0); aa[r.activity]=(aa[r.activity]||0)+(+r.actual||0); } });
  const acts = Object.keys(ab).filter(a=>(ab[a]||0)+(aa[a]||0)>0).sort((x,y)=>((ab[y]||0)+(aa[y]||0))-((ab[x]||0)+(aa[x]||0))).slice(0,10);
  if (ppmBudgetChart) ppmBudgetChart.destroy();
  ppmBudgetChart = new Chart($('ppmBudgetChart').getContext('2d'), {
    type:'bar',
    data:{ labels:acts, datasets:[
      {label:'BOQ (฿)',    data:acts.map(a=>Math.round(ab[a]||0)), backgroundColor:'#35654E', borderRadius:3},
      {label:'Actual (฿)', data:acts.map(a=>Math.round(aa[a]||0)), backgroundColor:'#A9947A', borderRadius:3},
    ] },
    options:{ indexAxis:'y', responsive:true, maintainAspectRatio:false,
      plugins:{legend:{position:'bottom',labels:{boxWidth:10,font:{size:10}}}},
      scales:{x:{beginAtZero:true,grid:{color:'#f0ede8'},ticks:{font:{size:9}}},y:{grid:{display:false},ticks:{font:{size:10}}}} }
  });
}
// งานย่อยในฟอร์ม PM&AN (v1.28) — เพิ่ม / แก้ไข / ลบ งานย่อยของแต่ละ Activity • บันทึกแล้วใช้กับทุกรอบของ Project + ประเภท + Activity นั้น
// (เก็บรายการที่แก้ใน options.subTpl — pvSubSync ใช้เป็นแม่แบบแทนรายการจากไฟล์)
let ppSub = {};                                   // key `${plant}|${type}|${activity}` → { list:[{desc,act,o,actual,raw,x}], dirty }
const ppSk = s => String(s.desc || '') + '\u0001' + String(s.act || '');
function ppSubTpl(K) {
  const t = (options.subTpl || {})[K]; if (Array.isArray(t)) return t.map(x => ({ ...x }));
  const r = (ppmRecords || []).find(x => `${x.plant}|${x.type}|${x.activity}` === K && Array.isArray(x.subs) && x.subs.length);
  return r ? r.subs.map(s => ({ desc: s.desc, act: s.act })) : [];
}
function ppSubKeys() {
  const plant = $('pp-plant').value.trim(); if (!plant) return [];
  return uniq(ppmRowIds().map(k => { const a = actCanon($('pp-activity-' + k).value); return a ? `${plant}|${$('pp-type-' + k).value.trim() || 'QPM'}|${a}` : ''; }).filter(Boolean));
}
function ppSubRender() {
  const box = $('pp-subs'); if (!box) return;
  const old = ppmEditId ? (ppmRecords || []).find(x => x.pid === ppmEditId) : null, keys = ppSubKeys();
  keys.forEach(K => { if (ppSub[K]) return;
    const cur = old && `${old.plant}|${old.type}|${old.activity}` === K && Array.isArray(old.subs) ? old.subs : null;
    ppSub[K] = { dirty: false, list: (cur || ppSubTpl(K)).map(s => ({ desc: s.desc || '', act: s.act || '', o: ppSk(s), actual: cur ? String(s.actual || '') : '', raw: cur ? String(s.actual || '') : '', x: s })) }; });
  const withAct = false;   // วันที่ทำจริงลงที่หน้ารายโครงการ (ไม่แสดงในฟอร์ม)
  box.innerHTML = keys.length ? keys.map(K => {
    const [, type, act] = K.split('|'), S = ppSub[K], kq = esc(JSON.stringify(K));
    return `<div class="pp-sub-blk"><div class="pp-sub-h"><b>${esc(type)} • ${esc(act)}</b> <span class="lbl-hint">${S.list.length} รายการ${S.dirty ? ' • แก้ไขแล้ว (ใช้กับทุกรอบของ Activity นี้)' : ''}</span></div>
      <table class="pp-sub-t"><thead><tr><th class="c">#</th><th>รายละเอียดงานย่อย</th><th>Activity</th>${withAct ? '<th>วันที่ทำจริง</th>' : ''}<th></th></tr></thead><tbody>`
      + (S.list.length ? S.list.map((s, i) => `<tr><td class="c">${i + 1}</td>
        <td><input value="${esc(s.desc)}" placeholder="เช่น ตรวจสอบสภาพแผง" oninput='ppSubSet(${kq},${i},"desc",this.value)'></td>
        <td><input value="${esc(s.act)}" placeholder="เช่น Visual Inspect" oninput='ppSubSet(${kq},${i},"act",this.value)'></td>
        ${withAct ? `<td><input type="date" value="${pvIso(s.actual) ? esc(s.actual) : ''}" title="${s.raw && !pvIso(s.raw) ? 'ค่าเดิม: ' + esc(s.raw) : ''}" onchange='ppSubSet(${kq},${i},"actual",this.value,1)'></td>` : ''}
        <td class="c"><button type="button" class="pv-x" title="ลบงานย่อยนี้" onclick='ppSubDel(${kq},${i})'>✕</button></td></tr>`).join('')
        : `<tr><td colspan="${withAct ? 5 : 4}" class="empty">ยังไม่มีงานย่อย — กด “＋ เพิ่มงานย่อย”</td></tr>`)
      + `</tbody></table><button type="button" class="btn-add-jd" onclick='ppSubAdd(${kq})'>＋ เพิ่มงานย่อย</button></div>`;
  }).join('') : '<div class="lbl-hint">เลือก Project และ Activity ก่อน จึงจะแสดงงานย่อย</div>';
}
function ppSubSet(K, i, f, v, re) { const S = ppSub[K]; if (!S || !S.list[i]) return; S.list[i][f] = v; if (f !== 'actual') S.dirty = true; else S.actTouched = true; if (re) ppSubRender(); }
function ppSubAdd(K) { const S = ppSub[K]; if (!S) return; S.list.push({ desc: '', act: '', o: null, actual: '', raw: '' }); S.dirty = true; ppSubRender();
  const t = [...document.querySelectorAll('#pp-subs .pp-sub-blk')][ppSubKeys().indexOf(K)]; const ins = t && t.querySelectorAll('tbody tr:last-child input'); if (ins && ins[0]) ins[0].focus(); }
function ppSubDel(K, i) { const S = ppSub[K]; if (!S) return; S.list.splice(i, 1); S.dirty = true; ppSubRender(); }
// บันทึก: แม่แบบที่แก้ → ทุกรอบของ Activity นั้น (เก็บวันที่ทำจริงเดิมไว้) • งานที่กำลังแก้ → วันที่ทำจริงจากฟอร์ม
function ppSubApply(edited, k0) {
  let n = 0;
  Object.entries(ppSub).forEach(([K, S]) => {
    const list = S.list.map(s => ({ ...s, desc: s.desc.trim(), act: s.act.trim() })).filter(s => s.desc || s.act);
    if (S.dirty) {
      options.subTpl = options.subTpl || {}; options.subTpl[K] = list.map(s => ({ desc: s.desc, act: s.act }));
      (ppmRecords || []).filter(r => `${r.plant}|${r.type}|${r.activity}` === K).forEach(r => {
        const cur = Array.isArray(r.subs) ? r.subs : [];
        r.subs = list.map(s => { const o = cur.find(z => ppSk(z) === s.o) || cur.find(z => ppSk(z) === ppSk(s)); return { ...(o || {}), desc: s.desc, act: s.act, actual: o ? o.actual || '' : '' }; });
        if (!r.pmKey) r.webDates = true; n++;
      });
    }
    if (edited && `${edited.plant}|${edited.type}|${edited.activity}` === K && (S.dirty || S.actTouched || k0 !== K)) {
      edited.subs = list.map(s => { const o = (edited.subs || []).find(z => ppSk(z) === ppSk(s)) || {}; return { ...o, desc: s.desc, act: s.act, actual: s.actual || (!pvIso(s.raw) ? s.raw : '') }; });
      if (!edited.pmKey) edited.webDates = true;
      if (S.actTouched) pvRecalc(edited);
    }
  });
  return n;
}
function openAddPpm() {
  ppmEditId = null;
  $('ppm-title').textContent = '➕ เพิ่มงาน PM & AN';
  $('ppm-form').reset(); $('ppm-modal').classList.remove('ppm-edit');
  buildPpmSelects(null);
  ['pp-ptype','pp-region','pp-province'].forEach(id => { $(id).value = ''; });
  $('pp-unit').value = 'MW.';
  ppSub = {}; $('pp-remarks').innerHTML = ''; $('pp-rows').innerHTML = ''; ppmAddRow(null);
  $('ppm-modal').classList.add('open');
}
function openEditPpm(pid) {
  const p = ppmRecords.find(x=>x.pid===pid); if (!p) return;
  ppmEditId = pid;
  $('ppm-title').textContent = '✏️ แก้ไขงาน PM & AN';
  $('ppm-modal').classList.add('ppm-edit');
  buildPpmSelects(p);
  $('pp-cap').value = p.capacity; $('pp-unit').value = p.unit || 'MW.';
  $('pp-ptype').value = p.ptype||''; $('pp-region').value = p.region||''; $('pp-province').value = p.province||'';
  ppmFillProjInfo(p.plant, false);
  ppSub = {}; $('pp-remarks').innerHTML = ''; $('pp-rows').innerHTML = ''; ppmAddRow(p);
  $('ppm-modal').classList.add('open');
}
function closePpm() { $('ppm-modal').classList.remove('open'); }
function savePpm() {
  const plant = $('pp-plant').value.trim();
  if (!plant) { alert('กรุณาเลือก/ระบุ Project'); return; }
  const numOr = v => { const f=parseFloat(v); return isNaN(f)?'':(f===Math.trunc(f)?Math.trunc(f):f); };
  const owner = $('pp-owner').value.trim(), old = ppmEditId ? ppmRecords.find(x=>x.pid===ppmEditId) : null;
  const ks = ppmRowIds(), out = [];
  let nextNo = old ? old.no : (Math.max(0, ...ppmRecords.map(p=>+p.no||0)) + 1);
  ks.forEach(k => {
    const v = id => $(`${id}-${k}`).value;
    if (!old && ks.length > 1 && !v('pp-activity') && !v('pp-start')) return;       // ข้ามแถวว่าง
    ppmCalcEnd(k);
    const rec = {
      pid: old ? old.pid : ppmNextId++,
      year: +v('pp-year') || 2026, month: +v('pp-month') || 1, no: old ? old.no : nextNo++,
      plant, projectAs: plant ? 'code' : '', capacity: numOr($('pp-cap').value), unit: $('pp-unit').value.trim()||'MW.',
      owner, activity: actCanon(v('pp-activity')), type: v('pp-type').trim()||'QPM', round: v('pp-round').trim(),
      budget: numOr(v('pp-budget'))||0, actual: numOr(v('pp-actual'))||0,
      progress: Math.max(0, Math.min(100, +v('pp-progress')||0))/100,
      start: v('pp-start'), end: v('pp-start') && /^\d{4}-\d\d-\d\d$/.test(v('pp-end')) ? v('pp-end') : '', days: numOr(v('pp-days'))||0,
      team: v('pp-team').trim(), operators: opsGet('pp-ops-' + k), operator: opsGet('pp-ops-' + k).join(', '), remark: v('pp-remark').trim(),
      ptype: $('pp-ptype').value.trim(), region: $('pp-region').value.trim(), province: $('pp-province').value.trim(),
      status: v('pp-status'),
    };
    rec.workOrder = woFor(v('pp-wo'), rec.start, rec.type, rec.plant, 'code', out);
    if (old) Object.keys(old).forEach(key => { if (!(key in rec)) rec[key] = old[key]; });
    out.push(rec);
  });
  const nSub = ppSubApply(old ? out[0] : null, old ? `${old.plant}|${old.type}|${old.activity}` : '');
  if (!out.length) { alert('กรุณากรอกอย่างน้อย 1 งาน'); return; }
  if (plant && !(pjRecords||[]).some(p=>p.name===plant) && !options.ppmProject.includes(plant)) options.ppmProject.push(plant);
  out.forEach(r => [['ppmOwner',owner],['ppmActivity',r.activity],['ppmType',r.type],['ppmTeam',r.team],['ppmStatus',r.status]]
    .forEach(([key,val]) => { if (val && !options[key].includes(val)) options[key].push(val); }));
  out.forEach(r => opsRegister(r.operators));
  saveOpts();
  if (nSub) toast(`แก้งานย่อยแล้ว — ใช้กับ ${nSub} รอบของ Activity นี้`);
  if (old) ppmRecords[ppmRecords.findIndex(x=>x.pid===old.pid)] = out[0]; else ppmRecords.push(...out);
  ppmSaveStore(); closePpm(); planpmInit(); renderCur();
  if (!old && typeof opAfterSave === 'function') out.forEach(r => opAfterSave('ppm', r.pid));
  if (!old && out.length > 1) toast(`เพิ่มงาน PM&AN ${out.length} รายการแล้ว`);
}
function delPpm(pid) {
  if (!confirm('ต้องการลบงานนี้?')) return;
  ppmRecords = ppmRecords.filter(p=>p.pid!==pid);
  ppmSaveStore(); planpmInit(); renderPlanPM();
}
// Map PM&AN Progress → Job Log status
function progToStatus(p) {
  p = +p || 0;
  if (p >= 1) return 'เสร็จแล้ว';
  if (p > 0)  return 'กำลังดำเนินการ';
  return 'รอดำเนินการ';
}
// Auto-link Plan PM&AN → Job Log when an activity's Start date is reached (deduped);
// status always reflects PM&AN Progress.
function syncPpmToJobLog() {
  const cutoff = today();
  const byPid = new Map(records.filter(r=>r.ppmPid!=null).map(r=>[r.ppmPid, r]));
  let added = 0, changed = false;
  (ppmRecords||[]).forEach(a => {
    const ex = byPid.get(a.pid);
    if (ex) {
      const st = progToStatus(a.progress);           // keep status in sync with Progress
      if (ex.status !== st) { ex.status = st; changed = true; }
      if (a.workOrder && ex.workOrder !== a.workOrder) { ex.workOrder = a.workOrder; changed = true; }   // WO เดียวกับงานใน Plan PM&AN
      return;
    }
    if (!a.start || a.start > cutoff) return;         // only up to today's date
    records.push({
      id: nextId++, ppmPid: a.pid, workOrder: a.workOrder || '',
      date: a.start, finish: a.end||'', plan: '',
      project: a.plant||'', owner: a.owner||'', typeOfWork: a.type||'',
      jobDescriptions: a.activity ? [a.activity] : [],
      details: a.round ? [String(a.round)] : [],
      operator: '', priority: 'Medium', status: progToStatus(a.progress), report: 'ยังไม่จัดทำ', slaHours: '', slaActual: '', slaDue: '', slaStatus: '',
    });
    if (a.plant    && !options.project.includes(a.plant))         options.project.push(a.plant);
    if (a.owner    && !options.owner.includes(a.owner))           options.owner.push(a.owner);
    if (a.type     && !options.typeOfWork.includes(a.type))       options.typeOfWork.push(a.type);
    if (a.activity && !options.jobDescriptions.includes(a.activity)) options.jobDescriptions.push(a.activity);
    added++; changed = true;
  });
  if (changed) { save(); saveOpts(); refreshTypeFilter(); refreshOwnerFilter(); refreshProjectFilter(); }
  return added;
}

// ── Tabs ──────────────────────────────────────────────────────
function switchTab(tab) {
  curTab = tab;
  document.body.dataset.tab = tab;   // ใช้กำหนดความกว้างเต็มจอเฉพาะบางหน้า
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab===tab));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id==='tab-'+tab));
  renderCur();
}
function renderCur() {
  ({dashboard:renderDashboard, worklog:renderWorkLog, calendar:(window.renderCalendar||(()=>{})),
    projects:renderProjects, budget:renderBudget, alloc:renderAlloc, planpm:renderPlanPM, staff:renderStaff, leave:renderLeave}[curTab]||(()=>{}))();
}

// ── Helpers ───────────────────────────────────────────────────
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  load();
  loadOpts();
  initDashDates();
  refreshTypeFilter();
  refreshOwnerFilter();
  projInit();
  planpmInit();        // load PM&AN before the Work Plan (auto-pull depends on it)
  msInitAll();         // (ไม่ดึงงานจาก Plan PM&AN เข้าบันทึกงานอีกต่อไป)

  $('srch').addEventListener('input',  e => { srch=e.target.value; renderWorkLog(); });
  $('wl-from').addEventListener('change',e => { fFrom=e.target.value; renderWorkLog(); });
  $('wl-to').addEventListener('change',  e => { fTo=e.target.value;   renderWorkLog(); });
  $('db-start').addEventListener('change', applyRange);
  $('db-end').addEventListener('change', applyRange);
  $('pj-srch').addEventListener('input',   e => { pSrch=e.target.value;   renderProjects(); });
  $('pj-fregion').addEventListener('change',e => { pRegion=e.target.value; renderProjects(); });
  $('pj-ftype').addEventListener('change',  e => { pType=e.target.value;   renderProjects(); });
  $('ppm-srch').addEventListener('input',   e => { ppmSrch=e.target.value;   renderPlanPM(); });
  $('ppm-fyear').addEventListener('change', e => { ppmYear=e.target.value;   renderPlanPM(); });
  $('ppm-fmonth').addEventListener('change',e => { ppmMonth=e.target.value;  renderPlanPM(); });
  $('ppm-ftype').addEventListener('change', e => { ppmType=e.target.value;   renderPlanPM(); });
  $('ppm-factivity').addEventListener('change',e => { ppmActivity=e.target.value; renderPlanPM(); });
  $('pp-rows').addEventListener('change', e => { if (/^pp-(activity|type)-/.test(e.target.id || '')) ppSubRender(); });
  $('ppm-fowner').addEventListener('change',e => { ppmOwner=e.target.value; ppmProjOpts(); renderPlanPM(); });
  $('ppm-fproject').addEventListener('change',e => { ppmProj=e.target.value; renderPlanPM(); });
  $('ppm-fstatus').addEventListener('change',e => { ppmStatus=e.target.value; renderPlanPM(); });
  $('pj-fstatus').addEventListener('change',e => { pStatus=e.target.value; renderProjects(); });
  $('pj-fomexp').addEventListener('change', e => { pOmexp=e.target.value;  renderProjects(); });
  $('pj-fowner').addEventListener('change', e => { pOwner=e.target.value;  renderProjects(); });

  switchTab('dashboard');
});
