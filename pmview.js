'use strict';
// ═══ Plan PM & AN › มุมมอง "รายโครงการ" + นำเข้าไฟล์ PM Plan (PREVENTIVE MAINTENANCE MASTER SCHEDULE) ═══════════
// • นำเข้า: 1 ชีต = 1 ปีบริการ • ช่องที่ระบายสี = แผน • แถว Actual = วันที่ทำจริง • ไม่นำเข้ารายการ Daily / Weekly / Monthly
//   - 3 ครั้ง/ปี (และราย 3 เดือน / 2 ครั้งต่อปี) → งาน QPM 1 งานต่อรอบ (รวมทุกรายการในสัปดาห์นั้นเป็น "งานย่อย")
//   - รายปี → งาน AN แยกตามหมวด (หมวด Measurement แยกทีละรายการ)
//   งานที่นำเข้าเก็บในตาราง Plan PM & AN เดิม (ppmRecords) พร้อมช่อง subs, planDate, planWeek, svcYear, roundTotal, pmKey
//   นำเข้าซ้ำ → อัปเดตงานเดิม (จับคู่ด้วย pmKey) ไม่สร้างซ้ำ • ไฟล์อ่านในเครื่องผู้ใช้เท่านั้น
// • มุมมองรายโครงการ: การ์ดปีบริการ + สรุป Work order + ตารางที่กดดูงานย่อยได้ • ลงวันที่ทำจริงของงานย่อยได้ในตาราง
const PV_KEY = 'greenergy_pv';
const PV_PER = { 'daily': 'skip', 'weekly': 'skip', 'monthly': 'skip', 'quarterly': 'QPM', '3 times a year': 'QPM', 'semi-annually': 'QPM', 'annually': 'AN', 'yearly': 'AN' };
const PV_PER_TH = { 'quarterly': 'ราย 3 เดือน', '3 times a year': '3 ครั้ง/ปี', 'semi-annually': '2 ครั้ง/ปี', 'annually': 'ปีละครั้ง', 'yearly': 'ปีละครั้ง' };
const PV_SEC = [[/thermo/i, 'Thermography'], [/low\s*voltage|communication/i, 'Low voltage'], [/inverter/i, 'Regular Maintenance'], [/water/i, 'Water System'], [/clean/i, 'Inspection & Cleaning']];
// รายการรายปีที่ให้ไปเป็นงานย่อยของงานอื่น: ใส่ในงานเป้าหมายสัปดาห์เดียวกัน ไม่มี → งานเป้าหมายที่ใกล้ที่สุดของปีนั้น • ปีที่ไม่มีงานเป้าหมาย → แยกเป็นงาน AN ชื่อ fb
const PV_MOVE = [
  { test: it => /inverter/i.test(it.sec) && !/thermo|measure/i.test(it.act), to: g => g.type === 'QPM', fb: 'Regular Maintenance' },                     // Regular Maintenance → Inspection & Cleaning
  { test: it => /grounding\s*res/i.test(it.desc), to: g => g.type === 'AN' && g.label === 'Low voltage', fb: 'Low voltage' },   // Grounding Resistance → Low voltage
];
const PV_MEAS = [[/(v-?i|i-?v)\s*test|string voltage/i, 'V-I Test'], [/resistance of the dc and ac|dc and ac (wire|cable)/i, 'Insulation Cable'], [/pv-?mdb|mdb cabinet/i, 'Low voltage'], [/rmu|ring main/i, 'RMU'], [/transformer/i, 'Transformer'], [/dc\s*cable/i, 'Insulation Cable DC'], [/ac\s*cable/i, 'Insulation Cable AC'], [/grounding\s*res/i, 'Grounding Resistance']];
let pvSvcInfo = null, pvMode = 'all', pvProj = '', pvYear = '', pvMonth = '', pvType = '', pvAct = '', pvStat = '', pvSrch = '', pvOpen = new Set(), pvImp = null;
try { const s = JSON.parse(localStorage.getItem(PV_KEY) || '{}'); pvMode = s.m === 'proj' ? 'proj' : 'all'; pvProj = s.p || ''; pvYear = s.y || ''; } catch (e) {}
const pvSel = () => { try { localStorage.setItem(PV_KEY, JSON.stringify({ m: pvMode, p: pvProj, y: pvYear })); } catch (e) {} };
const pvIso = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const pvPer = p => String(p || '').trim().toLowerCase();
const pvAddD = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const pvWk = (y, m, w) => { const dim = new Date(y, m, 0).getDate(), a = 1 + (w - 1) * 7, b = w === 4 ? dim : a + 6, p = n => `${y}-${String(m).padStart(2, '0')}-${String(n).padStart(2, '0')}`; return { a: p(a), b: p(b) }; };
const pvSubDone = s => { const a = String(s.actual || '').trim(); return !!a && (!pvIso(a) || a <= today()); };

// ── สถานะงาน ───────────────────────────────────────────────────
function pvRecalc(r) {
  if (!Array.isArray(r.subs) || !r.subs.length) return;
  const n = r.subs.length, d = r.subs.filter(pvSubDone).length, iso = r.subs.map(s => s.actual).filter(a => pvIso(a) && a <= today()).sort();
  if (r.webDates) {                    // งานเดิมของเว็บที่รวมกับไฟล์: วันที่เข้าทำ / สถานะตามเว็บ — เปลี่ยนเฉพาะเมื่องานย่อยครบ หรือยังไม่มีวันที่
    if (ppmStatusOf(r) === 'เสร็จแล้ว') return;
    r.progress = Math.max(r.progress || 0, d / n);
    if (d === n) { r.status = 'เสร็จแล้ว'; r.progress = 1; } else if (d && r.status !== 'เลื่อน') r.status = 'กำลังดำเนินการ';
    if (!r.start && iso.length) { r.start = iso[0]; r.end = iso[iso.length - 1]; r.days = Math.round((new Date(r.end) - new Date(r.start)) / 864e5) + 1; }
    return;
  }
  r.progress = d / n;
  if (r.status !== 'เลื่อน' || d === n) r.status = d === n ? 'เสร็จแล้ว' : d ? 'กำลังดำเนินการ' : 'ยังไม่เริ่ม';
  r.start = iso[0] || ''; r.end = iso[iso.length - 1] || '';
  r.days = r.start ? Math.round((new Date(r.end) - new Date(r.start)) / 864e5) + 1 : 0;
}
function pvState(r) {
  const st = ppmStatusOf(r), td = today(), pd = r.planDate || r.start || '', pe = r.planEnd || pd;
  if (st === 'เสร็จแล้ว') return { k: 'done', th: 'เสร็จแล้ว' };
  if (st === 'เลื่อน') return { k: 'post', th: 'เลื่อน' };
  if (pe && pe < td) return { k: 'late', th: 'เลยกำหนด' };
  if (st === 'กำลังดำเนินการ' || (r.progress > 0)) return { k: 'prog', th: 'กำลังดำเนินการ' };
  return { k: 'wait', th: 'รอดำเนินการ', soon: pd && pd >= td && pd <= pvAddD(td, 30) };
}

// ── โหมด / ตัวกรอง ──────────────────────────────────────────────
function pvApplyMode() {                 // เรียกจาก renderPlanPM — คืน true ถ้าแสดงมุมมองรายโครงการแทน
  if (!$('pv-view')) return false;
  document.querySelectorAll('.pv-mode').forEach(b => b.classList.toggle('on', b.dataset.m === pvMode));
  $('ppm-classic').style.display = pvMode === 'proj' ? 'none' : '';
  $('pv-view').style.display = pvMode === 'proj' ? '' : 'none';
  if (pvMode === 'proj') { pvRender(); return true; }
  return false;
}
function pvSetMode(m) { pvMode = m; pvSel(); renderPlanPM(); }
function pvProjects() {
  const has = new Set((ppmRecords || []).filter(r => r.plant).map(r => r.plant));
  return [...has].sort((a, b) => {
    const sa = (ppmRecords || []).some(r => r.plant === a && r.subs), sb = (ppmRecords || []).some(r => r.plant === b && r.subs);
    return (sb - sa) || pmProj(a).localeCompare(pmProj(b), 'th');
  });
}
function pvClear() { pvYear = ''; pvMonth = ''; pvType = ''; pvAct = ''; pvStat = ''; pvSrch = ''; $('pv-srch').value = ''; pvSel(); pvRender(); }
function pvFilter(k, v) { if (k === 'y') pvYear = v; else if (k === 'm') pvMonth = v; else if (k === 't') pvType = v; else if (k === 'a') pvAct = v; else if (k === 's') pvStat = v; else if (k === 'q') pvSrch = v; else if (k === 'p') { pvProj = v; pvYear = ''; pvOpen.clear(); } pvSel(); pvRender(); }
const pvSort = (a, b) => String(a.planDate || a.start || `${a.year}-${String(a.month).padStart(2, '0')}`).localeCompare(String(b.planDate || b.start || `${b.year}-${String(b.month).padStart(2, '0')}`)) || String(a.workOrder || '').localeCompare(String(b.workOrder || ''));

// ── แสดงผล ─────────────────────────────────────────────────────
function pvRender() {
  const projs = pvProjects();
  if (!projs.includes(pvProj)) pvProj = projs[0] || '';
  const all = (ppmRecords || []).filter(r => r.plant === pvProj).sort(pvSort), pj = (pjRecords || []).find(p => p.name === pvProj) || {};
  const opt = (v, cur, label) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label == null ? v : label)}</option>`;
  $('pv-proj').innerHTML = projs.length ? projs.map(p => opt(p, pvProj, pmProj(p))).join('') : '<option value="">— ยังไม่มีงาน —</option>';
  const cap = pj.capacity || (all.find(r => r.capacity) || {}).capacity, owner = pj.owner || (all.find(r => r.owner) || {}).owner || '';
  $('pv-sub').textContent = [pvProj && pvProj !== pmProj(pvProj) ? pvProj : '', cap ? `${(+cap * 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} kWp` : '', owner].filter(Boolean).join(' · ');
  // ปีบริการ
  // อ่านเป็น Sheet ละ 1 ปีบริการ (v1.22): ปีที่ N นับตามรอบในไฟล์ PM Plan (QPM 3 ครั้ง/ปี = 3 งานต่อปี, AN ปีละ 1 งานต่อ Activity) • มี "รวมทุกปี"
  const sv = pvSvc(all), sheets = Array.from({ length: sv.n }, (_, i) => i + 1); pvSvcInfo = sv;
  if (pvYear !== 'all' && !sheets.includes(+pvYear)) pvYear = sheets.length ? String(sv.cur) : 'all';
  const card = (v, lbl, rs) => { const d = rs.filter(r => ppmStatusOf(r) === 'เสร็จแล้ว').length, pct = rs.length ? Math.round(d / rs.length * 100) : 0;
    return `<button type="button" class="pv-yc${String(pvYear) === String(v) ? ' on' : ''}${v === 'all' ? ' all' : ''}" onclick="pvFilter('y','${v}')"><b>${lbl}</b><span class="pv-bar"><i style="width:${pct}%"></i></span><small>${d}/${rs.length} เสร็จ</small></button>`; };
  $('pv-fyear').innerHTML = opt('all', pvYear, 'รวมทุกปี') + sheets.map(n => opt(n, pvYear, `ปีที่ ${n}`)).join('');
  $('pv-years').innerHTML = all.length ? card('all', 'รวมทุกปี', all) + sheets.map(n => card(n, `ปีที่ ${n}`, all.filter(r => sv.of.get(r.pid) === n))).join('') : '<div class="pv-none">ยังไม่มีงานของโครงการนี้</div>';
  // ตัวกรอง
  const inYear = all.filter(r => pvYear === 'all' || sv.of.get(r.pid) === +pvYear);
  $('pv-fmonth').innerHTML = opt('', pvMonth, 'ทุกเดือน') + Array.from({ length: 12 }, (_, i) => opt(i + 1, pvMonth, `${i + 1}. ${PPM_MN[i + 1]}`)).join('');
  $('pv-ftype').innerHTML = opt('', pvType, 'ทุกประเภท') + uniq(all.map(r => r.type)).filter(Boolean).sort().map(t => opt(t, pvType)).join('');
  $('pv-fact').innerHTML = opt('', pvAct, 'ทุก Activity') + uniq(all.map(r => r.activity)).filter(Boolean).sort().map(t => opt(t, pvAct)).join('');
  $('pv-fstat').innerHTML = [['', 'ทุกสถานะ'], ['wait', 'รอดำเนินการ'], ['prog', 'กำลังดำเนินการ'], ['late', 'เลยกำหนด'], ['soon', 'ภายใน 30 วัน'], ['done', 'เสร็จแล้ว'], ['post', 'เลื่อน']].map(([v, l]) => opt(v, pvStat, l)).join('');
  const q = pvSrch.trim().toLowerCase();
  const rows = inYear.filter(r => (!pvMonth || r.month === +pvMonth) && (!pvType || r.type === pvType) && (!pvAct || r.activity === pvAct)
    && (!pvStat || (pvStat === 'soon' ? pvState(r).soon : pvState(r).k === pvStat))
    && (!q || [r.workOrder, r.activity, r.remark, r.operator, ...(r.subs || []).map(s => s.desc + ' ' + s.act)].join(' ').toLowerCase().includes(q)));
  $('pv-count').textContent = rows.length + ' รายการ';
  // สรุป
  const done = rows.filter(r => ppmStatusOf(r) === 'เสร็จแล้ว').length;
  $('pv-k-done').textContent = `${done}/${rows.length}`;
  $('pv-k-pct').textContent = (rows.length ? Math.round(rows.reduce((s, r) => s + (r.progress || 0), 0) / rows.length * 100) : 0) + '%';
  $('pv-k-late').textContent = rows.filter(r => pvState(r).k === 'late').length;
  $('pv-k-soon').textContent = rows.filter(r => pvState(r).soon).length;
  // ตาราง
  const no = new Map(all.map((r, i) => [r.pid, i + 1])), ed = cpCanEdit(), rmap = ppmRoundMap();
  $('pv-tbody').innerHTML = rows.length ? rows.map(r => {
    const st = pvState(r), open = pvOpen.has(r.pid), has = Array.isArray(r.subs) && r.subs.length;
    let h = `<tr class="pv-row${open ? ' open' : ''}${st.k === 'done' ? ' done' : ''}" onclick="pvRowClick(event,${r.pid})" title="${has ? 'คลิกเพื่อดู/ซ่อนงานย่อย' : 'คลิกเพื่อแก้ไข'}">
      <td class="c nw">${has ? `<span class="pv-car">${open ? '▾' : '▸'}</span>` : ''}${ppmMonthTxt(r)}</td><td class="c">${no.get(r.pid)}</td>
      <td style="font-weight:600" title="${esc(r.plant)}">${esc(pmProj(r.plant))}</td><td class="nw">${woCell(r.workOrder)}</td>
      <td class="r">${r.capacity ? (+r.capacity).toFixed(4) : '-'}</td><td>${esc(r.owner) || '-'}</td><td>${esc(r.activity) || '-'}${r.pmGuess ? ' <small class="pv-warn" title="ไฟล์ PM Plan ไม่ได้ระบายช่องแผนของปีนี้ — ระบบเติมให้ โดยใช้สัปดาห์เดียวกับปีใกล้เคียง">≈ ไม่มีแผนในไฟล์</small>' : ''}</td>
      <td class="c">${ppmTypeChip(r.type)}</td><td class="c nw">${esc(rmap.get(r.pid))}</td>
      <td class="nw">${esc(r.start) || '-'}</td><td class="nw">${r.start && r.end ? esc(r.end) : '-'}</td><td class="c">${r.days || '-'}</td>
      <td style="min-width:120px">${progBar(Math.round((r.progress || 0) * 100))}</td><td><span class="pv-st ${st.k}">${st.th}</span></td></tr>`;
    if (open && has) {
      const nd = r.subs.filter(pvSubDone).length;
      h += `<tr class="pv-det"><td colspan="14"><div class="pv-det-in"><div class="pv-subs"><h4>งานย่อย (${nd}/${r.subs.length} ทำแล้ว)</h4>`
        + r.subs.map((s, i) => {
          const a = String(s.actual || ''), ok = pvSubDone(s), fut = pvIso(a) && a > today();
          const val = ok ? `<span class="pv-ok">✓ ${esc(a)}</span>` : fut ? `<span class="pv-fut" title="วันที่ในไฟล์ยังมาไม่ถึง">${esc(a)}</span>` : '<span class="pv-no">ยังไม่บันทึก</span>';
          return `<div class="pv-sub"><span class="pv-sd">${esc(s.desc)}</span><span class="pv-sa">${esc(s.act)}</span>`
            + (ed ? `<label class="pv-sv" title="คลิกเพื่อลงวันที่ทำจริง">${val}<input type="date" class="pv-in" value="${pvIso(a) ? a : ''}" onchange="pvSubSet(${r.pid},${i},this.value)"></label>${a ? `<button type="button" class="pv-x" title="ล้างวันที่" onclick="pvSubSet(${r.pid},${i},'')">✕</button>` : ''}` : `<span class="pv-sv">${val}</span>`)
            + '</div>';
        }).join('')
        + `</div><div class="pv-info"><h4>รายละเอียด</h4><dl>
          <dt>ปีบริการ</dt><dd>${r.svcYear ? `ปีที่ ${r.svcYear} (${r.year})` : r.year || '-'}</dd>
          <dt>วันที่แผน</dt><dd>${esc(r.planDate || '-')}${r.planEnd && r.planEnd !== r.planDate ? ' ถึง ' + esc(r.planEnd) : ''}</dd>
          <dt>Actual ใน Excel</dt><dd>${esc(r.xlActual || '-')}</dd>
          <dt>ความถี่</dt><dd>${esc(PV_PER_TH[pvPer(r.freq)] || r.freq || '-')}</dd>
          ${r.operator ? `<dt>Operator</dt><dd>${esc(r.operator)}</dd>` : ''}${r.team ? `<dt>Subcontractor</dt><dd>${esc(r.team)}</dd>` : ''}
          </dl>${ed ? `<div class="pv-acts"><button type="button" class="btn-edit" onclick="openEditPpm(${r.pid})">✏️ แก้ไขงาน</button><button type="button" class="btn-del" onclick="delPpm(${r.pid})">🗑️</button></div>` : ''}</div></div></td></tr>`;
    }
    return h;
  }).join('') : `<tr><td colspan="14" class="empty">${all.length ? 'ไม่พบรายการตามตัวกรอง' : 'ยังไม่มีงาน — กด 📥 นำเข้า PM Plan เพื่ออ่านจากไฟล์ Excel'}</td></tr>`;
}
function pvRowClick(e, pid) {
  if (e.target.closest('button, input, label, a')) return;
  const r = (ppmRecords || []).find(x => x.pid === pid); if (!r) return;
  if (Array.isArray(r.subs) && r.subs.length) { pvOpen.has(pid) ? pvOpen.delete(pid) : pvOpen.add(pid); pvRender(); }
  else if (cpCanEdit()) openEditPpm(pid);
}
function pvSubSet(pid, i, v) {
  const r = (ppmRecords || []).find(x => x.pid === pid); if (!r || !r.subs || !r.subs[i]) return;
  r.subs[i].actual = v || ''; pvRecalc(r); ppmSaveStore(); renderCur();
}

// ── นำเข้าจาก Excel ─────────────────────────────────────────────
function pvVal(v) {
  if (v == null) return '';
  if (v instanceof Date) return isNaN(v) ? '' : v.toISOString().slice(0, 10);
  if (typeof v === 'object') { if ('result' in v) return pvVal(v.result); if (v.richText) return v.richText.map(t => t.text).join(''); if (v.text) return String(v.text); return ''; }
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5).toISOString().slice(0, 10);
  return String(v).trim();
}
const PV_NOFILL = ['FFE2E0D8', 'FFBCBEC0', 'FFFFFFFF', 'FF000000'];
function pvFill(c) {
  const f = c && c.fill; if (!f || f.type !== 'pattern' || f.pattern !== 'solid' || !f.fgColor) return false;
  const fg = f.fgColor;
  if (fg.argb) return !PV_NOFILL.includes(String(fg.argb).toUpperCase());
  if (fg.theme != null) return +fg.theme >= 3;                 // สีจากชุดธีมของ Excel (v1.24) — 0–2 = ขาว/ดำ/เทาพื้นหลัง ไม่ใช่แผน
  if (fg.indexed != null) return ![8, 9, 64, 65].includes(+fg.indexed);
  return false;
}
// แบบฟอร์มรายการอุปกรณ์ที่มีคอลัมน์ Activity ด้วย (v1.34 เช่น Siam paragon): หัวข้อ Combiner Box + Thermal Photography Inspection
const pvIsEqList = items => items.some(it => /combiner\s*box/i.test(it.sec)) && items.some(it => /thermal\s*photo/i.test(it.desc));
function pvParseSheet(ws) {
  let hr = 0;
  for (let r = 1; r <= 12 && !hr; r++) if (/^description$/i.test(pvVal(ws.getRow(r).getCell(2).value))) hr = r;
  if (!hr) return null;
  // แบบฟอร์มรายการอุปกรณ์ (v1.33 เช่น MMTH4): No. | Description | Period / Actual แล้วต่อด้วยช่องเดือน — ไม่มีคอลัมน์ Activity
  const pc = /period/i.test(pvVal(ws.getRow(hr).getCell(3).value)) ? 3 : 4;
  const mr = ws.getRow(hr + 1); let c0 = 0, y = 0;            // แถวเดือน: เซลล์วันที่แรก
  for (let c = pc + 1; c <= 60 && !c0; c++) { const v = pvVal(mr.getCell(c).value); if (pvIso(v)) { c0 = c; y = +v.slice(0, 4); } }
  if (!c0) return null;
  let title = '';
  for (let r = 1; r < hr && !title; r++) ws.getRow(r).eachCell(cell => { const v = pvVal(cell.value); if (!title && /master\s*schedule/i.test(v)) title = v; });
  const items = []; let sec = '';
  for (let r = hr + 3; r <= ws.rowCount; r++) {
    const row = ws.getRow(r), a = pvVal(row.getCell(1).value), b = pvVal(row.getCell(2).value);
    let d = pvVal(row.getCell(pc).value);
    if (/^actual$/i.test(d)) {                                       // แถว Actual (เซลล์ผสานคืนค่าของแถวบน)
      // แบบฟอร์มรายการอุปกรณ์: แถวแผนที่พิมพ์ช่อง Period ผิดเป็น "Actual" (แถวถัดไปเป็น Actual ของรายการเดียวกัน) → ยังเป็นแถวแผน
      if (b && pvVal(ws.getRow(r - 1).getCell(2).value) !== b && pvVal(ws.getRow(r + 1).getCell(2).value) === b) d = '?'; else continue;
    }
    // แถวงาน = มีความถี่ในคอลัมน์ D (เลขข้อ "-", "1.1" หรือว่างก็ได้ — v1.24) • แถวหัวข้อ = ไม่มีความถี่ หรือเซลล์ผสานทั้งแถว
    if (!b) continue;
    if (!d || d === b) { if (a || d === b) sec = b; continue; }
    let desc = b; const nb = pvVal(ws.getRow(r + 1).getCell(2).value);
    if (/^actual$/i.test(pvVal(ws.getRow(r + 1).getCell(pc).value)) && nb && nb !== b) desc += ' ' + nb;   // คำอธิบายยาวที่พิมพ์ต่อในแถว Actual
    const it = { sec, desc, act: pc === 4 ? pvVal(row.getCell(3).value) : '', per: d === '?' ? '' : d, plan: [], actual: [] };
    const ar = /^actual$/i.test(pvVal(ws.getRow(r + 1).getCell(pc).value)) ? ws.getRow(r + 1) : null;
    for (let i = 0; i < 48; i++) {
      if (pvFill(row.getCell(c0 + i))) it.plan.push(i);
      if (ar) { const ac = ar.getCell(c0 + i); if (ac.isMerged && ac.master && ac.master.address !== ac.address) continue;
        const v = pvVal(ac.value); if (v && !/^p$/i.test(v)) it.actual.push({ i, v }); }
    }
    if (d === '?') it.per = it.plan.length > 1 ? it.plan.length + ' times' : 'Annually';   // ความถี่จากจำนวนช่องที่ระบาย
    items.push(it);
  }
  // เดือน/ปีของแต่ละคอลัมน์ อ่านจากแถวเดือนจริง (v1.23) — Sheet อาจเริ่มเดือนไหนก็ได้ เช่น ธ.ค. 2024 – พ.ย. 2025
  const cols = []; let last = null, pos = 0;
  for (let i = 0; i < 48; i++) {
    const v = pvVal(mr.getCell(c0 + i).value); let d = pvIso(v) ? v.slice(0, 7) : null;
    if (!d) { if (!cols.length) d = `${y}-01`; else { const p = cols[i - 1]; d = pos >= 4 ? `${p.m === 12 ? p.y + 1 : p.y}-${String(p.m === 12 ? 1 : p.m + 1).padStart(2, '0')}` : `${p.y}-${String(p.m).padStart(2, '0')}`; } }
    pos = d === last ? pos + 1 : 1; last = d;
    cols.push({ y: +d.slice(0, 4), m: +d.slice(5, 7), w: Math.min(pos, 4) });
  }
  return items.length ? { sheet: ws.name.trim(), year: y, cols, title, items, fmt: pc === 3 || pvIsEqList(items) ? 'eq' : '' } : null;
}
// จับคู่วันที่ทำจริงกับรอบแผนของรายการเดียวกัน (ทำคนละสัปดาห์กับแผนได้: ก่อนแผน ≤ 4 สัปดาห์ / หลังแผน ≤ 16 สัปดาห์)
function pvMatch(it) {
  const M = {};
  it.actual.forEach(({ i, v }) => {
    if (it.plan.includes(i)) { if (!(i in M)) M[i] = v; return; }
    const p = it.plan.find(x => !(x in M) && x <= i + 4 && x >= i - 16);
    if (p != null) M[p] = v;
  });
  return M;
}
function pvLabel(it, type) {
  if (type === 'QPM') return 'Inspection & Cleaning';
  // งานรายปี: ใช้หัวข้อในไฟล์ก่อน ถ้าไม่ใช่หัวข้อที่รู้จัก ใช้คอลัมน์ Activity (v1.24 — เช่น UACJ, GHM)
  if (/measure/i.test(it.sec) || /measure/i.test(it.act)) { const m = PV_MEAS.find(([re]) => re.test(it.desc)); if (m) return m[1]; if (/measure/i.test(it.sec)) return it.desc; }
  if (/thermo/i.test(it.act)) return 'Thermography';
  const s = PV_SEC.find(([re]) => re.test(it.sec)) || PV_SEC.find(([re]) => re.test(it.desc)); if (s) return s[1];
  if (/visual/i.test(it.act)) return 'Visual Inspect';
  return actCanon(it.act) || it.sec || it.desc;
}
// แบบฟอร์มที่มีหัวข้อ AC Distribution System (CB test) + Inverter (v1.30 • v1.32: นำเข้าเฉพาะ 3 งานหลัก) — เช่นไฟล์ของกลุ่ม AMEC / SKT-A / SCAL
// QPM Inspection & Cleaning = Visual Inspect + Cleaning (รวม Walk-way) • QPM Thermography = Thermo Scan (รวม Low Voltage Panel) — คนละงาน เลขรอบเดียวกัน
// AN Low voltage = หัวข้อ AC Distribution System + Inverter (งาน PM) งานย่อยแยกตามหัวข้อ
// รายการอื่น (Water distribution, Measurement, Low voltage and Communication) ไม่นำเข้า — แสดงในหน้าต่างนำเข้า
const pvIsBg = sh => sh.items.some(it => /^ac distribution system$/i.test(it.sec.trim()) && /cb\b.*resistance/i.test(it.desc));
function pvLabelBg(it, type) {
  if (type === 'QPM') { if (/thermo/i.test(it.act)) return 'Thermography'; if (/visual|clean/i.test(it.act) && !/water/i.test(it.sec)) return 'Inspection & Cleaning'; return null; }
  if (/measure/i.test(it.sec) || /measure/i.test(it.act)) return null;
  if (/^(ac distribution system|inverter)$/i.test(it.sec.trim())) return 'Low voltage';
  return null;
}
// แบบฟอร์มรายการอุปกรณ์ (v1.33 เช่น MMTH4: PV System / PV Inverter / Combiner Box / Transformer / RMU …) — จัดเหมือนแนวเดิมของ BGRIM
// QPM Inspection & Cleaning = ทุกรายการทุก 4 เดือน ยกเว้นถ่ายภาพความร้อน (งานย่อย = รายการ + อุปกรณ์)
// QPM Thermography = Thermal Photography Inspection ของแต่ละอุปกรณ์ — คนละงาน เลขรอบเดียวกับ Inspection & Cleaning
// AN รายปี ใช้ชื่องานเดิมของเว็บ: V-I Test • Insulation Cable • Low voltage (CB / SWG / RMU / ระบบป้องกัน-มิเตอร์ / Transformer)
//   Thermography รายปี (PV System) → รวมเข้า QPM Thermography รอบที่ใกล้ที่สุด • Weather Station / Fire Fighting รายปี → รวมเข้า QPM Inspection & Cleaning
// Water distribution system ไม่นำเข้า (เหมือนไฟล์ BGRIM อื่น)
const pvEqSec = s => String(s || '').replace(/\s*\([^)]*,[^)]*\)?\s*$/, '').trim();   // ตัดวงเล็บยาว (22kV, 400V, …) แต่คง (Oil Type) / (Dry Type)
const pvEqThermo = it => /thermal|thermo/i.test(it.desc);
function pvLabelEq(it, type) {
  if (/water/i.test(it.sec)) return null;
  if (type === 'QPM') return pvEqThermo(it) ? 'Thermography' : 'Inspection & Cleaning';
  if (pvEqThermo(it)) return 'Thermography';
  if (/weather|fire/i.test(it.sec)) return 'Inspection & Cleaning';
  if (/(i-?v|v-?i)[\s-]*test/i.test(it.desc)) return 'V-I Test';
  if (/insulation/i.test(it.desc) && /cable/i.test(it.desc)) return 'Insulation Cable';
  if (/transformer|electrical equipment|metering|protection/i.test(it.sec) || /rmu/i.test(it.desc)) return 'Low voltage';   // CB / SWG / RMU / ระบบป้องกัน / หม้อแปลง รวมเป็นงานเดียว (v1.33)
  return pvEqSec(it.sec) || it.desc;
}
// งานรายปีที่รวมเข้า QPM รอบที่ใกล้ที่สุด
const pvEqMove = (it, type) => type === 'AN' && (pvEqThermo(it) || /weather|fire/i.test(it.sec)) ? pvLabelEq(it, type) : '';
const pvEqSub = (it, actual) => pvEqThermo(it) ? { desc: pvEqSec(it.sec), act: 'Thermo Scan', actual } : { desc: it.desc, act: pvEqSec(it.sec), actual };
// รายการที่ไม่นำเข้า (แบบฟอร์ม BGRIM / รายการอุปกรณ์)
const pvFmtSkipped = sh => sh.fmt === 'eq' || pvIsBg(sh) ? uniq(sh.items.filter(it => { const t = pvPerType(it.per); return t && t !== 'skip' && !(sh.fmt === 'eq' ? pvLabelEq(it, t) : pvLabelBg(it, t)); }).map(it => it.desc)) : [];
// แปลง 1 ชีตเป็นงาน (ยังไม่บันทึก)
function pvBuild(sh, svcYear, project) {
  const G = {}, mv = [];
  const eq = sh.fmt === 'eq', bg = !eq && pvIsBg(sh);
  sh.items.forEach(it => {
    const type = pvPerType(it.per); if (!type || type === 'skip') return;
    const M = pvMatch(it), label = eq ? pvLabelEq(it, type) : bg ? pvLabelBg(it, type) : pvLabel(it, type), ref = it.plan.length ? null : pvRefPlan(sh, it);
    if (!label) return;                              // v1.32: แบบฟอร์ม 3 งานหลัก — รายการอื่นไม่นำเข้า
    (ref || it.plan).forEach(i => {
      const sub = eq ? pvEqSub(it, M[i] || '') : { desc: it.desc, act: bg && label === 'Low voltage' ? it.sec.trim() : it.act, actual: M[i] || '' }; if (ref) sub.guess = true;
      const to = eq && pvEqMove(it, type);
      const rule = to ? { to: g => g.type === 'QPM' && g.label === to, fb: to } : !eq && !bg && type === 'AN' && PV_MOVE.find(x => x.test(it)); if (rule) { mv.push({ i, sub, rule }); return; }
      const { y, m, w } = pvCol(sh, i), key = `${project}|${sh.year}|${type}|${label}|${m}_${w}`;
      const g = G[key] = G[key] || { key, type, label, y, m, w, i, freq: it.per, subs: [], acts: [] };
      g.subs.push(sub); if (sub.actual) g.acts.push(sub.actual);
    });
  });
  // QPM ที่ระบายคนละสัปดาห์กับรอบหลัก (≤ 6 สัปดาห์) และไม่ซ้ำรายการ → รวมเข้ารอบที่ใกล้ที่สุด (v1.24)
  const Q = Object.values(G).filter(g => g.type === 'QPM');
  Q.sort((a, b) => a.subs.length - b.subs.length).forEach(g => {
    if (!G[g.key]) return;
    const t = Q.filter(x => x !== g && G[x.key] && x.label === g.label && x.subs.length > g.subs.length && Math.abs(x.i - g.i) <= 6 && (bg || eq || !g.subs.some(s => x.subs.some(z => z.desc === s.desc))))
      .sort((a, b) => Math.abs(a.i - g.i) - Math.abs(b.i - g.i))[0];
    if (t) { g.subs.forEach(s => { const o = t.subs.find(z => z.desc === s.desc && z.act === s.act); if (!o) t.subs.push(s); else if (!o.actual && s.actual) o.actual = s.actual; });   /* แบบฟอร์ม v1.30: รายการซ้ำในรอบใกล้กัน = ทำครั้งเดียว */ t.acts.push(...g.acts); delete G[g.key]; }
  });
  mv.forEach(({ i, sub, rule }) => {
    let g = Object.values(G).filter(rule.to).sort((a, b) => Math.abs(a.i - i) - Math.abs(b.i - i) || a.i - b.i)[0];
    if (!g) { const { y, m, w } = pvCol(sh, i), key = `${project}|${sh.year}|AN|${rule.fb}|${m}_${w}`; g = G[key] = G[key] || { key, type: 'AN', label: rule.fb, y, m, w, i, freq: 'Annually', subs: [], acts: [] }; }
    g.subs.push(sub); if (sub.actual) g.acts.push(sub.actual);
  });
  return Object.values(G).map(g => ({ ...g, guess: g.subs.length > 0 && g.subs.every(x => x.guess), year: g.y, svcYear, wk: pvWk(g.y, g.m, g.w) }));
}
function pvImport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  inp.onchange = () => { if (inp.files[0]) pvRead(inp.files[0]); };
  inp.click();
}
function pvGuess(title) {
  const t = String(title || '').toLowerCase(), list = pjRecords || [];
  const hit = list.find(p => [p.name, p.codeOm, p.refErp].some(x => { x = String(x || '').trim().toLowerCase(); return x.length >= 3 && t.includes(x); }));
  return hit ? hit.name : (pvMode === 'proj' ? pvProj : '');
}
async function pvRead(file) {
  let X; try { X = await loadExcelJS(); } catch (e) { alert(e.message); return; }
  toast('กำลังอ่านไฟล์ PM Plan…');
  const wb = new X.Workbook();
  try { await wb.xlsx.load(await file.arrayBuffer()); } catch (e) { alert('เปิดไฟล์ Excel ไม่ได้: ' + e.message); return; }
  const sheets = wb.worksheets.filter(ws => ws.state !== 'hidden' && ws.state !== 'veryHidden').map(pvParseSheet).filter(Boolean).sort((a, b) => a.year - b.year);
  // Sheet ปีถัดไปที่วันที่ซ้ำกับ Sheet ก่อนหน้า (ไฟล์คัดลอกมาแล้วไม่ได้แก้ปี) → เลื่อนเป็นปีถัดไป (v1.30)
  const ym = c => c.y * 12 + c.m;
  sheets.forEach((sh, i) => { if (!i) return; const p = sheets[i - 1], d = ym(p.cols[0]) - ym(sh.cols[0]); if (d < 0) return; const n = Math.floor(d / 12) + 1; sh.cols.forEach(c => { c.y += n; }); sh.year += n; sh.shifted = n; });
  if (!sheets.length) { alert('ไม่พบตาราง PM Master Schedule ในไฟล์นี้\n(ต้องมีหัวตาราง No. / Description / Activity / Period และแถวเดือนที่เป็นวันที่)'); return; }
  const kwp = /([\d,]+(?:\.\d+)?)\s*kwp/i.exec(sheets[0].title || '');
  pvImp = { file: file.name, sheets, cap: kwp ? +kwp[1].replace(/,/g, '') / 1000 : '' };
  const names = uniq([...(pjRecords || []).map(p => p.name), ...pvProjects()]).filter(Boolean).sort((a, b) => pmProj(a).localeCompare(pmProj(b), 'th'));
  const g = pvGuess(sheets[0].title);
  $('pv-imp-file').textContent = file.name;
  $('pv-imp-title').textContent = (sheets[0].title || '').replace(/\s+/g, ' ');
  $('pv-imp-proj').innerHTML = (g ? '' : '<option value="">— เลือกโครงการ —</option>') + names.map(n => `<option value="${esc(n)}"${n === g ? ' selected' : ''}>${esc(pmProj(n))}${pmProj(n) !== n ? ' — ' + esc(n) : ''}</option>`).join('');
  pvImpRows();
  $('pv-imp-modal').classList.add('open');
}
// ── เทียบกับงานที่มีอยู่แล้วในเว็บ (กันข้อมูลซ้ำ) ───────────────────────
// งานในเว็บ (ไม่ได้มาจากการนำเข้า) ที่เป็นโครงการเดียวกัน ปีเดียวกัน ประเภทเดียวกัน (AN ต้อง Activity เดียวกันด้วย)
// และวันที่ใกล้รอบแผน (QPM ±75 วัน, AN ±120 วัน) = รอบเดียวกัน → รวมเป็นงานเดียว โดยใช้วันที่เข้าทำ / WO / สถานะตามเว็บ
const pvNorm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
function pvCanon(a) {
  const s = pvNorm(a);
  if (/thermo|\bir\b/.test(s)) return 'thermo';
  if (/water/.test(s)) return 'water';
  if (/communic/.test(s)) return 'lvc';            // Low voltage & Communication เป็นคนละงานกับ Low voltage (v1.30)
  if (/insul/.test(s)) return /\bdc\b/.test(s) ? 'insdc' : /\bac\b/.test(s) ? 'insac' : 'ins';
  if (/v-?i\b|i-?v\b|string volt/.test(s)) return 'vi';
  if (/ground|earth/.test(s)) return 'lv';             // Grounding Resistance อยู่ในงาน Low voltage
  if (/low\s*volt|\blv\b|communic/.test(s)) return 'lv';
  if (/inverter|regular/.test(s)) return 'inv';
  if (/inspect|clean|qpm/.test(s)) return 'insp';
  return '';
}
const pvCanonEq = (a, b) => !!a && !!b && (a === b || (a === 'ins' && /^ins(ac|dc)$/.test(b)) || (b === 'ins' && /^ins(ac|dc)$/.test(a)));
// Activity เดียวกัน (ชื่อตรงกัน หรือกลุ่มเดียวกัน) — ใช้ตอนนำเข้าซ้ำ แยกงานที่เคยถูกรวมผิดรอบ (v1.31)
const pvSameAct = (a, b) => pvNorm(a) === pvNorm(b) || pvCanonEq(pvCanon(a), pvCanon(b));
function pvSamePlant(x, p) {
  if (pjCanon(x) === pjCanon(p)) return true;
  const pj = (pjRecords || []).find(q => q.name === p) || {}, set = new Set([p, pj.codeOm, pj.refErp, pj.nameErp].filter(Boolean).map(pvNorm));
  return set.has(pvNorm(x));
}
const pvWebDate = r => r.start || (r.year && r.month ? `${r.year}-${String(r.month).padStart(2, '0')}-15` : '');
const pvDayDiff = (a, b) => Math.abs((new Date(a) - new Date(b)) / 864e5);
// วางแผนการนำเข้า: คืนรายการ { g, act: 'new' | 'upd' | 'merge', r, drop }
function pvPlan(p, picks) {
  const used = new Set(), plan = [];
  picks.forEach(i => {
    const gs = pvBuild(pvImp.sheets[i], i + 1, p).sort((a, b) => a.wk.a.localeCompare(b.wk.a));
    gs.forEach(g => {
      const old = (ppmRecords || []).find(x => x.pmKey === g.key && pvSameAct(x.activity, g.label)) || null;
      if (old && old.pmMerged) { used.add(old.pid); plan.push({ g, act: 'upd', r: old }); return; }
      const win = g.type === 'AN' ? 120 : 75;
      const cand = (ppmRecords || []).filter(r => !r.pmKey && !used.has(r.pid) && pvSamePlant(r.plant, p)   // ข้ามปีได้ (เช่น แผน ธ.ค. ทำจริง ม.ค.) — ใช้ระยะวันเป็นเกณฑ์ (v1.33)
          && pvNorm(r.type) === pvNorm(g.type) && pvCanonEq(pvCanon(r.activity), pvCanon(g.label)) && pvWebDate(r))
        .map(r => ({ r, d: pvDayDiff(pvWebDate(r), g.wk.a) })).filter(x => x.d <= win).sort((a, b) => a.d - b.d);
      if (cand.length) { used.add(cand[0].r.pid); plan.push({ g, act: 'merge', r: cand[0].r, drop: old }); }
      else plan.push({ g, act: old ? 'upd' : 'new', r: old });
    });
  });
  return plan;
}
function pvImpRows() {
  if (!pvImp) return;
  const p = $('pv-imp-proj').value;
  $('pv-imp-rows').innerHTML = pvImp.sheets.map((sh, i) => {
    const pl = p ? pvPlan(p, [i]) : pvBuild(sh, i + 1, '?').map(g => ({ g, act: 'new' }));
    const q = pl.filter(x => x.g.type === 'QPM').length, an = pl.length - q, dn = pl.filter(x => x.g.subs.every(pvSubDone)).length;
    const nU = pl.filter(x => x.act === 'upd').length, mg = pl.filter(x => x.act === 'merge'), nN = pl.filter(x => x.act === 'new').length;
    const skip = uniq(sh.items.filter(it => { const t = pvPerType(it.per); return !t || t === 'skip'; }).map(it => it.per || '-'));
    return `<div class="pv-imp-row"><label><input type="checkbox" class="pv-imp-ck" data-i="${i}" checked> <b>ปีที่ ${i + 1} · ${pvRange(sh)}</b> <small>(${esc(sh.sheet)})</small>${sh.shifted ? ' <small class="pv-warn">⚠️ วันที่ในชีตนี้ซ้ำกับปีก่อน → ใช้เป็นปีถัดไป</small>' : ''} — ${pl.length} Work order (QPM ${q} • AN ${an}) • เสร็จตามไฟล์ ${dn}</label>`
      + `<div class="pv-imp-acts">${nN ? `<span class="pv-chip new">➕ ใหม่ ${nN}</span>` : ''}${mg.length ? `<span class="pv-chip mg">🔗 ตรงกับงานในเว็บ ${mg.length} → รวม ใช้วันที่ตามเว็บ</span>` : ''}${nU ? `<span class="pv-chip up">↻ อัปเดตงานที่นำเข้าไว้ ${nU}</span>` : ''}${pl.some(x => x.g.guess) ? ` <span class="pv-warn">≈ เติมแผนที่ไฟล์ไม่ได้ระบาย: ${esc(uniq(pl.filter(x => x.g.guess).map(x => x.g.label)).join(', '))}</span>` : ''}${skip.length ? ` <span class="pv-note">ไม่นำเข้า: ${esc(skip.join(', '))}</span>` : ''}${pvFmtSkipped(sh).length ? ` <span class="pv-note">${sh.fmt === 'eq' ? 'แบบฟอร์มรายการอุปกรณ์' : 'แบบฟอร์ม 3 งานหลัก'} — ไม่นำเข้า: ${esc(pvFmtSkipped(sh).join(', '))}</span>` : ''}</div>`
      + (mg.length ? `<details class="pv-mg"><summary>ดูงานที่จับคู่ (${mg.length})</summary>${mg.map(x => `<div>${woCell(x.r.workOrder)} ${esc(x.r.type)} · ${esc(x.r.activity || '-')} · เว็บ: <b>${esc(x.r.start || PPM_MN[x.r.month] + ' ' + x.r.year)}</b>${x.r.end && x.r.end !== x.r.start ? '–' + esc(x.r.end) : ''} (${esc(ppmStatusOf(x.r))}) ↔ ไฟล์: ${esc(x.g.label)} แผน ${esc(x.g.wk.a)}${x.drop ? ' <span class="pv-warn">• รวมงานที่นำเข้าซ้ำไว้ก่อนหน้า</span>' : ''}</div>`).join('')}</details>` : '')
      + '</div>';
  }).join('');
}
// งานย่อยตาม Activity (v1.24): งานของโครงการ + ประเภท + Activity เดียวกัน แสดงรายการงานย่อยชุดเดียวกันทุกรอบ ทุกปี
// (รวมรายการจากไฟล์ PM Plan ทุกรอบ เรียงตามลำดับในไฟล์) • งานที่เพิ่มเองในเว็บก็ได้รายการเดียวกัน
function pvSubSync() {
  const K = r => `${r.plant}|${r.type}|${r.activity}`, sk = s => s.desc + '\u0001' + s.act, T = new Map();
  (ppmRecords || []).filter(r => Array.isArray(r.subs) && r.subs.length && r.pmKey)
    .sort((a, b) => String(a.planDate || '').localeCompare(String(b.planDate || '')))
    .forEach(r => { const t = T.get(K(r)) || T.set(K(r), []).get(K(r));
      let at = 0; r.subs.forEach(s => { const j = t.findIndex(x => sk(x) === sk(s)); if (j < 0) t.splice(at++, 0, { desc: s.desc, act: s.act }); else at = j + 1; }); });
  (ppmRecords || []).forEach(r => {
    const t = (options.subTpl && Array.isArray(options.subTpl[K(r)])) ? options.subTpl[K(r)] : T.get(K(r)); if (!t) return;
    const cur = Array.isArray(r.subs) ? r.subs : [], had = cur.length;
    if (had === t.length && cur.every((s, i) => sk(s) === sk(t[i]))) return;
    const fin = ppmStatusOf(r) === 'เสร็จแล้ว' ? (r.end || r.start || '') : '';
    r.subs = t.map(x => { const o = cur.find(s => sk(s) === sk(x)); return o || { desc: x.desc, act: x.act, actual: had ? '' : fin }; });
    if (!r.pmKey) r.webDates = true;                 // งานที่เพิ่มเองในเว็บ: สถานะ/วันที่ยังเป็นของเว็บ
  });
}
function pvApplyImport() {
  if (!pvImp) return;
  const p = $('pv-imp-proj').value; if (!p) { alert('กรุณาเลือกโครงการของไฟล์นี้'); return; }
  const pick = [...document.querySelectorAll('.pv-imp-ck')].filter(c => c.checked).map(c => +c.dataset.i);
  if (!pick.length) { alert('กรุณาเลือกอย่างน้อย 1 ปี'); return; }
  const pj = (pjRecords || []).find(x => x.name === p) || {};
  let no = Math.max(0, ...ppmRecords.map(r => +r.no || 0)) + 1, nNew = 0, nUpd = 0, nMg = 0; const out = [], keep = new Set(), drop = new Set();
  const keepSub = (subs, from) => subs.forEach(s => { const o = ((from && from.subs) || []).find(x => x.desc === s.desc && x.act === s.act); if (o && o.actual && !s.actual) s.actual = o.actual; });
  const yrs = new Set(pick.map(i => pvImp.sheets[i].year)), sy = r => +String(r.pmKey || '').split('|')[1];
  const newKeys = new Set(pick.flatMap(i => pvBuild(pvImp.sheets[i], i + 1, p).map(g => g.key)));
  ppmRecords.forEach(r => { if (r.plant === p && r.pmKey && r.pmMerged && yrs.has(sy(r)) && (!newKeys.has(r.pmKey) || !pvSameAct(r.activity, String(r.pmKey).split('|')[3]))) ['pmKey', 'pmMerged', 'pmGuess', 'subs', 'planDate', 'planEnd', 'planWeek', 'svcYear', 'freq', 'xlActual', 'roundTotal', 'webDates', 'src'].forEach(k => delete r[k]); });
  pvPlan(p, pick).forEach(({ g, act, r, drop: old }) => {
    const acts = uniq(g.acts).join(', '), pm = { pmKey: g.key, pmGuess: !!g.guess, subs: g.subs, planDate: g.wk.a, planEnd: g.wk.b, planWeek: 'W' + g.w, svcYear: g.svcYear, freq: g.freq, xlActual: acts };
    keep.add(g.key);
    if (act === 'merge') {                            // รอบซ้ำกับงานในเว็บ → ใช้วันที่เข้าทำ / WO / สถานะตามเว็บ
      keepSub(g.subs, r); keepSub(g.subs, old);
      if (ppmStatusOf(r) === 'เสร็จแล้ว' && (r.end || r.start)) g.subs.forEach(s => { s.actual = r.end || r.start; });
      Object.assign(r, pm, { activity: g.label, src: 'pmplan', pmMerged: true, webDates: true });
      if (old && old !== r) drop.add(old.pid);
      nMg++;
    } else if (act === 'upd') {
      keepSub(g.subs, r);
      if (r.webDates && ppmStatusOf(r) === 'เสร็จแล้ว' && (r.end || r.start)) g.subs.forEach(s => { s.actual = r.end || r.start; });
      Object.assign(r, pm, r.webDates ? {} : { month: g.m, year: g.year });
      nUpd++;
    } else {
      r = { pid: ppmNextId++, year: g.year, month: g.m, no: no++, plant: p, projectAs: 'code',
        capacity: pj.capacity || pvImp.cap || '', unit: pj.unit || 'MW.', owner: pj.owner || '',
        activity: g.label, type: g.type, round: '', budget: 0, actual: 0, progress: 0, start: '', end: '', days: 0,
        team: '', operators: [], operator: '', remark: '', ptype: pj.type || '', region: pj.region || '', province: pj.province || '', status: 'ยังไม่เริ่ม',
        src: 'pmplan', ...pm };
      r.workOrder = woFor('', r.planDate, r.type, r.plant, out); out.push(r); ppmRecords.push(r); nNew++;
    }
    pvRecalc(r);
  });
  // งานที่นำเข้าไว้แต่ไม่มีในไฟล์แล้ว: งานที่สร้างจากการนำเข้า → ลบ • งานเดิมของเว็บที่เคยรวมไว้ → คงไว้ แค่ยกเลิกการผูก
  const nb = ppmRecords.length;
  ppmRecords = ppmRecords.filter(r => !drop.has(r.pid) && !(r.plant === p && r.pmKey && !r.pmMerged && yrs.has(sy(r)) && (!keep.has(r.pmKey) || !pvSameAct(r.activity, String(r.pmKey).split('|')[3]))));
  const nDel = nb - ppmRecords.length;
  pvSubSync();
  ppmRoundSync();
  ['QPM', 'AN'].forEach(t => { if (Array.isArray(options.ppmType) && !options.ppmType.includes(t)) options.ppmType.push(t); });
  uniq(ppmRecords.filter(r => r.plant === p && r.pmKey).map(r => r.activity)).forEach(a => { if (Array.isArray(options.ppmActivity) && !options.ppmActivity.includes(a)) options.ppmActivity.push(a); });
  saveOpts(); ppmSaveStore();
  $('pv-imp-modal').classList.remove('open'); pvImp = null;
  pvMode = 'proj'; pvProj = p; pvYear = ''; pvSel(); planpmInit(); renderCur();
  toast(`นำเข้า PM Plan แล้ว: ใหม่ ${nNew} • รวมกับงานในเว็บ ${nMg} • อัปเดต ${nUpd}${nDel ? ` • ลบงานซ้ำ/ไม่มีในไฟล์ ${nDel}` : ''}`);
}

// รวมงานเดิมของเว็บที่ชื่อโครงการเพิ่งถูกแก้ (v1.25) เข้ากับรอบแผนที่นำเข้าไว้ — กติกาเดียวกับตอนนำเข้า:
// โครงการ + ประเภทเดียวกัน (AN: Activity เดียวกัน) • วันที่ห่างกันไม่เกิน 75 วัน (QPM) / 120 วัน (AN) เลือกรอบที่ใกล้ที่สุด
// งานเดิมคงวันที่ / WO / สถานะของเว็บ แล้วรับงานย่อยและปีบริการจากรอบแผน • รอบแผนที่ถูกรวมถูกลบ (ไม่ให้ซ้ำ)
function pvMergeWeb(pids) {
  if (!pids || !pids.size) return 0;
  let n = 0; const drop = new Set();
  (ppmRecords || []).filter(r => pids.has(r.pid) && !r.pmKey).forEach(w => {
    const dw = pvWebDate(w); if (!dw) return;
    const win = w.type === 'AN' ? 120 : 75;
    const c = ppmRecords.filter(i => i.pmKey && !i.pmMerged && !drop.has(i.pid) && i.plant === w.plant && pvNorm(i.type) === pvNorm(w.type)
        && pvCanonEq(pvCanon(i.activity), pvCanon(w.activity)))
      .map(i => ({ i, d: pvDayDiff(i.planDate || pvWebDate(i), dw) })).filter(x => x.d <= win).sort((a, b) => a.d - b.d)[0];
    if (!c) return;
    const g = c.i, subs = (g.subs || []).map(s => ({ ...s })), fin = ppmStatusOf(w) === 'เสร็จแล้ว' ? (w.end || w.start) : '';
    if (fin) subs.forEach(s => { if (!s.actual) s.actual = fin; });
    ['pmKey', 'pmGuess', 'planDate', 'planEnd', 'planWeek', 'svcYear', 'freq', 'xlActual'].forEach(k => { if (g[k] != null) w[k] = g[k]; });
    Object.assign(w, { subs, activity: g.activity, src: 'pmplan', pmMerged: true, webDates: true });
    drop.add(g.pid); n++;
  });
  if (drop.size) ppmRecords = ppmRecords.filter(r => !drop.has(r.pid));
  return n;
}

// รวมงานซ้ำ (v1.21): เฉพาะงานที่นำเข้าจาก PM Plan ที่ซ้ำกันเอง (โครงการ + ประเภทเดียวกัน • AN: Activity เดียวกัน • วันที่ใกล้กัน)
// งานที่เพิ่มเองในเว็บไม่ถูกรวมอัตโนมัติ (จะรวมกับแผนเฉพาะตอนกดนำเข้า PM Plan) • จากนั้นเรียง Round ใหม่ทุกโครงการ
function pvDedupe() {
  const isImp = r => !!r.pmKey && !r.pmMerged, dOf = r => isImp(r) ? (r.planDate || pvWebDate(r)) : pvWebDate(r);
  const score = r => (isImp(r) ? 0 : 1000) + (ppmStatusOf(r) === 'เสร็จแล้ว' ? 100 : 0) + (r.subs || []).filter(s => s.actual).length;
  const fill = (to, from) => (to.subs || []).forEach(s => { if (s.actual) return; const o = (from.subs || []).find(z => z.desc === s.desc && z.act === s.act); if (o && o.actual) s.actual = o.actual; });
  const pmSheet = r => String(r.pmKey).split("|")[1];   // รอบต่างกันใน Sheet เดียวกันของไฟล์ = คนละรอบจริง ไม่รวม (v1.24)
  const gone = new Set();
  (ppmRecords || []).filter(isImp).forEach(x => {
    if (gone.has(x.pid)) return; const dx = dOf(x); if (!dx) return;
    const win = x.type === 'AN' ? 120 : 60;
    const best = ppmRecords.filter(r => r !== x && isImp(r) && !gone.has(r.pid) && r.plant === x.plant && pmSheet(r) !== pmSheet(x) && pvNorm(r.type) === pvNorm(x.type)
        && pvCanonEq(pvCanon(r.activity), pvCanon(x.activity))   /* v1.29: QPM ก็ต้อง Activity เดียวกัน */ && dOf(r) && pvDayDiff(dOf(r), dx) <= win)
      .sort((a, b) => score(b) - score(a) || pvDayDiff(dOf(a), dx) - pvDayDiff(dOf(b), dx))[0];
    if (!best) return;
    let keep = best, drop = x; if (isImp(best) && score(x) > score(best)) { keep = x; drop = best; }
    if (!keep.pmKey) {                                // งานของเว็บรับข้อมูลแผนจากงานที่นำเข้า
      ['pmKey', 'subs', 'planDate', 'planEnd', 'planWeek', 'svcYear', 'freq', 'xlActual'].forEach(k => { if (drop[k] != null) keep[k] = drop[k]; });
      Object.assign(keep, { activity: drop.activity, src: 'pmplan', pmMerged: true, webDates: true });
      if (ppmStatusOf(keep) === 'เสร็จแล้ว' && (keep.end || keep.start)) (keep.subs || []).forEach(s => { s.actual = keep.end || keep.start; });
    } else fill(keep, drop);
    gone.add(drop.pid); pvRecalc(keep);
  });
  if (gone.size) ppmRecords = ppmRecords.filter(r => !gone.has(r.pid));
  const rn = ppmRoundSync();
  return { del: gone.size, rn };
}

// ➕ เพิ่มงานจากมุมมองรายโครงการ — เปิดฟอร์มเพิ่มงานโดยเลือกโครงการ (และปี) ที่ดูอยู่ไว้ให้
function pvAdd() {
  openAddPpm();
  if (pvProj) { fillPpmProject(pvProj); $('pp-plant').value = pvProj; $('pp-plant').dispatchEvent(new Event('change')); }
  const k = ppmRowIds()[0], y = pvSheetYear(); if (k != null && y && $('pp-year-' + k)) fillPpmYearEl($('pp-year-' + k), y);
}

// ── ปีบริการ (Sheet) ────────────────────────────────────────────
// งานที่นำเข้า: เรียงตามวันที่ในแต่ละกลุ่ม แล้วนับรอบต่อปีตามความถี่ (3 ครั้ง/ปี → 3 งาน/ปี, ปีละครั้ง → 1 งาน/ปี)
// งานที่เพิ่มเอง: อยู่ในปีบริการที่ช่วงวันที่ครอบคลุม • ไม่มีงานนำเข้า → ใช้ปีปฏิทินแทน
const PV_PERY = { 'quarterly': 4, '3 times a year': 3, 'semi-annually': 2, 'annually': 1, 'yearly': 1 };
const pvDt = r => String(r.planDate || r.start || `${r.year}-${String(r.month || 1).padStart(2, '0')}-15`);
function pvSvc(all) {
  const of = new Map(), grp = {}, td = today();
  all.filter(r => r.pmKey).forEach(r => { const k = r.type === 'QPM' ? 'QPM' : r.type + '|' + pvNorm(r.activity); (grp[k] = grp[k] || []).push(r); });
  Object.values(grp).forEach(list => {
    // จำนวนงานต่อปี = จำนวนงานทั้งหมด ÷ จำนวน Sheet (ปัดเศษ) • งานที่เหลือเศษอยู่ในปีสุดท้าย ไม่เกินจำนวน Sheet
    const S = Math.max(0, ...list.map(r => +r.svcYear || 0)), mode = S ? Math.max(1, Math.round(list.length / S)) : 0;
    const per = mode || PV_PERY[pvPer((list.find(r => PV_PERY[pvPer(r.freq)]) || {}).freq)] || (list[0].type === 'AN' ? 1 : 0); if (!per) return;
    list.sort((a, b) => pvDt(a).localeCompare(pvDt(b))).forEach((r, i) => of.set(r.pid, S ? Math.min(S, Math.floor(i / per) + 1) : Math.floor(i / per) + 1));
  });
  const st = {}; all.forEach(r => { const s = of.get(r.pid); if (s && (!st[s] || pvDt(r) < st[s])) st[s] = pvDt(r); });
  const keys = Object.keys(st).map(Number).sort((a, b) => a - b);
  if (!keys.length) {
    const ys = uniq(all.map(r => r.year)).filter(Boolean).sort((a, b) => a - b), ty = +td.slice(0, 4);
    all.forEach(r => of.set(r.pid, ys.indexOf(r.year) + 1));
    const cur = ys.includes(ty) ? ys.indexOf(ty) + 1 : Math.max(1, ys.filter(y => y <= ty).length);
    return { of, n: ys.length, cur, start: ys.map(y => `${y}-01-01`) };
  }
  for (let k = 2; k <= keys[keys.length - 1]; k++) if (!st[k]) st[k] = st[k - 1];
  const n = keys[keys.length - 1], at = d => { let s = 1; for (let k = 1; k <= n; k++) if (st[k] && st[k] <= d) s = k; return s; };
  all.forEach(r => { if (!of.has(r.pid)) of.set(r.pid, at(pvDt(r))); });
  return { of, n, cur: at(td), start: Array.from({ length: n }, (_, i) => st[i + 1]) };
}
// ปีปฏิทินที่จะใส่ในฟอร์มเพิ่มงาน: ปีนี้ถ้าอยู่ใน Sheet ที่เลือก ไม่งั้นใช้ปีที่ Sheet เริ่ม
function pvSheetYear() {
  const sv = pvSvcInfo, ty = +today().slice(0, 4); if (!sv || pvYear === 'all' || !sv.start.length) return ty;
  const i = +pvYear - 1, a = sv.start[i], b = sv.start[i + 1] || '9999'; if (!a) return ty;
  return today() >= a && today() < b ? ty : +a.slice(0, 4);
}
// ไฟล์ไม่ได้ระบายช่องแผนของรายการปีละครั้งใน Sheet นี้ แต่ Sheet อื่นมี → ใช้สัปดาห์เดียวกับ Sheet ที่ใกล้ที่สุด (ปีก่อนก่อน)
function pvRefPlan(sh, it) {
  if (pvPerType(it.per) !== 'AN' || !pvImp) return null;
  const others = pvImp.sheets.filter(s => s !== sh).sort((a, b) => Math.abs(a.year - sh.year) - Math.abs(b.year - sh.year) || a.year - b.year);
  for (const s of others) { const o = s.items.find(x => x.sec === it.sec && x.desc === it.desc && x.plan.length); if (o) return [o.plan[0]]; }
  return null;
}

// เดือน/ปี/สัปดาห์ของช่องที่ i ใน Sheet (ไฟล์เก่าที่ไม่มี cols: เริ่ม ม.ค.)
const pvCol = (sh, i) => (sh.cols && sh.cols[i]) || { y: sh.year, m: Math.floor(i / 4) + 1, w: i % 4 + 1 };
function pvRange(sh) {
  const a = pvCol(sh, 0), b = pvCol(sh, 47), f = c => `${PPM_MN[c.m]} ${c.y}`;
  return a.y === b.y && a.m === 1 && b.m === 12 ? String(a.y) : `${f(a)} – ${f(b)}`;
}

// ความถี่ในไฟล์ (v1.24): รองรับหลายแบบ เช่น "3 times a year", "Every 3 month", "Every 6 months", "Twice a year", "Quarterly", "Annually"
// รายวัน/สัปดาห์/เดือน → ไม่นำเข้า • 2–6 ครั้งต่อปี หรือทุก 2–6 เดือน → QPM • ปีละครั้ง / ทุก 12 เดือน → AN
function pvPerType(per) {
  const s = pvPer(per); if (!s) return '';
  if (PV_PER[s]) return PV_PER[s];
  if (/daily|day|week/.test(s)) return 'skip';
  let m = s.match(/every\s*(\d+)\s*(month|mth|m\b)/); if (m) { const n = +m[1]; return n <= 1 ? 'skip' : n >= 12 ? 'AN' : 'QPM'; }
  if (/every\s*(year|12)/.test(s) || /\d+\s*years?/.test(s)) return 'AN';   // ทุก 2 ปี ฯลฯ → AN (ทำเฉพาะปีที่ระบายช่องแผน)
  if (/three|four\s*times/.test(s)) return 'QPM';
  m = s.match(/(\d+)\s*(times?|ครั้ง)/); if (m) { const n = +m[1]; return n <= 1 ? 'AN' : n > 6 ? 'skip' : 'QPM'; }
  if (/twice|semi|half|bi-?annual|quarter/.test(s)) return 'QPM';
  if (/annual|yearly|once a year|ปีละ/.test(s)) return 'AN';
  if (/month/.test(s)) return 'skip';
  return '';
}
