// ═══ 💰 Budget control (v1.41) ═══════════════════════════════════════════════
// ข้อมูลมาจากไฟล์ "OM Dashboard 20xx.html" (ผู้ดูแลอัปโหลด) → อ่านเฉพาะบรรทัด const D = {...} ด้วย JSON.parse (ไม่รันโค้ดในไฟล์)
// เก็บเฉพาะยอดที่ใช้ในแถว 'budget' ของคลาวด์ — อ่านได้เฉพาะผู้ดูแลและผู้ที่ได้ติ๊กแท็บนี้ (cloud-budget.sql)
// ห้ามเก็บลงเครื่อง (localStorage) และห้ามใส่ตัวเลขจริงในโค้ด เพราะ repo นี้เป็นสาธารณะ
const BGT = { d: null, ver: null, err: '', busy: false, site: -1, sort: ['net', 1], y: 0, fy: 0, view: 'ov', all: [] };   // y = ปีของ ② ③, fy = ปีข้างหน้าที่เลือก (ใช้ทั้งสองมุมมอง) ('all' = ทุกปีข้างหน้ารวมกัน)
const BG_G = { QPM: ['I009004', 'I009005'], AN: ['I009006', 'I009007'], MT: ['I009001', 'I009201'] };   // I009010 Monitor ไม่นำมารวม
const BG_N = { I009004: 'External (ผรม.)', I009005: 'Internal', I009006: 'External (ผรม.)', I009007: 'Internal', I009001: 'Maintenance', I009201: 'Maintenance (Manpower)' };
const BG_PA = [...BG_G.QPM, ...BG_G.AN], BG_LB = BG_G.MT, BG_SUB = ['I009004', 'I009006'], BG_INT = ['I009005', 'I009007'], BG_MON = 'I009010';
const bgCloud = () => typeof CLOUD !== 'undefined' && CLOUD.on;
const bgAdmin = () => !bgCloud() || CLOUD.role === 'admin';
const bgCan = () => !bgCloud() || !!(CLOUD.user && CLOUD.budget);
const bgF = v => v == null ? 'ไม่มีข้อมูล' : Math.abs(v) < 0.5 ? '–' : (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('en-US');
const bgPc = (a, b) => b > 0.5 ? (a / b * 100).toFixed(1) + '%' : '–';

// ── อ่านไฟล์ Dashboard ──
function bgParse(text) {
  const line = text.split(/\r?\n/).find(l => /^\s*const D\s*=\s*\{/.test(l));
  if (!line) throw new Error('ไม่พบข้อมูลในไฟล์ — ต้องเป็นไฟล์ OM Dashboard (.html)');
  let D; try { D = JSON.parse(line.replace(/^\s*const D\s*=\s*/, '').replace(/;\s*$/, '')); } catch (e) { throw new Error('อ่านข้อมูลในไฟล์ไม่ได้: ' + e.message); }
  if (!['months', 'keys', 'codes', 'sites', 'rows', 'rv'].every(k => Array.isArray(D[k]) && D[k].length) || !D.bg || !Array.isArray(D.bg.recs) || !Array.isArray(D.bg.rows) || !Array.isArray(D.bg.codes)) throw new Error('รูปแบบไฟล์เปลี่ยนไป — ไม่พบส่วนงบประมาณ (bg / rows / rv)');
  const asof = String(D.bg.asof || '').slice(0, 10), year = +String(D.months[0]).slice(0, 4), last = D.months.length - 1;
  if (!/^\d{4}-\d\d-\d\d$/.test(asof) || !year) throw new Error('ไม่พบวันที่ของข้อมูลในไฟล์');
  const NY = +asof.slice(0, 4) + 1, day = x => Date.parse(x) / 864e5, isD = x => /^\d{4}-\d\d-\d\d$/.test(x || '');
  const S = new Map(), site = i => { if (!S.has(i)) { const s = D.sites[i] || {}; S.set(i, { c: String(s.c || ''), n: String(s.n || ''), o: String(s.o || ''), no: (Array.isArray(s.nos) ? s.nos : []).map(String), en: '', b: {}, y: {}, f: {} }); } return S.get(i); };
  // ① ตลอดสัญญา: [งบ, ใช้แล้ว, PO ค้าง] • ④ f[ปี][รหัส]
  const recs = D.bg.recs, by = recs.map(() => []);
  D.bg.rows.forEach(r => { const used = (+r[4] || 0) + (+r[5] || 0), op = Math.max(0, (+r[3] || 0) - used); by[r[0]].push({ code: D.bg.codes[r[1]][0], b: +r[2] || 0, used, op, left: (+r[2] || 0) - used - op }); });
  // v1.60: a[ปี] = ใช้จริงทุก Cost Code รวม Unbook และค่าแรง (วิธีเดียวกับตาราง "งบเท่ากันทุกปี" ในไฟล์)
  D.bg.rows.forEach(r => { const s = site(recs[r[0]][1]), a = s.a = s.a || {}, p = +r[7] || 0, q = +r[8] || 0; [[2024, p], [2025, q], [NY - 1, (+r[4] || 0) - p - q + (+r[5] || 0)]].forEach(([y, v]) => { a[y] = (a[y] || 0) + v; }); });
  recs.forEach((rc, i) => {
    const s = site(rc[1]), en = isD(rc[5]) ? rc[5] : ''; if (/^\d{8}$/.test(s.c)) s.c = String(rc[2] || s.c); if (en > s.en) s.en = en;
    // Forecast: งบที่เหลือหลังหัก PO ค้าง เฉลี่ยตามวันที่เหลือในสัญญา • รหัสที่ใช้เกินงบหักออกจากรหัสที่ยังเหลือตามสัดส่วน (วิธีเดียวกับไฟล์ Dashboard)
    const up = by[i].reduce((t, r) => t + Math.max(0, r.left), 0), k = up ? Math.max(0, by[i].reduce((t, r) => t + r.left, 0)) / up : 0, a = day(NY + '-01-01');
    by[i].forEach(r => {
      const put = c => { const v = s.b[c] = s.b[c] || [0, 0, 0]; v[0] += r.b; v[1] += r.used; v[2] += r.op; };
      put('all'); if (!BG_N[r.code]) return; put(r.code);   // all = ทุก Cost Code (รวม Monitor)
      if (r.left > 0 && k && en >= NY + '-01-01') for (let y = NY; y <= +en.slice(0, 4); y++) { const n = Math.min(day(en), day(y + '-12-31')) - day(y + '-01-01') + 1, f = s.f[y] = s.f[y] || {}; f[r.code] = (f[r.code] || 0) + r.left * k * n / (day(en) - a + 1); }
    });
  });
  // ② ③ รายปี: y[ปี][รหัส] = [งบที่แบ่งตามรหัส, ต้นทุนตรง, ค่าแรง] — เลขเดือน 0 = ม.ค. ของปีในไฟล์ ติดลบ = ปีก่อน
  const code = i => String((D.codes[i] || [''])[0] || '').split('/')[0], yOf = m => year + Math.floor(m / 12), key = r => D.keys[r[3]];
  const cost = [], lump = [];   // cost: [เดือน, site, รหัส, 1 = ต้นทุนตรง / 2 = ค่าแรง, ยอด]
  D.rows.forEach(r => { if (r[0] < 0 || r[0] > last) return; const c = code(r[4]); if (['C1', 'C3'].includes(key(r))) { if (BG_PA.includes(c)) cost.push([r[0], r[1], c, 1, r[5]]); } else if (key(r) === 'C4' && c !== BG_MON) cost.push([r[0], r[1], BG_LB.includes(c) ? c : 'other', 2, r[5]]); });
  const c25 = D.c25 || [], y25 = new Set(c25.map(r => yOf(r[0]))), L = D.life && Array.isArray(D.life.rows) ? D.life : null;
  c25.forEach(r => { const c = code(r[4]); if (r[0] < 0 && ['C1', 'C3'].includes(key(r)) && BG_PA.includes(c)) cost.push([r[0], r[1], c, 1, r[5]]); });
  if (L) L.rows.forEach(r => { const y = yOf(r[0]), c = (/^(I\d{6})/.exec(L.desc[r[4]]) || [])[1]; if (r[0] >= 0) return; if (key(r) === 'C4') lump.push([y, r[1], r[6]]); else if (['C1', 'C3'].includes(key(r)) && BG_PA.includes(c) && !y25.has(y)) cost.push([r[0], r[1], c, 1, r[6]]); });
  // ช่วงเดือนที่มีต้นทุนตรงแยกรหัส → นับงบเฉพาะช่วงเดียวกัน จะได้เทียบกันได้
  const yrs = {}; cost.forEach(([m, , , j]) => { const y = yOf(m), k = ((m % 12) + 12) % 12, g = yrs[y] = yrs[y] || { a: 11, z: 0, lab: false, lump: 0 }; if (j === 1) { g.a = Math.min(g.a, k); g.z = Math.max(g.z, k); } else g.lab = true; });
  if (yrs[year]) { yrs[year].a = 0; yrs[year].z = last; }
  const add = (y, si, c, j, v) => { const s = site(si), q = s.y[y] = s.y[y] || {}; (q[c] = q[c] || [0, 0, 0])[j] += +v || 0; };
  cost.forEach(([m, si, c, j, v]) => add(yOf(m), si, c, j, v));
  D.rv.forEach(r => { const c = code(r[4]), y = yOf(r[0]), k = ((r[0] % 12) + 12) % 12, g = yrs[y]; if (g && k >= g.a && k <= g.z && ['R1', 'R3'].includes(key(r)) && BG_PA.includes(c)) add(y, r[1], c, 0, r[5]); });
  lump.forEach(([y, si, v]) => { if (yrs[y] && !yrs[y].lab) { yrs[y].lump += +v || 0; add(y, si, 'lump', 2, v); } });
  const rd = v => Math.round(v * 100) / 100, r2 = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(rd) : typeof v === 'number' ? rd(v) : r2(v)]));
  const sites = [...S.values()].filter(s => Object.keys(s.b).length || Object.keys(s.y).length).map(s => ({ ...s, b: r2(s.b), y: r2(s.y), f: r2(s.f), a: r2(s.a || {}) }));
  if (!sites.length || !yrs[year]) throw new Error('ไม่พบยอดตาม Cost Code I009001–I009201 ในไฟล์');
  Object.values(yrs).forEach(g => { g.lump = rd(g.lump); });
  return { v: 2, asof, year, ny: NY, yrs, sites };
}

// ── คำนวณ ──
function bgCalc(sites, y = BGT.y || BGT.d.year, fy = BGT.fy || BGT.d.ny, d = BGT.d) {
  const L = {}, Y = {}, F = {}; [...Object.keys(BG_N), 'other', 'lump', 'all'].forEach(c => { L[c] = [0, 0, 0]; Y[c] = [0, 0, 0]; F[c] = 0; });
  sites.forEach(s => { for (const c in s.b) s.b[c].forEach((v, i) => { L[c][i] += v; }); const q = s.y[y] || {}; for (const c in q) q[c].forEach((v, i) => { Y[c][i] += v; }); (fy === 'all' ? Object.values(s.f) : [s.f[fy] || {}]).forEach(f => { for (const c in f) F[c] += f[c]; }); });
  const g = (T, cs, i) => cs.reduce((t, c) => t + T[c][i], 0), has = d.yrs[y].lab;
  const r = { L, Y, F, has, bud: g(Y, BG_PA, 0), lab: has ? g(Y, BG_LB, 2) : null, dir: g(Y, BG_PA, 1), other: Y.other[2], lump: Y.lump[2], f: BG_PA.reduce((t, c) => t + F[c], 0), tb: g(L, BG_PA, 0), tu: g(L, BG_PA, 1), tp: g(L, BG_PA, 2) };
  [r.ab, r.au, r.ap] = L.all; r.al = r.ab - r.au - r.ap; r.left = r.tb - r.tu - r.tp; r.rem = has ? r.bud - r.lab : null; r.net = r.bud - (r.lab || 0) - r.dir; r.all = r.net - r.other;
  return r;
}
const bgFYears = d => [...new Set(d.sites.flatMap(s => Object.keys(s.f)))].map(Number).sort((a, b) => a - b);
const bgFl = (d, fy) => fy === 'all' ? `ปี ${d.ny} ขึ้นไป` : `ปี ${fy}`;
// คอลัมน์ปีข้างหน้า: 5 ปีแรกแยกรายปี ที่เหลือรวมเป็นก้อนเดียว
function bgCols(d) { const fs = bgFYears(d), r = fs.slice(5); return [...fs.slice(0, 5).map(x => ({ n: 'ปี ' + x, ys: [x], y: x })), ...(r.length ? [{ n: `ปี ${r[0]} ขึ้นไป`, ys: r }] : [])]; }
const bgFut = (sites, cs, ys) => sites.reduce((t, s) => t + ys.reduce((a, y) => a + (s.f[y] ? cs.reduce((b, c) => b + (s.f[y][c] || 0), 0) : 0), 0), 0);
// ── v1.48: Budget control + ภาพรวมโครงการ อยู่แท็บเดียวกัน ──
// ตัวกรอง (ค้นหา, Owner, ปีข้างหน้า) และการ์ดสรุปใช้ร่วมกัน • BGT.view: 'ov' = ภาพรวม (budgetview.js), 'proj' = Project Budget (overview.js), 'cost' = งบตาม Cost Code
// โครงการทั้งหมดมาจาก ovBuild() ซึ่งจับคู่งบกับ Project list OM แล้ว — งบแต่ละก้อนอยู่ในแถวเดียวเสมอ ยอดรวมสองมุมมองจึงตรงกัน
function bgHit() {
  const q = $('bg-q').value.trim().toLowerCase(), o = $('bg-owner').value, one = BGT.site >= 0 ? BGT.d.sites[BGT.site] : null;
  return BGT.all.filter(r => (!one || r.b === one) && (!BV.pk || r.key === BV.pk) && (!o || r.o === o) && (!q || [r.c, r.n, r.o, r.b ? r.b.c + ' ' + r.b.n + ' ' + r.b.o : '', ...ovCons(r)].join(' ').toLowerCase().includes(q)));
}
// งบของโครงการที่ตรงตัวกรอง (ใช้ในมุมมอง Cost Code และ Excel) • Owner ใช้ชื่อเดียวกับ Project list OM
// v1.57: ข้อมูลงบของโครงการตามวิธีแบ่งงบที่เลือก ใช้ร่วมกันทุกมุมมอง ยอดรายปีและ Forecast จึงตรงกันเสมอ (งบตลอดสัญญา ใช้จริง ค่าแรง ไม่เปลี่ยน)
const BG_EQ = new WeakMap();
function bgS(r) {
  if (!BV.eq || !r.b) return r.b;
  const k = r.st + '|' + r.en, m = BG_EQ.get(r.b); if (m && m.k === k) return m.s;
  const s = { ...r.b, y: { ...r.b.y }, f: {} }, amt = (c, h) => ((r.b.b[c] || [])[0] || 0) * h;
  Object.keys(BGT.d.yrs).forEach(y => { const h = bvShare(r, +y), o = s.y[y] = { ...(r.b.y[y] || {}) }; BG_PA.forEach(c => { const v = o[c] || [0, 0, 0]; o[c] = [amt(c, h), v[1], v[2]]; }); });
  bgFYears(BGT.d).forEach(y => { const h = bvShare(r, y); if (h) s.f[y] = Object.fromEntries(BG_PA.map(c => [c, amt(c, h)])); });
  BG_EQ.set(r.b, { k, s }); return s;
}
const bgSite = r => ({ ...bgS(r), o: r.o, ct: { st: r.st, en: r.en }, i: BGT.d.sites.indexOf(r.b) });
const bgMode = () => `<div class="bv-p" role="group" aria-label="วิธีแบ่งงบรายปี">${[[false, 'ตามไฟล์ Dashboard'], [true, 'หารเท่ากันทุกปี']].map(([v, n]) => `<button type="button" class="${BV.eq === v ? 'on' : ''}" aria-pressed="${BV.eq === v}" onclick="bvEq(${v})">${n}</button>`).join('')}</div>`;
function bgRows() { return BGT.d ? bgHit().filter(r => r.b).map(bgSite) : []; }

// ── แสดงผล ──
function renderBudget() {
  const box = $('bg-body'); if (!box) return;
  const d = BGT.d, show = !!d && bgCan();
  $('bg-tools').style.display = show ? '' : 'none'; $('bg-up').style.display = bgAdmin() && bgCan() ? '' : 'none'; $('bg-exp').style.display = show ? '' : 'none';
  if (!bgCan()) { $('bg-asof').textContent = ''; box.innerHTML = '<div class="bg-empty">🔒 คุณไม่มีสิทธิ์ดูหน้านี้ — กรุณาแจ้งผู้ดูแลระบบ</div>'; return; }
  if (BGT.ver === null && !d && bgCloud() && !BGT.err) { if (!BGT.busy) budgetLoad(); box.innerHTML = '<div class="bg-empty">กำลังโหลด…</div>'; return; }
  if (!d) { $('bg-asof').textContent = ''; box.innerHTML = `<div class="bg-empty">${BGT.err ? '⚠️ ' + esc(BGT.err) + ' <button type="button" class="btn-secondary" onclick="budgetLoad()">ลองใหม่</button>' : 'ยังไม่มีข้อมูลงบประมาณ' + (bgAdmin() ? ' — กด <b>📥 อัปโหลดไฟล์ Dashboard</b>' : ' — รอผู้ดูแลระบบอัปโหลด')}</div>`; return; }
  const ys = Object.keys(d.yrs).map(Number), fs = bgFYears(d);
  if (!ys.includes(BGT.y)) BGT.y = d.year; if (BGT.fy !== 'all' && !fs.includes(BGT.fy)) BGT.fy = fs.includes(d.ny) ? d.ny : fs[0] || d.ny;
  const y = BGT.y, fy = BGT.fy, fl = bgFl(d, fy), view = BGT.view, proj = view === 'proj', ov = view === 'ov';
  $('bg-asof').textContent = `ข้อมูลถึง ${d.asof}${d.by ? ' • อัปโหลดโดย ' + d.by : ''}`;
  const every = ovBuild(); BGT.all = every.filter(ovShow); BGT.hid = every.filter(r => !ovShow(r));
  const cur = $('bg-owner').value; $('bg-owner').innerHTML = '<option value="">ทุก Owner</option>' + uniq(BGT.all.map(r => r.o)).sort((a, b) => a.localeCompare(b, 'th')).map(o => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('');
  $('bg-fy').innerHTML = '<option value="all">ปีข้างหน้า: ทุกปีรวมกัน</option>' + fs.map(x => `<option value="${x}">ปีข้างหน้า: ${x}</option>`).join(''); $('bg-fy').value = fy;
  $('ov-en').style.display = $('ov-s').style.display = proj ? '' : 'none'; $('bg-fy').style.display = ov ? 'none' : ''; $('bg-pick').style.display = ov ? '' : 'none';
  const hit = bgHit().map(r => ({ ...r, left: ovLeft(r), z: ovCalc(r, ovYears()) })), sites = bgRows(), t = bgCalc(sites), one = bvOne() ? hit[0] || BGT.all.find(r => BV.pk ? r.key === BV.pk : r.b === d.sites[BGT.site]) : null;
  $('bg-pick').innerHTML = '<option value="">ทุกโครงการ</option>' + BGT.all.filter(r => ovHas(r, false)).sort((a, b) => a.c.localeCompare(b.c, 'th')).map(r => `<option value="${esc(r.key)}"${one && r.key === one.key ? ' selected' : ''}>${esc(r.c)}</option>`).join('');
  const list = ovFilter(hit), pr = hit.filter(r => r.z.diff != null), D = pr.reduce((s, r) => s + r.z.diff, 0), tc = hit.reduce((s, r) => s + r.z.tc, 0), over = hit.filter(r => r.z.s === 'over').length;
  $('bg-count').textContent = (ov ? hit.filter(r => ovHas(r, false)).length : proj ? list.length : sites.length) + ' โครงการ';
  const card = (l, v, s, c = '') => `<div class="kpi-card ${c}"><div class="kpi-label">${l}</div><div class="kpi-value bg-v${v < -0.5 ? ' neg' : ''}">${v == null ? '–' : bgF(v)}</div><div class="kpi-sub">${s}</div></div>`;
  const vb = (v, n, s) => `<button type="button" role="tab" aria-selected="${v === view}" class="${v === view ? 'on' : ''}" onclick="bgView('${v}')"><b>${n}</b><small>${s}</small></button>`;
  box.innerHTML = `<div class="bg-lay"><div class="bg-vs" role="tablist" aria-label="เลือกมุมมอง">${vb('ov', '📊 ภาพรวม', 'กราฟงบรายปี • อายุสัญญา • PM & AN ในสัญญา')}${vb('proj', '📈 Project Budget', 'สัญญา • งาน QPM / AN • ราคา ผรม. เทียบงบ')}${vb('cost', '💰 งบตาม Cost Code', 'งบ • ใช้จริง • ค่าแรง • Forecast')}</div><div class="bg-main">${one ? `<div class="bg-one">กำลังดูเฉพาะ <b>${esc(one.c)}</b> ${esc(one.n)} <button type="button" class="btn-mini" onclick="bvPick('')">✕ ดูทุกโครงการ</button></div>` : ''}
  ${ov ? (one ? "" : ovRecTop()) + bvHtml(hit) : `<div class="bg-kt"><span>งบทั้งหมดในสัญญา</span><span>ปี ${y}</span><span>${fy === 'all' ? 'ทุกปีข้างหน้า' : 'ปีข้างหน้า ' + fy}</span></div>
  <div class="kpi-grid bg-k">
    ${card('📚 งบตลอดสัญญาทั้งหมด', t.ab, `ทุก Cost Code • ใช้แล้ว ${bgPc(t.au, t.ab)}`)}
    ${card('💼 QPM + AN ที่ยังใช้ได้', t.left, `จากงบ ${bgF(t.tb)} • ใช้แล้ว ${bgPc(t.tu, t.tb)}`, 'moss')}
    ${card(`📉 คงเหลือสุทธิ ปี ${y}`, t.net, d.yrs[y].lab ? `หลังหักค่าแรงเหลือ ${bgF(t.rem)} แล้วหัก ผรม. และ Internal` : 'ยังไม่หักค่าแรง', t.net < -0.5 ? 'danger' : 'moss')}
    ${card(`🔮 งบที่ใช้ได้${fl}`, t.f, 'Forecast QPM + AN' + (BV.eq ? ' • หารเท่ากันทุกปี' : ''), 'amber')}
    ${card(`👷 ราคา ผรม. ${fl}`, tc, `ใส่ราคาแล้ว ${hit.filter(r => r.z.any).length} จาก ${hit.filter(ovIn).length} โครงการ`, 'blue')}
    ${card('⚖️ งบ − ผรม.', pr.length ? D : null, pr.length ? `เฉพาะที่ใส่ราคาแล้ว • เกินงบ ${over}` : 'ยังไม่มีราคาให้เทียบ', D < -0.5 ? 'danger' : 'moss')}
  </div>
  ${proj ? ovHtml(list) : bgCostHtml(sites, t)}`}${one ? "" : ovHidHtml()}</div></div>`;
  if (ov) $('bg-count').textContent = BV.rows.length + ' โครงการ'; $('bg-per').innerHTML = ov ? BV.per : `<span>แบ่งงบ</span>${bgMode()}`;
}
function bgView(v) { BGT.view = v; renderBudget(); }
// v1.55: ④ หักค่าแรง (I009001 + I009201) ของปีก่อนหน้าที่มีข้อมูล เฉพาะโครงการที่ยังมีสัญญาในปีที่เลือก • แก้ตัวเลขได้ (ลองคำนวณในหน้านี้ ไม่บันทึก)
const bgLabKey = (fy = BGT.fy) => [fy, $('bg-q').value.trim(), $('bg-owner').value, BGT.site, BV.pk].join('|');
function bgLabNext(rows, fy = BGT.fy) {
  const d = BGT.d, fs = fy === 'all' ? bgFYears(d) : [fy], ly = Object.keys(d.yrs).map(Number).filter(y => d.yrs[y].lab && y < fs[0]).sort((a, b) => b - a)[0];
  if (!ly) return { ly: null, def: null, n: 0, v: null };
  const on = y => rows.filter(s => bvLive(s.ct, y, y)), def = fs.reduce((t, y) => t + (bgCalc(on(y), ly).lab || 0), 0), set = (BGT.labX || {})[bgLabKey(fy)];
  return { ly, def, n: on(fs[0]).length, v: set == null ? def : set, set: set != null };
}
function bgLabSet(v) { const k = bgLabKey(), x = BGT.labX = BGT.labX || {}, n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); if (isFinite(n) && n >= 0) x[k] = n; else delete x[k]; renderBudget(); }
function bgCostHtml(rows, t) {
  const d = BGT.d, y = BGT.y, fy = BGT.fy, fs = bgFYears(d), ys = Object.keys(d.yrs).map(Number).sort((a, b) => b - a), fl = bgFl(d, fy), g = d.yrs[y], per = `${PPM_MN[g.a + 1]}–${PPM_MN[g.z + 1]} ${y}`;
  const td = (v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${v == null ? '<small>ไม่มีข้อมูล</small>' : bgF(v)}</td>`;
  const pick = (k, list, v, lb) => `<select class="filter-sel" aria-label="${lb}" onchange="BGT.${k}=+this.value;renderBudget()">${list.map(x => `<option value="${x}"${x === v ? ' selected' : ''}>ปี ${x}</option>`).join('')}</select>`;
  const cd = c => `<span class="bg-c">${c}</span> ${BG_N[c]}`, sum = (T, cs, i) => cs.reduce((a, c) => a + (i == null ? T[c] : T[c][i]), 0);
  // ① ตลอดสัญญา
  const lx = (n, x, cl) => `<tr class="${cl}"><td>${n}</td>${td(x[0])}${td(x[1])}${td(x[2])}${td(x[0] - x[1] - x[2], 'b')}<td class="r${x[0] > 0.5 && x[1] > x[0] ? ' neg' : ''}">${bgPc(x[1], x[0])}</td></tr>`, lr = (n, cs, cl) => lx(n, [0, 1, 2].map(i => sum(t.L, cs, i)), cl);
  // ② รายปี
  const yr = (n, cs, cl) => { const x = [0, 1].map(i => sum(t.Y, cs, i)); return `<tr class="${cl}"><td>${n}</td>${td(x[0])}${td(x[1])}${td(x[0] - x[1], 'b')}</tr>`; };
  const lb = (n, v, cl) => `<tr class="${cl}"><td>${n}</td><td class="r"><small>ไม่มีงบ</small></td>${td(v)}<td class="r">–</td></tr>`;
  const fc = bgCols(d), fr = (n, cs, cl) => `<tr class="${cl}"><td>${n}</td>${fc.map(k => td(bgFut(rows, cs, k.ys), k.y === fy ? 'on' : '')).join('')}${td(bgFut(rows, cs, fs), 'b' + (fy === 'all' ? ' on' : ''))}</tr>`;
  const st = (n, v, cl = '') => `<tr class="${cl}"><td>${n}</td>${td(v, cl ? 'b' : '')}</tr>`;
  const nx = bgLabNext(rows), nxTx = nx.ly ? `ค่าแรงปี ${nx.ly} (${PPM_MN[d.yrs[nx.ly].a + 1]}–${PPM_MN[d.yrs[nx.ly].z + 1]})` : '';
  const noLab = g.lab ? '' : `<p class="bg-n bg-w">⚠️ ปี ${y} ไม่มีค่าแรงแยกตาม Cost Code คงเหลือสุทธิจึงยังไม่หักค่าแรง${t.lump > 0.5 ? ` • ค่าแรงรวมทุกรหัสของปีนี้ ${bgF(t.lump)} บาท (รวม Monitor)` : ''}</p>`;
  // รายโครงการ
  const [k, dir] = BGT.sort, P = rows.map(s => ({ s, ...bgCalc([s]) })).sort((a, b) => { const v = x => k === 'c' ? x.s.c : k === 'o' ? x.s.o : k === 'en' ? x.s.en : x[k] || 0; const p = v(a), q = v(b); return (typeof p === 'string' ? p.localeCompare(q, 'th') : p - q) * dir; });
  const th = (id, n, c = 'r') => `<th class="${c} bg-s" onclick="bgSort('${id}')">${n}${k === id ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  return `<div class="bg-2">
    <div class="table-card"><div class="table-header"><h3>① งบตลอดสัญญา เทียบ ผรม.</h3></div><div class="table-wrap"><table class="bg-t"><thead><tr><th>รายการ</th><th class="r">งบ</th><th class="r">ใช้แล้ว</th><th class="r">PO ค้าง</th><th class="r">ยังใช้ได้</th><th class="r">% ใช้</th></tr></thead><tbody>
      ${Object.keys(BG_G).filter(x => x !== 'MT').map(x => lr(x, BG_G[x], 'h') + BG_G[x].map(c => lr(cd(c), [c], 'sub')).join('')).join('')}${lr('รวม QPM + AN', BG_PA, 't')}
      ${lr('ผรม. ทั้งหมด (I009004 + I009006)', BG_SUB, 'x')}${lr('Internal ทั้งหมด (I009005 + I009007)', BG_INT, 'x')}
      ${lx('Cost Code อื่นทั้งหมด (Monitor, รปภ., ค่าแรง ฯลฯ)', [t.ab - t.tb, t.au - t.tu, t.ap - t.tp], '')}${lx('งบตลอดสัญญาทั้งหมด', [t.ab, t.au, t.ap], 't')}</tbody></table></div>
      <p class="bg-n">ใช้แล้ว = ต้นทุนจริงรวม Unbook • ยังใช้ได้ = งบ − ใช้แล้ว − PO ค้าง • บางโครงการตั้งงบเป็น External แต่ทำจริงแบบ Internal (หรือกลับกัน) ควรดูยอดรวม QPM / AN ก่อน</p></div>
    <div class="table-card"><div class="table-header"><h3>② ปี ${y} <span class="hint">(${per})</span></h3></div><div class="table-wrap"><table class="bg-t"><thead><tr><th>รายการ</th><th class="r">งบ / Allocate</th><th class="r">Actual</th><th class="r">ต่าง</th></tr></thead><tbody>
      ${['QPM', 'AN'].map(x => yr(x, BG_G[x], 'h') + BG_G[x].map(c => yr(cd(c), [c], 'sub')).join('')).join('')}
      ${lb('ค่าแรง', t.lab, 'h')}${BG_LB.map(c => lb(cd(c), g.lab ? t.Y[c][2] : null, 'sub')).join('')}</tbody></table></div>
      <p class="bg-n">${BV.eq ? 'งบรายปี = งบตลอดสัญญา ÷ จำนวนปีของสัญญา' : 'งบรายปีเป็นการแบ่งรายได้ตามสัดส่วนงบในสัญญา'} ใช้วางแผนได้ แต่ไม่ใช่งบรายปีที่อนุมัติ</p></div>
    <div class="table-card"><div class="table-header"><h3>③ คงเหลือ <span class="hint">(${per})</span></h3>${pick('y', ys, y, 'เลือกปีของคงเหลือ')}</div><div class="table-wrap"><table class="bg-t"><tbody>
      ${st('งบ QPM + AN (I009004–I009007)', t.bud)}${st('หัก ค่าแรง (I009001 + I009201)', g.lab ? -t.lab : null)}${st('คงเหลือหลังหักค่าแรง', t.rem, 't')}
      ${st('หัก ผรม. (I009004 + I009006)', -sum(t.Y, BG_SUB, 1))}${st('หัก งาน Internal (I009005 + I009007)', -sum(t.Y, BG_INT, 1))}${st(g.lab ? 'คงเหลือสุทธิ' : 'คงเหลือสุทธิ (ยังไม่หักค่าแรง)', t.net, 't')}
      ${g.lab ? st('หัก ค่าแรงรหัสอื่น (ไม่รวม Monitor)', -t.other) + st('คงเหลือ ถ้านับค่าแรงรหัสอื่นด้วย', t.all, 'x') : ''}</tbody></table></div>${noLab}
      <p class="bg-n">เลือกปีแล้ว ② และตารางรายโครงการจะเปลี่ยนตามด้วย</p></div>
    <div class="table-card"><div class="table-header"><h3>④ Forecast: งบที่ใช้ได้${fl} <span class="hint">(${BV.eq ? 'หารเท่ากันทุกปี' : 'ตามไฟล์ Dashboard'})</span></h3></div><div class="table-wrap"><table class="bg-t"><tbody>
      ${['QPM', 'AN'].map(x => st(x, sum(t.F, BG_G[x]), 'h') + BG_G[x].map(c => st(cd(c), t.F[c]).replace('<tr class="">', '<tr class="sub">')).join('')).join('')}${st('รวม QPM + AN', t.f, 't')}
      ${nx.ly ? `<tr><td>หัก ค่าแรง (I009001 + I009201)<br><small>${nx.set ? 'แก้เอง • ค่าเริ่มต้น ' + bgF(nx.def) + ' <button type="button" class="btn-mini" onclick="bgLabSet()">ใช้ค่าเริ่มต้น</button>' : `${nxTx} ของ ${nx.n} โครงการที่ยังมีสัญญา`}</small></td><td class="r neg">− <input type="text" inputmode="decimal" class="ov-in" aria-label="ค่าแรงที่นำมาหัก" value="${Math.round(nx.v).toLocaleString('en-US')}" onchange="bgLabSet(this.value)"></td></tr>${st('คงเหลือหลังหักค่าแรง', t.f - nx.v, 't')}` : st('หัก ค่าแรง (I009001 + I009201)', null)}</tbody></table></div>
      <p class="bg-n">${BV.eq ? 'งบตลอดสัญญา ÷ จำนวนปีของสัญญา ไม่ได้หักยอดที่ใช้ไปแล้วหรือ PO ค้าง' : `งบที่ยังใช้ได้หลังหัก PO ค้าง ณ ${d.asof} เฉลี่ยตามจำนวนวันที่เหลือในสัญญา`} • นับเฉพาะโครงการที่มีวันจบสัญญา และสัญญายังไม่หมด • ยังไม่รวมสัญญาใหม่หรือการต่อสัญญา${nx.ly ? `<br>ค่าแรงใช้ยอดจริงปี ${nx.ly} เฉพาะโครงการที่สัญญายังมีผลใน${fl}${fy === 'all' ? ' นับซ้ำทุกปีที่ยังมีสัญญา' : ''} • แก้ตัวเลขเพื่อลองคำนวณได้ (ไม่บันทึก)` : ''}</p></div>
  </div>
  <div class="table-card bg-fu"><div class="table-header"><h3>📅 งบที่ใช้ได้ในปีข้างหน้า</h3><span class="hint">คลิกหัวปีเพื่อเลือกปีนั้น</span></div><div class="table-wrap"><table class="bg-t"><thead><tr><th>รายการ</th>${fc.map(k => k.y ? `<th class="r bg-s${k.y === fy ? ' on' : ''}" onclick="bgFy(${k.y})">${k.n}</th>` : `<th class="r">${k.n}</th>`).join('')}<th class="r bg-s${fy === 'all' ? ' on' : ''}" onclick="bgFy('all')">รวมทั้งหมด</th></tr></thead><tbody>
    ${['QPM', 'AN'].map(x => fr(x, BG_G[x], 'h') + BG_G[x].map(c => fr(cd(c), [c], 'sub')).join('')).join('')}${fr('รวม QPM + AN', BG_PA, 't')}</tbody></table></div>
    <p class="bg-n">${BV.eq ? 'หารเท่ากันทุกปี: งบตลอดสัญญา ÷ จำนวนปีของสัญญา ปีที่ไม่เต็มปีคิดตามจำนวนวัน' : `รวมทั้งหมดน้อยกว่า "QPM + AN ที่ยังใช้ได้" เพราะไม่นับสัญญาที่หมดก่อนปี ${d.ny} หรือไม่มีวันจบ และหักรหัสที่ใช้เกินงบออกแล้ว`}</p></div>
  <div class="table-card"><div class="table-header"><h3>รายโครงการ</h3><span class="hint">คลิกแถวเพื่อดูเฉพาะโครงการ • คลิกหัวตารางเพื่อเรียง</span></div><div class="table-wrap tbl-scroll"><table class="bg-t bg-p"><thead>
    <tr>${th('c', 'Project', '')}${th('o', 'Owner', '')}${th('en', 'จบสัญญา', '')}${th('ab', 'งบตลอดสัญญาทั้งหมด')}${th('tb', 'งบ QPM + AN')}${th('tu', 'ใช้แล้ว')}${th('left', 'ยังใช้ได้')}${th('bud', 'งบ ' + y)}${th('lab', 'ค่าแรง')}${th('rem', 'หลังหักค่าแรง')}${th('dir', 'ผรม. + Internal')}${th('net', 'สุทธิ ' + y)}${th('f', 'ใช้ได้' + fl)}</tr></thead><tbody>
    ${P.map(p => `<tr class="row-click" onclick="bgPick(${p.s.i})"><td title="${esc(p.s.n)}"><b>${esc(p.s.c || p.s.n)}</b></td><td>${esc(p.s.o)}</td><td class="nw">${esc(p.s.en) || '-'}</td>${td(p.ab)}${td(p.tb)}${td(p.tu)}${td(p.left)}${td(p.bud)}${td(p.lab)}${td(p.rem)}${td(p.dir)}${td(p.net, 'b')}${td(p.f)}</tr>`).join('') || '<tr><td colspan="13" class="bg-empty">ไม่พบโครงการตามตัวกรอง</td></tr>'}
    </tbody><tfoot><tr class="t"><td>รวม ${rows.length} โครงการ</td><td></td><td></td>${[t.ab, t.tb, t.tu, t.left, t.bud, t.lab, t.rem, t.dir, t.net, t.f].map(v => td(v)).join('')}</tr></tfoot></table></div></div>`;
}
function bgPick(i) { BGT.site = i; BV.pk = ''; if (i >= 0) BGT.view = 'cost'; renderBudget(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
function bgSort(k) { BGT.sort = [k, BGT.sort[0] === k ? -BGT.sort[1] : 1]; renderBudget(); }
function bgClear() { $('bg-q').value = ''; $('bg-owner').value = ''; $('ov-en').value = 'on'; $('ov-s').value = ''; BGT.site = -1; BV.pk = ''; BV.r = null; BV.end = false; BGT.fy = 0; renderBudget(); }
function bgFy(v) { BGT.fy = v === 'all' ? v : +v; BGT.sort = ['f', -1]; renderBudget(); }   // เลือกปี → เรียงโครงการที่ใช้ได้มากสุดขึ้นก่อน
function budgetTab() { switchTab('budget'); if (bgCloud() && bgCan() && !BGT.busy) budgetLoad(); }

// ── คลาวด์ (อ่านเมื่อเปิดแท็บ ไม่เก็บลงเครื่อง) ──
async function budgetLoad() {
  if (!bgCloud() || !bgCan()) return;
  BGT.busy = true; BGT.err = '';
  try {
    const v = await CLOUD.sb.from('app_data').select('version').eq('key', 'budget').maybeSingle(); if (v.error) throw v.error;
    if (!v.data) { BGT.d = null; BGT.ver = 0; }
    else if (v.data.version !== BGT.ver) {
      const r = await CLOUD.sb.from('app_data').select('value,version').eq('key', 'budget').maybeSingle(); if (r.error) throw r.error;
      if (r.data) { BGT.d = r.data.value; BGT.ver = r.data.version; BGT.site = -1; }
    }
  } catch (e) { BGT.err = 'โหลดข้อมูลงบประมาณไม่สำเร็จ: ' + (e.message || e); }
  BGT.busy = false; if (curTab === 'budget') renderBudget();
}
async function budgetUpload(inp) {
  const f = inp.files[0]; inp.value = ''; if (!f || !bgAdmin()) return;
  let d; try { d = bgParse(await f.text()); } catch (e) { alert(e.message); return; }
  const t = bgCalc(d.sites, d.year, d.ny, d);
  if (!confirm(`อ่านไฟล์ได้ ${d.sites.length} โครงการ (ข้อมูลถึง ${d.asof})\n\nงบตลอดสัญญาทั้งหมด: ${bgF(t.ab)}\nงบตลอดสัญญา QPM + AN: ${bgF(t.tb)}\nคงเหลือสุทธิปี ${d.year}: ${bgF(t.net)}\nForecast ${d.ny}: ${bgF(t.f)}\n\n${BGT.d ? 'แทนที่ข้อมูลเดิม (ข้อมูลถึง ' + BGT.d.asof + ')' : 'บันทึก'}หรือไม่?`)) return;
  try {
    if (bgCloud()) {
      const g = await CLOUD.sb.rpc('can_budget');                 // ยังไม่ได้รัน cloud-budget.sql → ห้ามอัปโหลด เพราะทุกคนที่ล็อกอินจะอ่านได้
      if (g.error || g.data !== true) { alert('ยังอัปโหลดไม่ได้ — ต้องรัน cloud-budget.sql ใน Supabase ก่อน เพื่อจำกัดสิทธิ์คนที่อ่านงบประมาณได้'); return; }
      const email = CLOUD.user.email, at = new Date().toISOString(); d.by = CLOUD.name || email; d.at = at;
      const c = await CLOUD.sb.from('app_data').select('version,px:value->px').eq('key', 'budget').maybeSingle(); if (c.error) throw c.error;
      if (c.data && c.data.px) d.px = c.data.px;                   // เก็บราคา ผรม. ที่ใส่ไว้ (ภาพรวมโครงการ)
      const r = c.data ? await CLOUD.sb.from('app_data').update({ value: d, version: c.data.version + 1, updated_by: email, updated_at: at }).eq('key', 'budget').eq('version', c.data.version).select('version')
        : await CLOUD.sb.from('app_data').insert({ key: 'budget', value: d, version: 1, updated_by: email }).select('version');
      if (r.error) throw r.error; if (!r.data || !r.data.length) throw new Error('มีคนอัปโหลดพร้อมกัน — ลองใหม่อีกครั้ง');
      BGT.ver = r.data[0].version;
    }
    if (!bgCloud() && BGT.d && BGT.d.px) d.px = BGT.d.px;
    BGT.d = d; BGT.err = ''; BGT.site = -1; renderBudget(); toast(`อัปเดตงบประมาณแล้ว ${d.sites.length} โครงการ`);
  } catch (e) { alert('บันทึกไม่สำเร็จ: ' + (e.message || e)); }
}

// ── Export Excel (ตามตัวกรอง): ไฟล์เดียว 4 ชีต ──
async function budgetExport() {
  if (!BGT.d || !bgCan()) return;
  let X; try { X = await loadExcelJS(); } catch (e) { alert(e.message); return; }
  const wb = new X.Workbook(); overviewSheets(wb);
  const d = BGT.d, y = BGT.y, fl = bgFl(d, BGT.fy), rows = bgRows(), md = BV.eq ? ' (หารเท่ากัน)' : '', ws = wb.addWorksheet('งบตาม Cost Code', { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
  const C = [['Project', 24, p => p.s.c], ['ชื่อโครงการ', 44, p => p.s.n], ['Owner', 18, p => p.s.o], ['จบสัญญา', 12, p => p.s.en],
    ['งบตลอดสัญญาทั้งหมด', 17, p => p.ab], ['ใช้แล้วทั้งหมด', 15, p => p.au], ['PO ค้างทั้งหมด', 14, p => p.ap], ['ยังใช้ได้ทั้งหมด', 16, p => p.al],
    ...BG_PA.flatMap(c => [[`${c} งบตลอดสัญญา`, 15, p => p.L[c][0]], [`${c} ใช้แล้ว`, 15, p => p.L[c][1]], [`${c} PO ค้าง`, 13, p => p.L[c][2]]]),
    ['ยังใช้ได้ QPM + AN', 16, p => p.left], ...BG_PA.flatMap(c => [[`${c} งบ ${y}${md}`, 14, p => p.Y[c][0]], [`${c} Actual ${y}`, 14, p => p.Y[c][1]]]),
    ...BG_LB.map(c => [`${c} ค่าแรง ${y}`, 14, p => p.has ? p.Y[c][2] : 'ไม่มีข้อมูล']), [`คงเหลือหลังหักค่าแรง ${y}`, 17, p => p.rem == null ? 'ไม่มีข้อมูล' : p.rem], [d.yrs[y].lab ? `คงเหลือสุทธิ ${y}` : `คงเหลือสุทธิ ${y} (ยังไม่หักค่าแรง)`, 17, p => p.net],
    ...BG_PA.map(c => [`${c} ใช้ได้${fl}${md}`, 15, p => p.F[c]]), [`QPM + AN ใช้ได้${fl}${md}`, 17, p => p.f], ...bgCols(d).map(k => [`QPM + AN ใช้ได้${k.n}${md}`, 15, p => bgFut(p.rs, BG_PA, k.ys)])];
  ws.columns = C.map(c => ({ width: c[1] })); ws.addRow(C.map(c => c[0]));
  rows.forEach(s => { const p = { s, rs: [s], ...bgCalc([s]) }; ws.addRow(C.map(c => c[2](p))); });
  const t = { s: { c: `รวม ${rows.length} โครงการ`, n: '', o: '', en: '' }, rs: rows, ...bgCalc(rows) }; ws.addRow(C.map(c => c[2](t)));
  ws.eachRow((r, i) => r.eachCell({ includeEmpty: true }, c => { const hd = i === 1, tot = i === rows.length + 2; c.font = { name: 'Tahoma', size: 10, bold: hd || tot, color: { argb: hd ? 'FFFFFFFF' : 'FF2C2C2C' } }; if (typeof c.value === 'number') c.numFmt = '#,##0;[Red]-#,##0'; if (hd || tot) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hd ? 'FF2A5444' : 'FFEEF4EF' } }; if (hd) c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; }));
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: C.length } };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `Budget control_${today()}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  toast(`Export แล้ว: Project Budget ${OV.rows.length} • Cost Code ${rows.length} โครงการ`);
}
