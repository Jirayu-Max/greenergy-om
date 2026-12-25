'use strict';
// ═══ Executive Dashboard ═══════════════════════════════════════════
// นิยาม (ใช้เหมือนกันทั้งหน้า):
//  งานซ่อม/บำรุงรักษา (บันทึกงาน):  เข้ามา = Received Date อยู่ในช่วง • แก้ไขแล้ว = สถานะ “เสร็จแล้ว” และ Finish อยู่ในช่วง
//                                   ค้าง = ยังไม่เสร็จ ณ วันสิ้นสุดช่วง (รวมที่ค้างมาจากก่อนช่วงนี้)
//  PM & AN (Plan PM&AN):            แผน(เข้ามา) = Start อยู่ในช่วง • เสร็จ / เลื่อน ตามสถานะ • ค้าง = ยังไม่เสร็จ/ไม่เลื่อน ที่ถึงกำหนดแล้ว
let dashPeriod = 'year';
const dashCharts = {};
const DASH_PERIODS = [['7','7 วัน'],['30','30 วัน'],['90','90 วัน'],['month','เดือนนี้'],['year','ปีนี้'],['all','ทั้งหมด'],['custom','กำหนดเอง']];
const TH_MON = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const fmtD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? `${+m[3]} ${TH_MON[+m[2]-1]} ${m[1]}` : '-'; };
const addDays = (iso, n) => dfmt(dparse(iso) + n * DAYMS);
const daysBetween = (a, b) => Math.round((dparse(b) - dparse(a)) / DAYMS);

function dashRange() {
  const t = today();
  let from = t, to = t;
  if (['7','30','90'].includes(dashPeriod)) from = addDays(t, -(+dashPeriod - 1));
  else if (dashPeriod === 'month') from = t.slice(0, 8) + '01';
  else if (dashPeriod === 'year') from = t.slice(0, 4) + '-01-01';
  else if (dashPeriod === 'all') {
    const ds = [...records.map(wlIn), ...(ppmRecords||[]).map(r => r.start)].filter(Boolean).sort();
    from = ds[0] || t;
  } else { from = $('db-start').value || t.slice(0, 4) + '-01-01'; to = $('db-end').value || t; }
  if (from > to) [from, to] = [to, from];
  const len = daysBetween(from, to) + 1;
  const prev = dashPeriod === 'all' ? null : { from: addDays(from, -len), to: addDays(from, -1) };
  return { from, to, len, prev };
}
function dashSetPeriod(p, silent) {
  dashPeriod = p;
  if (p !== 'custom') { const r = dashRange(); $('db-start').value = r.from; $('db-end').value = r.to; }
  if (!silent) renderDashboard();
}

// ── ตัวชี้วัดงานซ่อม ───────────────────────────────────────────────
// ใช้งานทุกรายการในหน้า Corrective maintenance และนับวันเข้ามาจาก Received Date (งานเก่าที่ไม่มี ใช้ Start Plan) ให้ตรงกับหน้านั้น
const wlPool = () => records;
const wlIn = r => r.received || r.date || '';
const wlDoneAt = r => r.status === 'เสร็จแล้ว' ? (r.finish || r.date || r.received) : null;
function wlMetrics(from, to) {
  const inR = x => x && x >= from && x <= to, pool = wlPool();
  const incoming = pool.filter(r => inR(wlIn(r)));
  const resolved = pool.filter(r => inR(wlDoneAt(r)));
  const backlog  = pool.filter(r => wlIn(r) <= to && !(r.status === 'เสร็จแล้ว' && (wlDoneAt(r) || '') <= to));
  return { incoming, resolved, backlog };
}
// ── ตัวชี้วัด PM & AN ──────────────────────────────────────────────
const ppmDone = r => ppmStatusOf(r) === 'เสร็จแล้ว' || (ppmStatusOf(r) !== 'เลื่อน' && r.progress >= 1);
const ppmPost = r => ppmStatusOf(r) === 'เลื่อน';
const ppmDue  = r => r.end || r.start;
function pmMetrics(list, from, to) {
  const planned = list.filter(r => r.start && r.start >= from && r.start <= to);
  const done = planned.filter(ppmDone), post = planned.filter(ppmPost);
  const open = list.filter(r => r.start && r.start <= to && !ppmDone(r) && !ppmPost(r));
  const overdue = open.filter(r => ppmDue(r) < today());
  return { planned, done, post, open, overdue, carry: open.filter(r => r.start < from) };
}

function dDelta(cur, prev, goodUp) {
  if (prev == null) return '';
  if (prev === 0) return `<span class="dl">ช่วงก่อนหน้า 0</span>`;
  const p = Math.round((cur - prev) / prev * 100);
  if (p === 0) return `<span class="dl">▬ เท่าช่วงก่อน (${prev})</span>`;
  const up = p > 0, cls = goodUp == null ? '' : (up === goodUp ? 'g' : 'b');
  return `<span class="dl ${cls}">${up ? '▲' : '▼'} ${Math.abs(p)}% จากช่วงก่อน (${prev})</span>`;
}
const rateCls = v => v == null ? 'gray' : v >= 80 ? 'moss' : v >= 50 ? 'amber' : 'danger';

function dashBuckets(from, to) {
  const len = daysBetween(from, to) + 1, out = [];
  if (len <= 14 || len <= 100) {
    const step = len <= 14 ? 1 : 7;
    for (let s = from; s <= to; s = addDays(s, step)) { const e = addDays(s, step - 1) > to ? to : addDays(s, step - 1); out.push({ s, e, label: step === 1 ? `${+s.slice(8)}/${+s.slice(5,7)}` : `${+s.slice(8)} ${TH_MON[+s.slice(5,7)-1]}` }); }
  } else {
    let y = +from.slice(0, 4), m = +from.slice(5, 7);
    while (true) {
      const ms = `${y}-${String(m).padStart(2,'0')}-01`, me = dfmt(Date.UTC(y, m, 0));
      if (ms > to) break;
      out.push({ s: ms < from ? from : ms, e: me > to ? to : me, label: TH_MON[m-1] + ' ' + String(y).slice(2) });
      m++; if (m > 12) { m = 1; y++; }
    }
  }
  return out;
}
function dashChart(id, cfg) {
  if (dashCharts[id]) dashCharts[id].destroy();
  const el = $(id); if (!el || typeof Chart === 'undefined') return;
  dashCharts[id] = new Chart(el.getContext('2d'), cfg);
}

function goWorklogBacklog() {
  [fStat, fSla].forEach(a => { a.length = 0; });
  fStat.push('กำลังดำเนินการ', 'รอดำเนินการ'); fFrom = ''; fTo = '';
  $('wl-from').value = ''; $('wl-to').value = '';
  switchTab('worklog'); msInitAll(); renderWorkLog();
}

function goWorklogFilter(opts) {          // ไปหน้าบันทึกงานพร้อมตัวกรองตามช่วงเวลาของ Dashboard
  const R = dashRange();
  [fType, fStat, fPrio, fOwner, fProject, fSla].forEach(a => { a.length = 0; });
  srch = opts.search || ''; $('srch').value = srch;
  if (opts.type) fType.push(opts.type);
  fFrom = opts.noRange ? '' : R.from; fTo = opts.noRange ? '' : R.to;
  $('wl-from').value = fFrom; $('wl-to').value = fTo;
  switchTab('worklog'); msInitAll(); renderWorkLog();
}
const hbar = (v, mx, cls) => `<div class="hb"><i class="${cls || ''}" style="width:${mx ? Math.max(v ? 3 : 0, v / mx * 100) : 0}%"></i></div>`;
// เฉลี่ยวันตั้งแต่รับเรื่องถึงเสร็จ (ไม่นับงานที่วันเสร็จอยู่ก่อนวันรับเรื่อง เพราะลงวันที่ผิด)
const avgDays = list => { const a = list.filter(r => r.finish && wlIn(r)).map(r => daysBetween(wlIn(r), r.finish)).filter(d => d >= 0); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null; };
// สีกราฟ (ตรวจแล้วแยกออกได้สำหรับคนตาบอดสี): เข้า = น้ำเงิน • เสร็จ = เขียว • ค้าง = ส้มแดง • เลื่อน = เหลือง
const DX_C = { inc: '#2E6DB4', done: '#2F8F63', open: '#D9542C', post: '#E0A021' };
function dxSpark(vals, color) {           // เส้นแนวโน้มย่อในการ์ด (จุดท้าย = ค่าล่าสุด)
  if (vals.length < 2) return '';
  const mx = Math.max(1, ...vals), w = 120, h = 30, x = i => 1 + i * (w - 6) / (vals.length - 1), y = v => h - 4 - v / mx * (h - 9), n = vals.length - 1;
  return `<svg class="dx-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMinYMax meet" aria-hidden="true"><polyline points="${vals.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}" fill="none" stroke="${color}" stroke-opacity=".5" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(n)}" cy="${y(vals[n])}" r="3.5" fill="${color}" stroke="#fff" stroke-width="1.5"/></svg>`;
}
const dxPct = (a, b) => b ? Math.round(a / b * 100) : null;
const dxPv = v => v == null ? '–' : v + '%';
const dxTable = (id, head, rows) => `<details class="dx-tv"><summary>ดูเป็นตาราง</summary><div class="table-wrap"><table class="dx-t" id="${id}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
const dxLegend = a => `<div class="dx-lg">${a.map(([n, c, line]) => `<span><i class="${line ? 'ln' : ''}" style="background:${c}"></i>${n}</span>`).join('')}</div>`;
const dxJs = v => esc(JSON.stringify(v)).replace(/"/g, '&quot;');

function renderExec() {
  const root = $('exec-root'); if (!root) return;
  $('exec-periods').innerHTML = DASH_PERIODS.map(([k, l]) => `<button type="button" class="pbtn${dashPeriod === k ? ' on' : ''}" aria-pressed="${dashPeriod === k}" onclick="dashSetPeriod('${k}')">${l}</button>`).join('');
  const R = dashRange(), t0 = today(), pool = wlPool(), B = dashBuckets(R.from, R.to);
  const cur = wlMetrics(R.from, R.to), p0 = R.prev ? wlMetrics(R.prev.from, R.prev.to) : null;
  const prv = p0 && p0.incoming.length + p0.resolved.length + p0.backlog.length ? p0 : null;      // ช่วงก่อนไม่มีข้อมูล → ไม่เทียบ
  const inc = cur.incoming.length, res = cur.resolved.length, bl = cur.backlog.length, rate = dxPct(res, inc);
  const age = r => wlIn(r) ? daysBetween(wlIn(r), R.to) : null;
  const blSla = cur.backlog.filter(r => slaEffective(r) === SLA_BREACH).length, blOld = cur.backlog.filter(r => age(r) > 30).length;
  const blIn = cur.backlog.filter(r => r.status === 'กำลังดำเนินการ').length, blPend = cur.backlog.filter(r => r.status === 'รอดำเนินการ').length;
  const blCarry = cur.backlog.filter(r => wlIn(r) < R.from).length;
  const slaMet = cur.resolved.filter(r => slaEffective(r) === SLA_MET).length, slaAll = slaMet + cur.resolved.filter(r => slaEffective(r) === SLA_BREACH).length, sla = dxPct(slaMet, slaAll);

  const all = ppmRecords || [], pmList = all.filter(r => r.type !== 'AN'), anList = all.filter(r => r.type === 'AN');
  const PM = pmMetrics(pmList, R.from, R.to), AN = pmMetrics(anList, R.from, R.to), ALL = pmMetrics(all, R.from, R.to);
  const next30 = g => g.filter(r => r.start > t0 && r.start <= addDays(t0, 30) && !ppmDone(r) && !ppmPost(r)).length;
  const omExp = [], omSoon = [];
  (pjRecords || []).forEach(p => { const d = pjDate(p.stopOM); if (!d) return; const left = Math.round((d - new Date(t0 + 'T00:00:00')) / DAYMS); if (left < 0) omExp.push(p); else if (left <= 90) omSoon.push({ p, left }); });
  omSoon.sort((a, b) => a.left - b.left); omExp.sort((a, b) => pjDate(b.stopOM) - pjDate(a.stopOM));

  // ข้อมูลรายช่วงของกราฟ
  const cnt = (f, b) => pool.filter(r => { const x = f(r); return x && x >= b.s && x <= b.e; }).length, inB = (r, b) => r.start && r.start >= b.s && r.start <= b.e;
  const sIn = B.map(b => cnt(wlIn, b)), sRes = B.map(b => cnt(wlDoneAt, b)), sBl = B.map(b => wlMetrics(b.s, b.e).backlog.length);
  const pD = B.map(b => all.filter(r => inB(r, b) && ppmDone(r)).length), pP = B.map(b => all.filter(r => inB(r, b) && ppmPost(r)).length), pO = B.map((b, i) => all.filter(r => inB(r, b)).length - pD[i] - pP[i]);

  // ── การ์ดตัวเลขหลัก ──
  const tile = (lbl, val, sub, foot, go) => `<div class="dx-k${go ? ' go' : ''}"${go ? ` role="button" tabindex="0" onclick="${go}" onkeydown="if(event.key==='Enter')this.click()"` : ''}><div class="dx-kl">${lbl}</div><div class="dx-kv">${val}</div><div class="dx-ks">${sub}</div><div class="dx-kf">${foot}</div></div>`;
  const meter = v => `<div class="dx-m ${rateCls(v)}"><i style="width:${Math.min(100, v || 0)}%"></i></div>`;
  const dl = (c, k, up) => prv ? '<br>' + dDelta(c, prv[k].length, up) : '';
  const kpis = tile('งานซ่อมเข้ามา', inc, 'Corrective maintenance ในช่วงนี้' + dl(inc, 'incoming', null), dxSpark(sIn, DX_C.inc), 'goWorklogFilter({})')
    + tile('แก้ไขแล้ว', res, `ปิดงานได้ ${dxPv(rate)} ของงานที่เข้ามา` + dl(res, 'resolved', true), dxSpark(sRes, DX_C.done))
    + tile('งานซ่อมค้าง', bl, `กำลังทำ ${blIn} • รอดำเนินการ ${blPend}` + dl(bl, 'backlog', false), dxSpark(sBl, DX_C.open), 'goWorklogBacklog()')
    + tile('SLA ทันกำหนด', dxPv(sla), slaAll ? `ทัน ${slaMet} จาก ${slaAll} งานที่กำหนด SLA` : 'ไม่มีงานที่กำหนด SLA', meter(sla))
    + tile('PM เสร็จตามแผน', dxPv(dxPct(PM.done.length, PM.planned.length)), `เสร็จ ${PM.done.length} จาก ${PM.planned.length} งาน`, meter(dxPct(PM.done.length, PM.planned.length)), "switchTab('planpm')")
    + tile('AN เสร็จตามแผน', dxPv(dxPct(AN.done.length, AN.planned.length)), `เสร็จ ${AN.done.length} จาก ${AN.planned.length} งาน`, meter(dxPct(AN.done.length, AN.planned.length)), "switchTab('planpm')");

  // ── แถบสิ่งที่ต้องติดตาม ──
  const at = (n, lbl, cls, go) => `<button type="button" class="${n ? cls : 'ok'}" onclick="${go}"><b>${n}</b><span>${lbl}</span></button>`;
  const alerts = at(blOld, 'งานซ่อมค้างเกิน 30 วัน', 'bad', 'goWorklogBacklog()') + at(blSla, 'งานค้างเกิน SLA', 'bad', 'goWorklogBacklog()') + at(ALL.overdue.length, 'PM / AN เลยกำหนด', 'bad', "switchTab('planpm')")
    + at(omExp.length, 'สัญญา O&amp;M หมดอายุแล้ว', 'bad', "switchTab('projects')") + at(omSoon.length, 'สัญญาหมดใน 90 วัน', 'warn', "switchTab('projects')");

  // ── อายุงานค้าง + โครงการที่ค้างมาก ──
  const ages = [['ไม่เกิน 7 วัน', a => a <= 7], ['8–30 วัน', a => a > 7 && a <= 30], ['31–90 วัน', a => a > 30 && a <= 90], ['เกิน 90 วัน', a => a > 90]].map(([n, f], i) => [n, cur.backlog.filter(r => age(r) != null && f(age(r))).length, 'a' + i]);
  const aMax = Math.max(1, ...ages.map(a => a[1])), pc = {}; cur.backlog.forEach(r => { const k = r.project || 'ไม่ระบุโครงการ'; pc[k] = (pc[k] || 0) + 1; });
  const pTop = Object.entries(pc).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  const agePanel = `<section class="dx-p"><header><h3>อายุงานซ่อมค้าง</h3><a onclick="goWorklogBacklog()">ดู ${bl} งาน ›</a></header>
    <div class="dx-ag">${ages.map(([n, v, c]) => `<span>${n}</span><div class="hb"><i class="${c}" style="width:${v / aMax * 100}%"></i></div><b>${v}</b>`).join('')}</div>${blCarry ? `<p class="dx-n">ค้างมาจากก่อนช่วงนี้ ${blCarry} งาน</p>` : ''}
    <h4>โครงการที่ค้างมากที่สุด</h4>${pTop.length ? `<ol class="dx-top">${pTop.map(([k, v]) => `<li title="${esc(k)}"><span>${esc(k === 'ไม่ระบุโครงการ' ? k : cmProj(k))}</span><b>${v}</b></li>`).join('')}</ol>` : '<p class="dx-n">ไม่มีงานค้าง</p>'}</section>`;

  // ── Type of work ──
  const typeNames = uniq([...typesList(), ...[...cur.incoming, ...cur.resolved, ...cur.backlog].map(r => r.typeOfWork || 'ไม่ระบุ')]);
  const tr = (c, p) => prv ? `<small title="ช่วงก่อน ${p}">${c > p ? '▲' : c < p ? '▼' : '▬'}</small>` : '';
  const tRows = typeNames.map(tn => {
    const f = r => (r.typeOfWork || 'ไม่ระบุ') === tn, a = cur.incoming.filter(f).length, b = cur.resolved.filter(f).length;
    return { tn, inc: a, res: b, bl: cur.backlog.filter(f).length, rate: dxPct(b, a), prev: prv ? prv.incoming.filter(f).length : 0 };
  }).filter(x => x.inc + x.res + x.bl > 0).sort((x, y) => y.inc - x.inc || y.bl - x.bl);
  const tMax = Math.max(1, ...tRows.map(x => x.inc));
  const typePanel = `<section class="dx-p"><header><h3>แยกตาม Type of work</h3><small>คลิกแถวเพื่อดูงาน</small></header>
    <div class="table-wrap"><table class="dx-t"><thead><tr><th>ประเภทงาน</th><th>เข้ามา</th><th>แก้ไขแล้ว</th><th>ค้าง</th><th>ปิดงาน</th></tr></thead><tbody>
    ${tRows.length ? tRows.map(x => `<tr class="go" onclick="goWorklogFilter({type:${dxJs(x.tn)}})"><td>${esc(x.tn)}${hbar(x.inc, tMax, 'tb')}</td><td>${x.inc}${tr(x.inc, x.prev)}</td><td>${x.res}</td><td class="${x.bl ? 'w' : 'z'}">${x.bl}</td><td>${dxPv(x.rate)}</td></tr>`).join('') : '<tr><td colspan="5" class="dx-n">ไม่มีงานในช่วงนี้</td></tr>'}</tbody></table></div></section>`;

  // ── Job Description ที่เกิดบ่อยสุด ──
  const jdMap = {}, jds = r => uniq((r.jobDescriptions || []).map(j => (j || '').trim()));
  [['inc', cur.incoming], ['res', cur.resolved], ['bl', cur.backlog]].forEach(([key, list]) => list.forEach(r => jds(r).forEach(k => (jdMap[k] = jdMap[k] || { inc: [], res: [], bl: [] })[key].push(r))));
  const prevJd = {}; if (prv) prv.incoming.forEach(r => jds(r).forEach(k => { prevJd[k] = (prevJd[k] || 0) + 1; }));
  const jdRows = Object.entries(jdMap).map(([k, v]) => { const c = {}; v.inc.forEach(r => { if (r.project) c[r.project] = (c[r.project] || 0) + 1; }); const e = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return { k, inc: v.inc.length, res: v.res.length, bl: v.bl.length, avg: avgDays(v.res), proj: e && e[1] > 1 ? `พบมากที่ ${cmProj(e[0])} (${e[1]})` : '' }; })
    .sort((a, b) => b.inc - a.inc || b.bl - a.bl || a.k.localeCompare(b.k)).slice(0, 10);
  const noJd = cur.incoming.filter(r => !jds(r).length).length, jMax = Math.max(1, ...jdRows.map(x => x.inc));
  const jdPanel = `<section class="dx-p"><header><h3>งานที่เกิดบ่อยที่สุด 10 อันดับ</h3><small>ตาม Job Description</small></header>
    <div class="table-wrap"><table class="dx-t"><thead><tr><th>Job Description</th><th>ครั้ง</th><th>แก้ไขแล้ว</th><th>ค้าง</th><th title="เฉลี่ยจากวันรับเรื่องถึงวันเสร็จ">เฉลี่ย (วัน)</th></tr></thead><tbody>
    ${jdRows.length ? jdRows.map(x => `<tr class="go" onclick="goWorklogFilter({search:${dxJs(x.k)}})"${x.proj ? ` title="${esc(x.proj)}"` : ''}><td>${esc(x.k)}${hbar(x.inc, jMax, 'tb')}</td><td>${x.inc}${tr(x.inc, prevJd[x.k] || 0)}</td><td>${x.res}</td><td class="${x.bl ? 'w' : 'z'}">${x.bl}</td><td>${x.avg == null ? '–' : x.avg}</td></tr>`).join('') : '<tr><td colspan="5" class="dx-n">ยังไม่มี Job Description ในช่วงนี้</td></tr>'}</tbody></table></div>
    ${noJd ? `<p class="dx-n">${noJd} งานไม่ได้ระบุ Job Description</p>` : ''}</section>`;

  // ── ตาราง PM & AN ──
  const G = [PM, AN, ALL], gl = [pmList, anList, all], pr = (n, f, w) => `<tr><td>${n}</td>${G.map((m, i) => { const v = f(m, i); return `<td class="${w ? (v ? 'w' : 'z') : ''}">${v}</td>`; }).join('')}</tr>`;
  const pmPanel = `<section class="dx-p"><header><h3>สรุป PM &amp; AN</h3><a onclick="switchTab('planpm')">ไปหน้า Plan ›</a></header>
    <table class="dx-t"><thead><tr><th>งาน</th><th>PM</th><th>AN</th><th>รวม</th></tr></thead><tbody>${pr('แผนในช่วงนี้', m => m.planned.length)}${pr('เสร็จแล้ว', m => m.done.length)}${pr('เลื่อน', m => m.post.length)}${pr('ค้างสะสม', m => m.open.length, 1)}${pr('เลยกำหนด', m => m.overdue.length, 1)}${pr('ค้างจากก่อนช่วงนี้', m => m.carry.length, 1)}
    <tr class="s"><td>ถึงกำหนดใน 30 วัน</td>${gl.map(g => `<td>${next30(g)}</td>`).join('')}</tr></tbody></table></section>`;

  // ── รายการที่ต้องติดตาม ──
  const prioW = { High: 0, Medium: 1, Low: 2 };
  const topWl = [...cur.backlog].sort((a, b) => (prioW[a.priority] ?? 1) - (prioW[b.priority] ?? 1) || wlIn(a).localeCompare(wlIn(b))).slice(0, 6);
  const topPm = [...ALL.overdue].sort((a, b) => ppmDue(a).localeCompare(ppmDue(b))).slice(0, 6), topOm = [...omSoon.map(x => [x.p, `อีก ${x.left} วัน`, 'warn']), ...omExp.map(p => [p, 'หมดแล้ว', 'bad'])].slice(0, 6);
  const li = (go, name, full, sub, tag, cls) => `<li onclick="${go}" title="${esc(full)}"><div><b>${esc(name)}</b><span>${sub}</span></div>${tag ? `<em class="${cls || ''}">${esc(tag)}</em>` : ''}</li>`;
  const list = (h, link, go, items, none) => `<section class="dx-p"><header><h3>${h}</h3><a onclick="${go}">${link} ›</a></header>${items.length ? `<ul class="dx-l">${items.join('')}</ul>` : `<p class="dx-n">${none}</p>`}</section>`;
  const sec = (h, s) => `<h2 class="dx-h">${h}${s ? `<small>${s}</small>` : ''}</h2>`;

  $('exec-range').innerHTML = `${fmtD(R.from)} – ${fmtD(R.to)} (${R.len.toLocaleString()} วัน)${prv ? ` • เทียบกับ ${fmtD(R.prev.from)} – ${fmtD(R.prev.to)}` : ''}`;
  root.innerHTML = `
    <div class="dx-kpis">${kpis}</div>
    <div class="dx-alert"><h3>ต้องติดตาม</h3>${alerts}</div>
    ${sec('Corrective maintenance')}
    <div class="dx-g21"><section class="dx-p"><header><h3>งานเข้า แก้ไขแล้ว และค้างสะสม</h3>${dxLegend([['งานเข้า', DX_C.inc], ['แก้ไขแล้ว', DX_C.done], ['ค้างสะสม', DX_C.open, 1]])}</header><div class="dx-c"><canvas id="exFlow" role="img" aria-label="กราฟงานเข้า แก้ไขแล้ว และค้างสะสม"></canvas></div>${dxTable('dx-tf', ['ช่วง', 'งานเข้า', 'แก้ไขแล้ว', 'ค้างสะสม'], B.map((b, i) => [b.label, sIn[i], sRes[i], sBl[i]]))}</section>${agePanel}</div>
    <div class="dx-g11">${typePanel}${jdPanel}</div>
    ${sec('Plan PM &amp; AN')}
    <div class="dx-g21"><section class="dx-p"><header><h3>สถานะงานตามกำหนดแผน</h3>${dxLegend([['เสร็จ', DX_C.done], ['ค้าง', DX_C.open], ['เลื่อน', DX_C.post]])}</header><div class="dx-c"><canvas id="exPm" role="img" aria-label="กราฟสถานะงาน PM และ AN"></canvas></div>${dxTable('dx-tp', ['ช่วง', 'เสร็จ', 'ค้าง', 'เลื่อน'], B.map((b, i) => [b.label, pD[i], pO[i], pP[i]]))}</section>${pmPanel}</div>
    ${sec('รายการที่ต้องติดตาม')}
    <div class="dx-g111">
      ${list('งานซ่อมค้างสำคัญ', `ทั้งหมด ${bl}`, 'goWorklogBacklog()', topWl.map(r => li(`openEdit(${r.id})`, r.project ? cmProj(r.project) : '-', r.project || '', `${esc(r.typeOfWork || '')}${age(r) != null ? ` • ค้าง ${age(r)} วัน` : ''}`, r.priority, r.priority === 'High' ? 'bad' : '')), 'ไม่มีงานซ่อมค้าง')}
      ${list('PM / AN เลยกำหนด', `ทั้งหมด ${ALL.overdue.length}`, "switchTab('planpm')", topPm.map(r => li(`openEditPpm(${r.pid})`, pmProj(r.plant), r.plant, `${esc(r.type)} • ${esc(r.activity || '')}`, `เลย ${daysBetween(ppmDue(r), t0)} วัน`, 'bad')), 'ไม่มีงานเลยกำหนด')}
      ${list('สัญญา O&amp;M', 'Alert Center', "switchTab('projects')", topOm.map(([p, tag, c]) => li(`switchTab('projects');alertGo(${dxJs(p.name)})`, pmProj(p.name), p.name, `สิ้นสุด ${esc(fmtD(p.stopOM))}`, tag, c)), 'ไม่มีสัญญาใกล้หมด')}
    </div>`;

  // ── กราฟ ──
  const font = { family: "'LINE Seed Sans TH','Sarabun',sans-serif", size: 11 }, tick = { color: '#6B766F', font };
  const opt = st => ({ responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1F2A24', padding: 10, titleFont: font, bodyFont: { ...font, size: 12 }, boxWidth: 8, boxHeight: 8, boxPadding: 4 } },
    scales: { x: { stacked: st, grid: { display: false }, border: { color: '#D9D6CC' }, ticks: { ...tick, maxRotation: 0, autoSkipPadding: 10 } }, y: { stacked: st, beginAtZero: true, border: { display: false }, grid: { color: '#EFEDE6' }, ticks: { ...tick, precision: 0, maxTicksLimit: 6 } } } });
  const bar = (label, data, c, x) => ({ label, data, backgroundColor: c, borderRadius: { topLeft: 4, topRight: 4 }, maxBarThickness: 24, order: 2, ...x }), stk = { stack: 's', borderRadius: 0, borderColor: '#fff', borderWidth: { top: 2 }, borderSkipped: false };
  const labels = B.map(b => b.label);
  dashChart('exFlow', { type: 'bar', data: { labels, datasets: [bar('งานเข้า', sIn, DX_C.inc, { categoryPercentage: .7, barPercentage: .92 }), bar('แก้ไขแล้ว', sRes, DX_C.done, { categoryPercentage: .7, barPercentage: .92 }),
    { label: 'ค้างสะสม', type: 'line', data: sBl, borderColor: DX_C.open, backgroundColor: DX_C.open, borderWidth: 2, tension: 0, pointRadius: 4, pointBorderColor: '#fff', pointBorderWidth: 2, pointHoverRadius: 6, order: 1 }] }, options: opt(false) });
  dashChart('exPm', { type: 'bar', data: { labels, datasets: [bar('เสร็จ', pD, DX_C.done, stk), bar('ค้าง', pO, DX_C.open, stk), bar('เลื่อน', pP, DX_C.post, stk)] }, options: opt(true) });
}
window.addEventListener('beforeprint', () => { if (curTab === 'dashboard') Object.values(dashCharts).forEach(c => c.resize()); });
window.addEventListener('afterprint', () => { if (curTab === 'dashboard') Object.values(dashCharts).forEach(c => c.resize()); });
