'use strict';
// ═══ Allocate — % เงินเดือนตามโครงการ (v1.58) ═══════════════════════════════════════════
// คิดจากงานในหน้า Smart O&M Calendar (calItems) ของเดือนที่เลือก ไม่มีตัวเลขเงินเดือนในระบบ มีเฉพาะ %
//  • ทีม HO  = kWp ของแต่ละโครงการที่มีงานในเดือนนั้น ÷ kWp รวม (เอาโครงการที่ไม่ได้ดูแลออกได้รายคน)
//  • ช่าง MT = วันทำงานจริงจากงาน PM & AN + เคส CM • วันเดียวหลายงาน = แบ่งวันเท่า ๆ กัน
//  • ส่วนกลาง = 100% ลงโครงการกลาง (เช่น 2026OM-MT)
// ตั้งค่าเก็บใน options.alloc: ho / ct / mtAdd / mtDel = ['s:<sid>' หรือ 'n:<ชื่อ>'], alias = { ชื่อในงาน: คน }, ex = { คน: [โครงการที่ไม่ดูแล] }, ctp = โครงการกลาง
const AL = { ym: today().slice(0, 7), grp: '', q: '', view: 'ppl', cfg: false, open: new Set() };
const AL_G = { ho: 'ทีม HO', mt: 'ช่าง MT', ct: 'ส่วนกลาง' };
const AL_COST = { cm: ['I046003', 'O&M CM Manpower'], om: ['I009001', 'Operating and maintenance service'] };
const AL_CTP = { no: '02302026', name: 'Operation and Maintenance (MT)', ref: '2026OM-MT', cost: '2026OM-MT', detail: 'O&M Maintenance' };
const alSp = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const alCfg = () => options.alloc || {};
const alPct = v => (v * 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
const alNum = v => v.toLocaleString('en-US', { maximumFractionDigits: 2 });

// ── รายชื่อแต่ละทีม ──
// ค่าเริ่มต้นดูจากตำแหน่งในรายชื่อพนักงาน: ผู้จัดการ / Senior / Coordinator ส่วนกลาง = HO • Coordinator สาขา = ส่วนกลาง • ที่เหลือ = ช่าง MT
const alIsMt = s => /MAINTENANCE SERVICE/i.test(s.team || '') || /^(senior\s+)?maintenance\b/i.test(alSp(s.position));
function alTeams() {
  const c = alCfg(), all = staff.filter(alIsMt), k = s => 's:' + s.sid, pos = s => alSp(s.position).toUpperCase(), br = s => /BRANCH/i.test(s.team || '');
  const ct = c.ct || all.filter(s => /COORDINATOR/.test(pos(s)) && br(s)).map(k);
  const ho = (c.ho || all.filter(s => /MANAGER|^SENIOR|COORDINATOR/.test(pos(s)) && !(/COORDINATOR/.test(pos(s)) && br(s))).map(k)).filter(x => !ct.includes(x));
  const del = c.mtDel || [], mt = uniq([...all.map(k), ...(c.mtAdd || [])]).filter(x => !ct.includes(x) && !ho.includes(x) && !del.includes(x));
  const live = x => !x.startsWith('s:') || staff.some(s => k(s) === x);   // พนักงานที่ถูกลบออกจากรายชื่อแล้ว ไม่ต้องแสดง
  return { ho: ho.filter(live), mt: mt.filter(live), ct: ct.filter(live) };
}
function alPerson(key) {
  const s = key.startsWith('s:') ? staff.find(x => 's:' + x.sid === key) : null;
  return { key, s, name: s ? alSp(s.name) || staffLabel(s) : key.slice(2), nick: s ? alSp(s.nick) : '', pos: s ? alSp(s.position) : '', team: s ? alSp(s.team) : '' };
}
// ชื่อผู้ปฏิบัติในงาน → คน (ชื่อที่จับคู่เอง → รายชื่อพนักงาน → ชื่อที่พิมพ์เพิ่มไว้)
function alWho(op, keys) {
  const n = alSp(op), a = (alCfg().alias || {})[n]; if (a) return a;
  const lc = n.toLowerCase(), s = staffFind(n) || staff.find(x => alSp(staffLabel(x)).toLowerCase() === lc); if (s) return 's:' + s.sid;
  return keys.find(k => k.startsWith('n:') && k.slice(2).toLowerCase() === lc) || null;
}

// ── โครงการของงานในปฏิทิน → เลขโครงการ, Ref code, Cost code, kWp ──
function alProj(it, memo) {
  const mk = it.src + '|' + it.pjFull; if (memo.has(mk)) return memo.get(mk);
  const nm = pjCanon(it.pjFull), p = (pjRecords || []).find(x => x.name === nm), t = v => { v = alSp(v); return /^(ยังไม่|-$)/.test(v) ? '' : v; };
  // งาน CM = เลขโครงการ ERP (ประกัน) • งาน PM & AN และโครงการที่มีเฉพาะสัญญา OM = เลขโครงการ OM
  const omOnly = !!p && (!t(p.refErp) || (t(p.noErp) && t(p.noErp) === t(p.noOm))), om = p ? (it.src === 'ppm' && !!t(p.codeOm)) || omOnly : it.src === 'ppm';
  const unit = p ? alSp(p.unit).toLowerCase() : '', cap = p ? (+p.capacity || 0) * (unit.startsWith('kw') ? 1 : 1000) : 0;
  const o = { no: p ? t(om ? p.noOm : p.noErp) : '', ref: (p && t(om ? p.codeOm : p.refErp)) || alSp(it.project) || nm, name: (p && (om ? p.name : t(p.nameErp) || p.name)) || nm, kwp: Math.round(cap * 100) / 100, found: !!p, cost: AL_COST[om ? 'om' : 'cm'][0], detail: AL_COST[om ? 'om' : 'cm'][1] };
  o.key = o.ref + '|' + o.cost; memo.set(mk, o); return o;
}

// ── คำนวณทั้งเดือน ──
function alCalc(ym = AL.ym) {
  const [y, m] = ym.split('-').map(Number), dim = new Date(y, m, 0).getDate(), first = Date.UTC(y, m - 1, 1), last = Date.UTC(y, m - 1, dim), T = alTeams(), keys = [...T.ho, ...T.mt, ...T.ct], memo = new Map();
  const items = calItems().filter(i => i.start <= last && i.end >= first && i.pjFull), P = new Map(), days = {}, unk = {}, noOp = new Set();
  for (let d = 1; d <= dim; d++) {
    const t = Date.UTC(y, m - 1, d), day = dfmt(t), by = {};
    items.forEach(it => {
      if (!itOn(it, t)) return;
      const pj = alProj(it, memo); if (!P.has(pj.key)) P.set(pj.key, pj);
      const ops = uniq(itOps(it, t).map(alSp).filter(x => x && x !== '-')); if (!ops.length) noOp.add(it.src + it.id);
      uniq(ops.map(op => { const w = alWho(op, keys); if (!w) unk[op] = (unk[op] || 0) + 1; return w; }).filter(Boolean)).forEach(w => { (by[w] = by[w] || []).push({ it, pj }); });
    });
    Object.keys(by).forEach(w => {
      const lv = w.startsWith('s:') ? leaves.find(l => 's:' + l.sid === w && lvCovers(l, day) && lvWorkday(day)) : null, f = !lv ? 1 : lv.half && l1(lv) ? 0.5 : 0;   // ลาเต็มวัน = ไม่นับ, ลาครึ่งวัน = 0.5
      by[w].forEach(x => (days[w] = days[w] || []).push({ day, pj: x.pj, it: x.it, v: f / by[w].length, n: by[w].length, f }));
    });
  }
  const projs = [...P.values()], res = [];
  const mk = (key, g, rows, x = {}) => { const tot = rows.reduce((s, r) => s + r.w, 0); rows.forEach(r => { r.p = tot > 0 ? r.w / tot : 0; }); rows.sort((a, b) => b.p - a.p || a.pj.ref.localeCompare(b.pj.ref, 'th')); res.push({ ...alPerson(key), g, rows, tot, ...x }); };
  T.ct.forEach(k => mk(k, 'ct', [{ pj: { ...AL_CTP, ...(alCfg().ctp || {}), found: true, kwp: 0 }, w: 1 }]));
  T.ho.forEach(k => { const ex = (alCfg().ex || {})[k] || []; mk(k, 'ho', projs.filter(p => p.kwp > 0).map(pj => ({ pj, w: ex.includes(pj.key) ? 0 : pj.kwp, ex: ex.includes(pj.key) }))); });
  T.mt.forEach(k => {
    const by = new Map(); (days[k] || []).forEach(x => { const r = by.get(x.pj.key) || by.set(x.pj.key, { pj: x.pj, w: 0, days: [] }).get(x.pj.key); r.w += x.v; if (x.v) r.days.push(x.day); });
    mk(k, 'mt', [...by.values()].filter(r => r.w > 0), { lv: uniq((days[k] || []).filter(x => x.f < 1).map(x => x.day)).length });
  });
  return { y, m, res, projs, days, unk, noOp: noOp.size, noKwp: projs.filter(p => !p.kwp || !p.no), items: items.length };
}
const l1 = l => l.from === (l.to || l.from);

// ── หน้าจอ ──
function alNav(n) {
  if (n === 0) AL.ym = today().slice(0, 7); else { const [y, m] = AL.ym.split('-').map(Number), d = new Date(y, m - 1 + n, 1); AL.ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }
  renderAlloc();
}
function alToggle(el) { const k = el.dataset.k; if (el.open) AL.open.add(k); else AL.open.delete(k); }
const alLong = s => /^\d{4}-\d{2}-\d{2}$/.test(s) ? +s.slice(8) : s;
function renderAlloc() {
  const box = $('al-body'); if (!box) return;
  const R = AL.R = alCalc(), ed = cpCanEdit(), hit = AL.hit = R.res.filter(r => (!AL.grp || r.g === AL.grp) && (!AL.q || [r.name, r.nick, r.pos, ...r.rows.map(x => x.pj.ref + ' ' + x.pj.name)].join(' ').toLowerCase().includes(AL.q.toLowerCase())));
  $('al-title').textContent = `${MONTHS[R.m]} ${R.y}`; $('al-cfg-b').style.display = ed ? '' : 'none'; $('al-cfg-b').setAttribute('aria-expanded', AL.cfg);
  document.querySelectorAll('#al-view button').forEach(b => { b.classList.toggle('on', b.dataset.v === AL.view); b.setAttribute('aria-pressed', b.dataset.v === AL.view); });
  const n = g => R.res.filter(r => r.g === g), idle = n('mt').filter(r => !r.tot), kw = R.projs.reduce((s, p) => s + p.kwp, 0);
  const card = (l, v, s, c = '') => `<div class="kpi-card ${c}"><div class="kpi-label">${l}</div><div class="kpi-value">${v}</div><div class="kpi-sub">${s}</div></div>`;
  const warn = [], unk = Object.entries(R.unk);
  if (unk.length) warn.push(`ชื่อผู้ปฏิบัติที่ไม่ตรงกับรายชื่อพนักงาน จึงยังไม่ถูกนับ: ${unk.map(([o, c]) => `<b>${esc(o)}</b> (${c} วันงาน)`).join(', ')}${ed ? ' <button type="button" class="btn-mini" onclick="AL.cfg=true;renderAlloc()">จับคู่ชื่อ</button>' : ''}`);
  if (idle.length) warn.push(`ช่างที่ไม่มีงานในปฏิทินเดือนนี้ ยังไม่มี %: ${idle.map(r => `<b>${esc(r.name)}</b>`).join(', ')}`);
  if (R.noOp) warn.push(`มี ${R.noOp} งานที่ยังไม่ได้ใส่ผู้ปฏิบัติ จึงไม่ถูกนับเป็นวันทำงานของช่าง`);
  if (R.noKwp.length) warn.push(`โครงการที่ไม่พบเลขโครงการหรือ kWp ใน Project list OM (ไม่มี kWp = ไม่รวมใน % ของทีม HO): ${R.noKwp.map(p => esc(p.ref)).join(', ')}`);
  box.innerHTML = `${AL.cfg && ed ? alCfgHtml(R) : ''}<div class="kpi-grid al-k">
    ${card('🏢 ทีม HO', n('ho').length, 'คน • แบ่งตาม kWp', 'blue')}${card('🛠️ ช่าง MT', n('mt').length, `คน • มีงาน ${n('mt').length - idle.length} คน`, 'moss')}${card('🗂️ ส่วนกลาง', n('ct').length, `คน • ${esc({ ...AL_CTP, ...(alCfg().ctp || {}) }.ref)} 100%`)}${card('📑 โครงการที่มีงาน', R.projs.length, `${alNum(kw)} kWp • จาก ${R.items} งาน`, 'amber')}</div>
  ${warn.length ? `<div class="al-w">${warn.map(w => `<p>⚠️ ${w}</p>`).join('')}</div>` : ''}
  ${!R.items ? '<div class="table-card"><div class="bg-empty">ไม่มีงานในปฏิทินเดือนนี้</div></div>' : ''}
  ${AL.view === 'xl' ? alFlatHtml(hit) : Object.keys(AL_G).map(g => alGrpHtml(g, hit.filter(r => r.g === g), ed)).join('')}`;
}
const AL_HOW = { ho: 'kWp ของโครงการ ÷ kWp รวมของโครงการที่ดูแล • โครงการมาจากงานในปฏิทินเดือนนี้ (งาน CM และสัญญา OM นับแยกกัน)', mt: 'วันทำงานในโครงการ ÷ วันทำงานทั้งหมดของช่าง • วันเดียวหลายงาน แบ่งวันเท่า ๆ กัน • ไม่นับวันลา', ct: 'ลงโครงการส่วนกลาง 100%' };
function alGrpHtml(g, L, ed) {
  if (!L.length) return '';
  const row = (r, x) => `<tr class="${x.ex ? 'al-x' : ''}">${g === 'ho' ? `<td class="c"><input type="checkbox" aria-label="ดูแล ${esc(x.pj.ref)}"${x.ex ? '' : ' checked'}${ed ? '' : ' disabled'} data-k="${esc(r.key)}" data-p="${esc(x.pj.key)}" onchange="alEx(this)"></td>` : ''}<td><b>${esc(x.pj.ref)}</b><br><small>${esc(x.pj.name)}</small></td><td>${esc(x.pj.no) || '<small>ไม่พบเลขโครงการ</small>'}</td><td>${esc(x.pj.cost)}<br><small>${esc(x.pj.detail)}</small></td>${g === 'ho' ? `<td class="r">${alNum(x.pj.kwp)}</td>` : g === 'mt' ? `<td class="r" title="วันที่ ${x.days.map(alLong).join(', ')}">${alNum(x.w)}</td>` : ''}<td class="r b">${x.ex ? '–' : alPct(x.p)}</td></tr>`;
  const tb = r => `<div class="table-wrap"><table class="bg-t al-t"><thead><tr>${g === 'ho' ? '<th class="c">ดูแล</th>' : ''}<th>โครงการ</th><th>Project No.</th><th>Cost Code</th>${g === 'ho' ? '<th class="r">kWp</th>' : g === 'mt' ? '<th class="r">วันทำงาน</th>' : ''}<th class="r">%Weight</th></tr></thead><tbody>${r.rows.map(x => row(r, x)).join('')}</tbody><tfoot><tr class="t">${g === 'ho' ? '<td></td>' : ''}<td>รวม</td><td></td><td></td>${g === 'ct' ? '' : `<td class="r">${alNum(r.tot)}</td>`}<td class="r">${r.tot ? '100.00%' : '–'}</td></tr></tfoot></table></div>`;
  const sum = r => { const on = r.rows.filter(x => !x.ex); return !r.tot ? '<span class="al-0">ไม่มีงานเดือนนี้</span>' : `<span>${on.length} โครงการ</span>${g === 'ho' ? `<span>${alNum(r.tot)} kWp</span>` : g === 'mt' ? `<span>${alNum(r.tot)} วัน${r.lv ? ` • มีงานซ้อนวันลา ${r.lv} วัน` : ''}</span>` : ''}<span class="al-top">${on.slice(0, 3).map(x => `${esc(x.pj.ref)} <b>${alPct(x.p)}</b>`).join(' • ')}${on.length > 3 ? ` • อีก ${on.length - 3}` : ''}</span>`; };
  return `<div class="table-card al-g"><div class="table-header"><h3>${AL_G[g]} <span class="count-chip">${L.length} คน</span></h3><span class="hint">${AL_HOW[g]}</span></div>
    ${L.map(r => `<details data-k="${esc(r.key)}"${AL.open.has(r.key) ? ' open' : ''} ontoggle="alToggle(this)"><summary><span class="al-nm"><b>${esc(r.name)}</b>${r.nick ? ` (${esc(r.nick)})` : ''}<small>${esc(r.pos)}</small></span>${sum(r)}</summary>${r.rows.length ? tb(r) : ''}</details>`).join('')}</div>`;
}
// ตารางแบบเดียวกับชีต Allocate ในไฟล์ Excel
const alFlat = L => L.flatMap(r => r.rows.filter(x => !x.ex && x.p > 0).map(x => ({ r, x })));
function alFlatHtml(L) {
  const F = alFlat(L);
  return `<div class="table-card"><div class="table-header"><h3>ตาราง Allocate</h3><span class="hint">${F.length} แถว • คอลัมน์ตรงกับไฟล์ Excel</span></div><div class="table-wrap tbl-scroll"><table class="bg-t al-t"><thead><tr><th>Project No</th><th>Project Name</th><th>Ref Code</th><th>Name</th><th>Department</th><th>Position</th><th class="r">%Weight</th><th>Cost Code</th><th>Details</th></tr></thead><tbody>${F.map(({ r, x }) => `<tr><td>${esc(x.pj.no)}</td><td>${esc(x.pj.name)}</td><td><b>${esc(x.pj.ref)}</b></td><td>${esc(r.name)}</td><td>${esc(r.team)}</td><td>${esc(r.pos)}</td><td class="r b">${alPct(x.p)}</td><td>${esc(x.pj.cost)}</td><td>${esc(x.pj.detail)}</td></tr>`).join('') || '<tr><td colspan="9" class="bg-empty">ไม่มีข้อมูล</td></tr>'}</tbody></table></div></div>`;
}

// ── ตั้งค่า: รายชื่อทีม จับคู่ชื่อ โครงการส่วนกลาง ──
function alCfgHtml(R) {
  const T = alTeams(), used = new Set([...T.ho, ...T.ct, ...T.mt]), free = staff.slice().sort((a, b) => staffLabel(a).localeCompare(staffLabel(b), 'th')), cp = { ...AL_CTP, ...(alCfg().ctp || {}) }, al = alCfg().alias || {};
  const chip = (g, k) => `<span class="al-c">${esc(alPerson(k).name)}<button type="button" aria-label="เอา ${esc(alPerson(k).name)} ออก" data-g="${g}" data-k="${esc(k)}" onclick="alRm(this)">✕</button></span>`;
  const add = g => `<div class="al-add"><select class="filter-sel" aria-label="เพิ่มคนใน${AL_G[g]}" onchange="alAdd('${g}',this.value)"><option value="">➕ เพิ่มจากรายชื่อพนักงาน</option>${free.filter(s => !T[g].includes('s:' + s.sid)).map(s => `<option value="s:${s.sid}">${esc(alSp(s.name) || staffLabel(s))}${used.has('s:' + s.sid) ? ' (ย้ายมา)' : ''}</option>`).join('')}</select><input type="text" class="search-input" placeholder="หรือพิมพ์ชื่อ แล้วกด Enter" aria-label="พิมพ์ชื่อเพิ่มใน${AL_G[g]}" onkeydown="if(event.key==='Enter'){event.preventDefault();alAdd('${g}','n:'+this.value)}"></div>`;
  const ops = uniq([...Object.keys(R.unk), ...Object.keys(al)]), ppl = [...T.mt, ...T.ho, ...T.ct].map(alPerson);
  return `<div class="table-card al-cfg"><div class="table-header"><h3>⚙️ ตั้งค่าทีม</h3><span class="hint">บันทึกอัตโนมัติ และใช้ร่วมกันทั้งทีม</span><button type="button" class="btn-secondary" onclick="AL.cfg=false;renderAlloc()">ปิด</button></div>
    <div class="al-3">${Object.keys(AL_G).map(g => `<div><h4>${AL_G[g]}</h4><p>${{ ho: 'แบ่งตาม kWp โครงการที่ดูแล', mt: 'ตำแหน่ง MAINTENANCE ทั้งหมด (เพิ่มเข้ามาเองเมื่อเพิ่มพนักงานใหม่)', ct: 'ลงโครงการส่วนกลาง 100%' }[g]}</p><div class="al-cs">${T[g].map(k => chip(g, k)).join('') || '<small>ยังไม่มีคน</small>'}</div>${add(g)}</div>`).join('')}</div>
    ${ops.length ? `<div class="al-s"><h4>จับคู่ชื่อในงานกับพนักงาน</h4><div class="al-m">${ops.map(o => `<label><span>${esc(o)}</span><select class="filter-sel" data-o="${esc(o)}" onchange="alAlias(this)"><option value="">— ไม่นับ —</option>${ppl.map(p => `<option value="${esc(p.key)}"${al[o] === p.key ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`).join('')}</div></div>` : ''}
    <div class="al-s"><h4>โครงการส่วนกลาง</h4><div class="al-m">${[['no', 'Project No'], ['name', 'Project Name'], ['ref', 'Ref Code'], ['cost', 'Cost Code'], ['detail', 'Details']].map(([k, n]) => `<label><span>${n}</span><input type="text" class="search-input" value="${esc(cp[k])}" onchange="alCtp('${k}',this.value)"></label>`).join('')}</div></div></div>`;
}
function alSet(f) { if (!cpCanEdit()) return; const c = JSON.parse(JSON.stringify(alCfg())); f(c); options.alloc = c; saveOpts(); renderAlloc(); }
function alAdd(g, k) {
  if (k.startsWith('n:')) { const n = alSp(k.slice(2)); if (!n) return; const s = staffFind(n); k = s ? 's:' + s.sid : 'n:' + n; }
  if (!k) return; const T = alTeams();
  alSet(c => {
    c.ho = T.ho.filter(x => x !== k); c.ct = T.ct.filter(x => x !== k); c.mtAdd = (c.mtAdd || []).filter(x => x !== k); c.mtDel = (c.mtDel || []).filter(x => x !== k);
    if (g === 'mt') c.mtAdd.push(k); else c[g].push(k);
  });
}
function alRm(b) {
  const { g, k } = b.dataset, T = alTeams();
  if (!confirm(`เอา ${alPerson(k).name} ออกจาก${AL_G[g]}?`)) return;
  alSet(c => { c.ho = T.ho.filter(x => x !== k); c.ct = T.ct.filter(x => x !== k); c.mtAdd = (c.mtAdd || []).filter(x => x !== k); if (k.startsWith('s:')) c.mtDel = uniq([...(c.mtDel || []), k]); });
}
function alAlias(el) { alSet(c => { c.alias = c.alias || {}; if (el.value) c.alias[el.dataset.o] = el.value; else delete c.alias[el.dataset.o]; }); }
function alCtp(k, v) { alSet(c => { c.ctp = { ...(c.ctp || {}) }; if (alSp(v) && alSp(v) !== AL_CTP[k]) c.ctp[k] = alSp(v); else delete c.ctp[k]; }); }
function alEx(el) { const { k, p } = el.dataset; alSet(c => { c.ex = c.ex || {}; const s = new Set(c.ex[k] || []); if (el.checked) s.delete(p); else s.add(p); if (s.size) c.ex[k] = [...s]; else delete c.ex[k]; }); }

// ── Export Excel: ชีต Allocate คอลัมน์ A–J และช่องตรวจ L–V ตำแหน่งเดียวกับไฟล์ต้นแบบ + ชีตที่มาของวันทำงาน ──
async function alExport() {
  let X; try { X = await loadExcelJS(); } catch (e) { alert(e.message); return; }
  const R = alCalc(), F = alFlat(R.res); if (!F.length) { toast('ไม่มีข้อมูลเดือนนี้'); return; }
  const wb = new X.Workbook(), ws = wb.addWorksheet('Allocate', { views: [{ state: 'frozen', ySplit: 2 }] }), end = F.length + 2, font = { name: 'Tahoma', size: 10 };
  const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } }), head = c => { c.font = { ...font, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = fill('FF2A5444'); c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; };
  ws.getCell('A1').value = `Allocate ${MONTHS[R.m]} ${R.y}`; ws.getCell('A1').font = { ...font, bold: true, size: 12 }; ws.getCell('L1').value = 'CHECK'; ws.getCell('L1').font = { ...font, bold: true };
  ['Project No', 'Project Name', 'Ref Code', 'Employee ID', 'Name', 'Department', 'Position', '%Weight', 'Cost Code', 'Details', null, 'No', 'Staff', 'Position', '%Weight', null, 'No', 'Project', null, 'No', 'Cost Code', 'Details'].forEach((h, i) => { if (h) { const c = ws.getRow(2).getCell(i + 1); c.value = h; head(c); } });
  F.forEach(({ r, x }, i) => { const w = ws.getRow(i + 3); [x.pj.no, x.pj.name, x.pj.ref, '', r.name, r.team, r.pos, x.p, x.pj.cost, x.pj.detail].forEach((v, j) => { const c = w.getCell(j + 1); c.value = v; c.font = font; if (j === 7) c.numFmt = '0.00%'; }); });
  const put = (col, list, f) => list.forEach((v, i) => f(v, i).forEach((z, j) => { const c = ws.getRow(i + 3).getCell(col + j); c.value = z; c.font = font; if (z && z.formula) c.numFmt = '0.00%'; }));
  const ppl = R.res.filter(r => r.tot > 0);
  put(12, ppl, (r, i) => [i + 1, r.name, r.pos, { formula: `SUMIF($E$3:$E$${end},M${i + 3},$H$3:$H$${end})`, result: 1 }]);
  put(17, uniq(F.map(f => f.x.pj.ref)), (v, i) => [i + 1, v]);
  put(20, uniq(F.map(f => f.x.pj.cost)), (v, i) => [i + 1, v, F.find(f => f.x.pj.cost === v).x.pj.detail]);
  [14, 46, 22, 12, 28, 30, 30, 11, 13, 32, 3, 6, 28, 30, 11, 3, 6, 22, 3, 6, 13, 32].forEach((w, i) => { ws.getColumn(i + 1).width = w; }); ws.autoFilter = { from: 'A2', to: 'J2' };
  const w2 = wb.addWorksheet('วันทำงานช่าง MT', { views: [{ state: 'frozen', ySplit: 1 }] });
  w2.addRow(['วันที่', 'ชื่อ', 'Ref Code', 'งาน', 'ประเภท', 'งานในวันนั้น', 'นับเป็นวัน']).eachCell(head);
  R.res.filter(r => r.g === 'mt').forEach(r => (R.days[r.key] || []).forEach(d => { w2.addRow([d.day, r.name, d.pj.ref, d.it.activity, d.it.src === 'ppm' ? 'PM & AN' : 'CM', d.n, d.v]).eachCell(c => { c.font = font; }); }));
  w2.getColumn(7).numFmt = '0.00'; [12, 28, 22, 40, 10, 12, 11].forEach((w, i) => { w2.getColumn(i + 1).width = w; });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = `Allocate_${AL.ym}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  toast(`Export แล้ว ${ppl.length} คน ${F.length} แถว`);
}
