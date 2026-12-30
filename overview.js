// ═══ 📈 ภาพรวมโครงการ (v1.43 • v1.48 รวมอยู่ในแท็บ Budget) ═══════════════════════════════════════════════
// รวม 3 แหล่ง: Project list OM (สัญญา) + Plan PM & AN (งานและจำนวนครั้ง/ปี) + Budget control (งบที่ใช้ได้แต่ละปี)
// ราคา ผรม. เก็บใน px ของแถว 'budget' บนคลาวด์ → สิทธิ์เดียวกับ Budget control (อ่าน: ผู้ได้รับสิทธิ์, แก้: ผู้ดูแล) และไม่เก็บลงเครื่อง
// px['p' + pid] = { note, p: { 'QPM|Inspection & Cleaning': { con: ชื่อ ผรม., y: { 2027: ราคาทั้งปี } } }, by, at } — แต่ละงานมี ผรม. 1 เจ้า ราคาต่างกันได้ทุกปี
const OV = { sort: ['left', 1], rows: [], hid: [], cur: null };   // ปีที่เทียบ = BGT.fy (ใช้ร่วมกับมุมมอง Cost Code)
const ovNz = x => String(x || '').toUpperCase().replace(/[^A-Z0-9ก-๙]/g, '');
const ovN = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) && n > 0 ? n : 0; };
const ovT = ['QPM', 'AN'];

// จำนวนครั้งต่อปีของแต่ละงาน จากแผน (นับครั้งที่ไม่ซ้ำกัน)
function ovPlan() {
  const memo = new Map(), out = new Map();
  (ppmRecords || []).forEach(j => {
    if (!ovT.includes(j.type) || !j.year) return;
    if (!memo.has(j.plant)) memo.set(j.plant, pjCanon(j.plant)); const n = memo.get(j.plant);
    if (!out.has(n)) out.set(n, {}); const k = j.type + '|' + (j.activity || '-'), a = out.get(n), y = a[k] = a[k] || {};
    (y[j.year] = y[j.year] || new Set()).add(String(j.round || '') || 'x' + (j.pid || j.no));
  });
  out.forEach(a => Object.values(a).forEach(y => Object.keys(y).forEach(k => { y[k] = y[k].size; })));
  return out;
}
function ovBuild() {
  const d = BGT.d, S = d.sites, plan = ovPlan(), used = new Set(), idx = f => { const m = new Map(); S.forEach((s, i) => f(s).forEach(k => { if (k && !m.has(k)) m.set(k, i); })); return m; };
  const byC = idx(s => [ovNz(s.c)]), byNo = idx(s => s.no || []);
  // จับคู่งบ: รหัส OM ตรงกันก่อนทุกโครงการ → เลขโครงการ → Ref.code (งบ 1 ก้อนใช้กับโครงการเดียว)
  const list = (pjRecords || []).filter(p => p.name), got = new Map(), take = f => list.forEach(p => { if (got.has(p)) return; const i = f(p); if (i != null && !used.has(i)) { got.set(p, i); used.add(i); } });
  take(p => byC.get(ovNz(p.codeOm))); take(p => [p.noOm, p.noErp].map(x => byNo.get(String(x || '').trim())).find(x => x != null)); take(p => byC.get(ovNz(p.refErp)));
  // สุดท้าย: รหัสเดียวกันแต่ไฟล์งบมี OM / ปี นำหน้า หรือมีวงเล็บต่อท้าย เช่น "OM CPT" = CPT, "OM TSR" = TSR (The Street) — ใช้เมื่อเหลือตรงกันงบเดียวเท่านั้น
  const cut = x => ovNz(String(x || '').replace(/^\s*(20)?\d\dOM(RE)?[\s_-]*|^\s*O&?M[\s_-]+/i, '')), like = p => new Set([p.refErp, p.name].flatMap(x => [ovNz(x), cut(x), cut(String(x || '').replace(/\(.*?\)/g, ' '))]).filter(x => x.length > 1));
  const cand = list.filter(p => !got.has(p)).map(p => { const w = like(p); return { p, m: S.map((s, i) => i).filter(i => !used.has(i) && w.has(cut(S[i].c))) }; });
  cand.forEach(x => { if (x.m.length === 1 && cand.filter(y => y.m.includes(x.m[0])).length === 1) { got.set(x.p, x.m[0]); used.add(x.m[0]); } });
  const rows = list.map(p => {
    const i = got.get(p);
    const b = i == null ? null : S[i], end = /^\d{4}-\d\d-\d\d$/.test(p.stopOM || '') ? p.stopOM : '';
    return { key: 'p' + p.pid, c: p.codeOm && !/ยังไม่/.test(p.codeOm) ? p.codeOm : p.refErp || pjShort(p.name) || p.name, n: p.name, o: p.owner || (b ? b.o : ''), st: p.startOM || '', en: end || (b ? b.en : ''), b, a: plan.get(p.name) || {}, cap: ovN(p.capacity) };
  });
  S.forEach((s, i) => { if (!used.has(i)) rows.push({ key: 's' + ovNz(s.c), c: s.c, n: s.n, o: s.o, st: '', en: s.en, b: s, a: {}, x: true }); });
  return rows;
}
const ovPx = r => ((BGT.d && BGT.d.px) || {})[r.key] || {};
const ovCons = r => uniq(Object.values(ovPx(r).p || {}).map(x => x.con));
const ovYears = () => (BGT.fy === 'all' ? bgFYears(BGT.d) : [BGT.fy]);
// งานของโครงการ = งานในแผน + งานที่เคยใส่ราคาไว้ • ไม่มีแผนเลย → แถวเดียวรวมทุกงาน
const ovKeys = (r, px, t) => { const k = [...new Set([...Object.keys(r.a), ...Object.keys(px.p || {})])].filter(x => x.startsWith(t + '|')).sort(); return k.length ? k : [t + '|*']; };
const ovAct = k => { const n = k.slice(k.indexOf('|') + 1); return n === '*' ? 'รวมทุกงาน (ไม่มีแผนในระบบ)' : n; };
const ovPrice = (px, k, y) => ovN((((px.p || {})[k] || {}).y || {})[y]);
// เทียบราคา ผรม. กับงบของปีที่เลือก — นับงบเฉพาะปีและกลุ่มงาน (QPM / AN) ที่ใส่ราคาแล้ว
function ovCalc(r, ys, px = ovPx(r)) {
  const o = { cnt: {}, acts: {}, bud: {}, cost: {}, priced: {}, dt: {}, miss: [] };
  ovT.forEach(t => {
    const ks = ovKeys(r, px, t), py = ys.filter(y => ks.some(k => ovPrice(px, k, y)));
    o.acts[t] = ks.map(k => ({ k, n: ovAct(k), c: ys.reduce((s, y) => s + ((r.a[k] || {})[y] || 0), 0) }));
    o.cnt[t] = o.acts[t].reduce((s, a) => s + a.c, 0);
    o.bud[t] = r.b ? bgFut([bgS(r)], BG_G[t], ys) : null; o.priced[t] = py.length > 0;
    o.cost[t] = ks.reduce((s, k) => s + ys.reduce((a, y) => a + ovPrice(px, k, y), 0), 0);
    o.dt[t] = py.length && r.b ? bgFut([bgS(r)], BG_G[t], py) - o.cost[t] : null;
    ks.forEach(k => { const m = ys.filter(y => (r.a[k] || {})[y] && !ovPrice(px, k, y)); if (m.length) o.miss.push(`${ovAct(k)} (${m.join(', ')})`); });
  });
  o.any = o.priced.QPM || o.priced.AN; o.tb = ovT.reduce((s, t) => s + (o.bud[t] || 0), 0); o.tc = o.cost.QPM + o.cost.AN;
  o.diff = o.any && r.b ? (o.dt.QPM || 0) + (o.dt.AN || 0) : null;
  o.s = !o.any ? 'none' : !r.b ? 'nob' : o.diff < -0.5 ? 'over' : o.miss.length ? 'part' : 'ok';
  return o;
}
// สัญญามีผลในปีที่เลือก (หรือมีงบให้ใช้ในปีนั้น) • ทุกปีข้างหน้า = สัญญาใช้ต่อถึงปีแรกข้างหน้า
const ovIn = r => r.z.tb > 0.5 || (BGT.fy === 'all' ? r.en >= BGT.d.ny + '-01-01' : r.en >= BGT.fy + '-01-01' && (!r.st || r.st <= BGT.fy + '-12-31'));
// แสดงเฉพาะโครงการที่มีในไฟล์งบ (Budget control) หรือมีแผน (Plan PM & AN) หรือเคยใส่ราคา ผรม. ไว้ • byYear = นับแผนเฉพาะปีที่เลือก
const ovHas = (r, byYear) => !!r.b || (byYear ? r.z.cnt.QPM + r.z.cnt.AN > 0 : Object.keys(r.a).length > 0) || Object.keys(ovPx(r).p || {}).length > 0;
// v1.50: หน้านี้แสดงเฉพาะโครงการที่อยู่ใน Project list OM และมีงาน QPM หรือ AN ในแผน
const ovShow = r => !r.x && Object.keys(r.a).length > 0;
// v1.59: เทียบยอดกับไฟล์ Dashboard — เริ่มจากยอดในไฟล์ หักโครงการที่ไม่นำมาแสดง จนเท่ากับยอดในหน้านี้ (ทุกโครงการ ไม่ขึ้นกับตัวกรอง ยกเว้นช่วงปี)
const ovWords = x => [...new Set(String(x || '').toUpperCase().replace(/[0-9]+/g, ' ').split(/[^A-Zก-๙]+/).filter(w => w.length > 1 && !/^(OM|OMRE|OMAD|RE|RENEW|SOLAR|PHASE|PM|ROOFTOP|METER)$/.test(w)))];
function ovNear(a, b) {   // ชื่อคล้ายกัน: อยู่ในอีกชื่อหนึ่ง หรือพิมพ์ต่างกัน 1 ตัวอักษร
  a = ovNz(a); b = ovNz(b); if (Math.min(a.length, b.length) < 3) return false; if (a.includes(b) || b.includes(a)) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
function ovRec() {
  const d = BGT.d, A = BGT.all, H = BGT.hid || [], S = l => l.filter(r => r.b).map(r => r.b), has = s => Object.keys(s.b).length > 0;
  const sum = l => { const t = bgCalc(l); return { n: l.filter(has).length, ab: t.ab, tb: t.tb, tu: t.tu, tp: t.tp, left: t.left }; };
  const ac = BV.ac && BGT.view === 'ov', yv = (l, y) => ac ? l.reduce((t, s) => t + bvRem(s, y), 0) : l.reduce((t, s) => t + BG_PA.reduce((a, c) => a + (d.yrs[y] ? ((s.y[y] || {})[c] || [0])[0] : (s.f[y] || {})[c] || 0), 0), 0);
  const x = H.filter(r => r.x), np = H.filter(r => !r.x), nob = A.filter(r => !r.b), names = new Set((pjRecords || []).map(p => p.name)), pl = new Map();
  (ppmRecords || []).forEach(j => { if (!ovT.includes(j.type)) return; const n = pjCanon(j.plant); if (!names.has(n)) pl.set(n, (pl.get(n) || 0) + 1); });
  return { file: sum(d.sites), x, np, nob, pl, sx: sum(S(x)), snp: sum(S(np)), show: sum(S(A)), live: (a, z) => sum(S(A.filter(r => bvLive(r, a, z)))), yr: y => [yv(d.sites, y), yv(S(x), y), yv(S(np), y), yv(S(A), y), ac ? A.reduce((t, r) => t + bvBud(r, y), 0) : yv(A.filter(r => r.b).map(bgS), y)] };
}
function ovRecTop() {
  const R = ovRec(), n = R.sx.n + R.snp.n; if (!n && !BV.eq) return '';
  return `<div class="ov-rt">🔍 ยอดหน้านี้ไม่เท่ากับไฟล์ Dashboard เพราะ${n ? `ไม่รวม <b>${n}</b> โครงการ (งบ QPM + AN ${bgF(R.sx.tb + R.snp.tb)})` : ''}${n && BV.eq ? ' และ' : ''}${BV.eq ? 'เลือกแบ่งงบแบบ <b>หารเท่ากันทุกปี</b>' : ''} <button type="button" class="btn-mini" onclick="$('ov-rec').scrollIntoView({behavior:'smooth'})">ดูคำอธิบาย</button></div>`;
}
function ovHidHtml() {
  const d = BGT.d, R = ovRec(), ov = BGT.view === 'ov', [a, z] = BV.r || [d.year, d.year], ys = ov ? bvAll(d).filter(y => y >= a && y <= z && !(BV.ac && d.yrs[y])) : [];
  const td = (v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${bgF(v)}</td>`, neg = o => ({ n: -o.n, ab: -o.ab, tb: -o.tb, tu: -o.tu, tp: -o.tp, left: -o.left });
  const line = (n, o, c = '') => `<tr class="${c}"><td>${n}</td><td class="r">${o.n < 0 ? '−' + -o.n : o.n}</td>${[o.ab, o.tb, o.tu, o.tp, o.left].map(v => `<td class="r">${bgF(v)}</td>`).join('')}</tr>`;
  const lv = ov ? R.live(a, z) : null, sub = (p, q) => Object.fromEntries(Object.keys(p).map(k => [k, p[k] - q[k]])), yt = ys.map(y => R.yr(y));
  const yl = (n, f, c = '') => `<tr class="${c}"><td>${n}</td>${yt.map((v, i) => `<td class="r${d.yrs[ys[i]] ? '' : ' fu'}">${bgF(f(v))}</td>`).join('')}<td class="r b">${bgF(yt.reduce((s, v) => s + f(v), 0))}</td></tr>`;
  // รายโครงการที่ไม่รวม
  const amt = r => bgCalc([r.b]), big = l => l.filter(r => r.b).map(r => ({ r, t: amt(r) })).filter(o => Math.abs(o.t.ab) + Math.abs(o.t.tb) > 0.5).sort((p, q) => q.t.tb - p.t.tb || q.t.ab - p.t.ab);
  const why = r => {
    if (r.x) { const p = R.nob.filter(q => [r.b.c, r.b.c.replace(/^\s*(20)?\d\d(OM(RE|AD)?|EX|AD)?\s*/i, '')].some(c => ovNear(c, q.c))); return p.length ? `อาจเป็น <b>${p.map(q => esc(q.c)).join(', ')}</b> ใน Project list OM ที่ยังไม่พบงบ → ถ้าใช่ ใส่ Project code (OM) เป็น <b>${esc(r.b.c)}</b>` : r.en && r.en < today() ? 'สัญญาเดิมที่หมดแล้ว' : 'ยังไม่ได้เพิ่มใน Project list OM'; }
    const w = ovWords(r.b.c), p = [...R.pl.keys()].filter(n => ovWords(n).some(k => w.includes(k))); return p.length ? `อาจเป็น <b>${p.map(esc).join(', ')}</b> ในแผน → ถ้าใช่ แก้ชื่อโครงการในแผนให้ตรงกับ Project list OM` : r.en && r.en < today() ? 'หมดสัญญาแล้ว' : 'ยังไม่มีงาน QPM / AN ในแผน';
  };
  const part = (n, l) => { const b = big(l), rest = l.filter(r => !b.some(o => o.r === r)); return l.length ? `<tr class="h"><td colspan="6">${n} — ${l.length} โครงการ</td></tr>${b.map(({ r, t }) => `<tr><td title="${esc(r.n)}"><b>${esc(r.b.c)}</b><br><small>${esc(r.n)}</small></td><td class="nw">${esc(r.en) || '–'}</td>${td(t.ab)}${td(t.tb)}${td(t.tu)}<td>${why(r)}</td></tr>`).join('')}${rest.length ? `<tr class="x"><td colspan="6">ไม่มียอดงบ ${rest.length} โครงการ: ${rest.map(r => esc(r.c)).join(' • ')}</td></tr>` : ''}` : ''; };
  const H = R.x.length + R.np.length;
  return `<div class="table-card" id="ov-rec"><div class="table-header"><h3>🔍 เทียบยอดกับไฟล์ Dashboard</h3><span class="hint">ทุกโครงการ ไม่ขึ้นกับคำค้นและ Owner • เทียบกับหน้า <b>งบคงเหลือ</b> ในไฟล์ ข้อมูลถึง ${esc(d.asof)}</span></div>
  <div class="table-wrap"><table class="bg-t bv-t"><thead><tr><th>งบตลอดสัญญา</th><th class="r">โครงการ</th><th class="r">งบทุก Cost Code</th><th class="r">งบ QPM + AN</th><th class="r">ใช้จริง QPM + AN</th><th class="r">PO ค้าง</th><th class="r">เหลือใช้ได้</th></tr></thead><tbody>
  ${line('ไฟล์ Dashboard', R.file, 'h')}${line('หัก ไม่พบใน Project list OM', neg(R.sx))}${line('หัก ไม่มีงาน QPM / AN ในแผน', neg(R.snp))}${line('= ยอดในหน้านี้', R.show, 't')}${ov ? line('หัก หมดสัญญาแล้ว หรือไม่มีสัญญาในช่วงปีที่เลือก', neg(sub(R.show, lv))) + line('= ตารางรายโครงการ (สัญญาที่ยังไม่หมด)', lv, 't') : ''}</tbody></table></div>
  ${ys.length ? `<div class="table-wrap"><table class="bg-t bv-t"><thead><tr><th>${BV.ac ? 'งบทุก Cost Code (เหลือใช้ได้จริง)' : 'งบ QPM + AN รายปี'}</th>${ys.map(y => `<th class="r">${y}<small>${bvPer(y)}</small></th>`).join('')}<th class="r">รวม</th></tr></thead><tbody>${yl('ไฟล์ Dashboard', v => v[0], 'h')}${yl('หัก ไม่พบใน Project list OM', v => -v[1])}${yl('หัก ไม่มีงาน QPM / AN ในแผน', v => -v[2])}${yl('= ตามไฟล์ Dashboard', v => v[3], 't')}${BV.eq ? yl('ผลจากการหารเท่ากันทุกปี', v => v[4] - v[3]) + yl('= ยอดในกราฟ', v => v[4], 't') : ''}</tbody></table></div>` : ''}
  <p class="bg-n">จำนวนโครงการนับเฉพาะที่มีงบในไฟล์ • สัญญาที่ไฟล์ใส่ไว้ในโครงการเดียวกันนับเป็น 1 จำนวนจึงอาจน้อยกว่าในไฟล์${R.nob.length ? ` • อีก ${R.nob.length} โครงการแสดงในหน้านี้แต่ไม่พบงบในไฟล์: <b>${R.nob.map(r => esc(r.c)).join(', ')}</b>` : ''} • หน้า <b>ภาพรวม</b> ในไฟล์เป็นรายได้ ต้นทุน และกำไรของเดือนที่เลือก รวมงาน CM และค่าแรงด้วย จึงเทียบกับหน้านี้โดยตรงไม่ได้</p>
  ${H ? `<details class="ov-rd"><summary>ดูรายโครงการที่ไม่รวม ${H} โครงการ พร้อมเหตุผลและวิธีแก้</summary><div class="table-wrap"><table class="bg-t"><thead><tr><th>โครงการในไฟล์</th><th>จบสัญญา</th><th class="r">งบทุก Cost Code</th><th class="r">งบ QPM + AN</th><th class="r">ใช้จริง QPM + AN</th><th>เหตุผล / วิธีแก้</th></tr></thead><tbody>${part('ไม่พบใน Project list OM', R.x)}${part('อยู่ใน Project list OM แต่ไม่มีงาน QPM / AN ในแผน', R.np)}</tbody></table></div>${R.pl.size ? `<p class="bg-n">ชื่อในแผนที่ไม่ตรงกับ Project list OM: ${[...R.pl].sort((p, q) => q[1] - p[1]).map(([n, c]) => `${esc(n)} <b>${c}</b> งาน`).join(' • ')}</p>` : ''}</details>` : ''}</div>`;
}
const ovLeft = r => r.en ? (Date.parse(r.en) - Date.parse(today())) / 864e5 + 1 : null;
function ovLeftTx(r) {
  const n = ovLeft(r); if (n == null) return '-'; if (n <= 0) return 'หมดแล้ว';
  let m = Math.round(n / 30.4375); if (m < 1) return Math.ceil(n) + ' วัน'; const y = Math.floor(m / 12); m %= 12; return [y ? y + ' ปี' : '', m ? m + ' เดือน' : ''].filter(Boolean).join(' ');
}
const OV_S = { none: ['ยังไม่ใส่ราคา', ''], part: ['ราคายังไม่ครบ', 'w'], ok: ['อยู่ในงบ', 'g'], over: ['เกินงบ', 'r'], nob: ['ไม่พบงบ', 'w'] };
const ovChip = s => `<span class="ov-s ${OV_S[s][1]}">${OV_S[s][0]}</span>`;

// แถวของตารางรายโครงการ: กรองสัญญา / สถานะ จากโครงการที่ตรงตัวกรองร่วม
function ovFilter(hit) {
  const en = $('ov-en').value, ss = $('ov-s').value, yr = !['off', 'na', ''].includes(en), hid = OV.hid = [];
  const rows = OV.rows = hit.filter(r => {
    const L = r.left;
    if (en === 'on' ? !(L > 0) : en === '1' ? !(L > 0 && L <= 366) : en === '3' ? !(L > 366 && L <= 1096) : en === '9' ? !(L > 1096) : en === 'off' ? !(L != null && L <= 0) : en === 'na' ? L != null : false) return false;
    if (yr && !ovIn(r)) return false;   // แสดงตามปีข้างหน้าที่เลือก
    if (ss && r.z.s !== ss) return false;
    if (!ovHas(r, yr)) { hid.push(r.c); return false; }
    return true;
  }).map(r => { const t = r.b ? bgCalc([r.b]) : null; return { ...r, tb: t && t.tb, tu: t && t.tu, tl: t && t.left }; });
  const [k, dir] = OV.sort, val = r => k === 'c' ? r.c : k === 'left' ? (r.left == null ? 1e9 : r.left) : k === 'tb' || k === 'tl' ? r[k] || 0 : k === 'q' ? r.z.cnt.QPM : k === 'a' ? r.z.cnt.AN : k === 'bq' ? r.z.bud.QPM || 0 : k === 'ba' ? r.z.bud.AN || 0 : k === 'cq' ? r.z.cost.QPM : k === 'ca' ? r.z.cost.AN : k === 'd' ? (r.z.diff == null ? 1e15 * dir : r.z.diff) : r.z.s;
  return rows.sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y, 'th') : x - y) * dir; });
}
function ovHtml(rows) {
  const d = BGT.d, all = BGT.fy === 'all', yn = all ? 'ทุกปีข้างหน้า' : 'ปี ' + BGT.fy, yr = !['off', 'na', ''].includes($('ov-en').value), [k, dir] = OV.sort;
  const sum = f => rows.reduce((s, r) => s + (f(r) || 0), 0), pr = rows.filter(r => r.z.diff != null), D = pr.reduce((s, r) => s + r.z.diff, 0), end = all ? rows.filter(r => r.left > 0 && r.left <= 366).length : rows.filter(r => r.en.slice(0, 4) === String(BGT.fy)).length;
  const th = (id, n, c = 'r') => `<th class="${c} bg-s" onclick="ovSort('${id}')">${n}${k === id ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  const td = (v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${v == null ? '<small>ไม่พบงบ</small>' : bgF(v)}</td>`, cost = (r, t) => r.z.priced[t] ? td(r.z.cost[t]) : '<td class="r"><small>ยังไม่ใส่</small></td>';
  const use = r => { if (r.tl == null) return td(null, 'gl'); const p = r.tb > 0.5 ? r.tu / r.tb * 100 : 0; return `<td class="r${r.tl < -0.5 ? ' neg' : ''}">${bgF(r.tl)}<span class="ov-bar${p > 100 ? ' x' : ''}" title="ใช้แล้ว ${bgF(r.tu)} จาก ${bgF(r.tb)}"><i style="width:${Math.min(100, Math.max(0, p)).toFixed(0)}%"></i></span><small>${r.tb > 0.5 ? 'ใช้แล้ว ' + p.toFixed(0) + '%' : ''}</small></td>`; };
  const acts = (r, t) => { const a = r.z.acts[t].filter(x => x.c).sort((x, y) => y.c - x.c); return a.length ? a.map(x => `<span class="ov-a">${esc(x.n)} <b>${x.c}</b></span>`).join('') : `<small>${r.x ? 'ไม่พบใน Project list' : 'ไม่มีแผน'}</small>`; };
  return `<div class="table-card"><div class="table-header"><h3>Project Budget</h3><span class="hint"><b>${rows.length}</b> โครงการ • ${all ? 'หมดสัญญาใน 1 ปี' : 'หมดสัญญาในปี ' + BGT.fy} <b>${end}</b> • คลิกแถวเพื่อดูรายปี${bgAdmin() ? 'และใส่ราคา ผรม.' : ''}</span></div><div class="table-wrap tbl-scroll"><table class="bg-t bg-p ov-t"><thead>
    <tr class="ov-g"><th></th><th></th><th colspan="2" class="gl">QPM + AN ตลอดสัญญา</th><th colspan="2" class="gl">จำนวนครั้ง ${yn}</th><th colspan="5" class="gl">เทียบงบกับ ผรม. ${yn}</th><th></th></tr>
    <tr>${th('c', 'Project / Owner', '')}${th('left', 'สัญญาเหลือ', '')}${th('tb', 'งบ', 'r gl')}${th('tl', 'ยังใช้ได้')}${th('q', 'QPM', 'gl')}${th('a', 'AN', '')}${th('bq', 'งบ QPM', 'r gl')}${th('cq', 'ผรม. QPM')}${th('ba', 'งบ AN')}${th('ca', 'ผรม. AN')}${th('d', 'งบ − ผรม.')}${th('s', 'สถานะ', '')}</tr></thead><tbody>
    ${rows.map((r, i) => `<tr class="row-click" onclick="ovOpen(${i})"><td title="${esc(r.n)}"><b>${esc(r.c)}</b><br><small>${esc(r.o)}</small></td><td class="nw${r.left <= 0 && r.left != null ? ' neg' : r.left <= 366 && r.left != null ? ' ov-soon' : ''}">${ovLeftTx(r)}<br><small>${r.en ? 'ถึง ' + esc(r.en) : ''}</small></td>${td(r.tb, 'gl')}${use(r)}<td class="gl">${acts(r, 'QPM')}</td><td class="ov-an">${acts(r, 'AN')}</td>${td(r.z.bud.QPM, 'gl')}${cost(r, 'QPM')}${td(r.z.bud.AN)}${cost(r, 'AN')}${r.z.diff == null ? '<td class="r">–</td>' : td(r.z.diff, 'b')}<td>${ovChip(r.z.s)}</td></tr>`).join('') || '<tr><td colspan="12" class="bg-empty">ไม่พบโครงการตามตัวกรอง</td></tr>'}
    </tbody><tfoot><tr class="t"><td>รวม ${rows.length} โครงการ</td><td></td>${td(sum(r => r.tb), 'gl')}${td(sum(r => r.tl))}<td class="gl"></td><td></td>${td(sum(r => r.z.bud.QPM), 'gl')}${td(sum(r => r.z.cost.QPM))}${td(sum(r => r.z.bud.AN))}${td(sum(r => r.z.cost.AN))}${pr.length ? td(D) : '<td class="r">–</td>'}<td></td></tr></tfoot></table></div>
    <p class="bg-n">การ์ดด้านบนรวมทุกสัญญาที่ตรงกับคำค้นและ Owner • แถวรวมในตารางนับเฉพาะโครงการที่แสดง • งบปีข้างหน้า = งบที่ยังใช้ได้ เฉลี่ยตามวันที่เหลือในสัญญา • งบ − ผรม. เทียบเฉพาะปีและกลุ่มงาน (QPM / AN) ที่ใส่ราคาแล้ว</p>${OV.hid.length ? `<p class="bg-n">ไม่แสดง ${OV.hid.length} โครงการที่มีใน Project list OM แต่ไม่มีทั้งงบและแผน${yr ? yn : ''}: ${esc(OV.hid.join(', '))}</p>` : ''}</div>`;
}
function ovSort(k) { OV.sort = [k, OV.sort[0] === k ? -OV.sort[1] : 1]; renderBudget(); }

// ── รายละเอียดโครงการ + ราคา ผรม. ──
function ovOpen(i) {
  const r = OV.cur = OV.rows[i]; if (!r) return; const px = ovPx(r), ed = bgAdmin(), dis = ed ? '' : ' disabled', ny = BGT.d.ny, ey = r.en ? +r.en.slice(0, 4) : ny;
  const ys = OV.ys = [...new Set([...Object.values(r.a), ...Object.values(px.p || {}).map(x => x.y || {})].flatMap(y => Object.keys(y).map(Number)).concat(bgFYears(BGT.d).filter(y => y <= ey)))].filter(y => y >= ny).sort((a, b) => a - b);
  const f = v => v ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '';
  const line = k => { const n = ovAct(k), e = esc(k); return `<tr class="sub" data-k="${e}"><td>${esc(n)}</td><td><input type="text" class="ov-con" list="ov-cons" maxlength="120" value="${esc(((px.p || {})[k] || {}).con || '')}" placeholder="ชื่อ ผรม." aria-label="ผรม. ${esc(n)}"${dis}></td>
    ${ys.map(y => { const c = (r.a[k] || {})[y]; return `<td class="r"><input type="text" inputmode="decimal" class="ov-in" data-y="${y}" value="${f(ovPrice(px, k, y))}" placeholder="–" aria-label="ราคา ${esc(n)} ปี ${y}" oninput="ovCompare()"${dis}><small>${c ? c + ' ครั้ง' : 'ไม่มีแผน'}</small></td>`; }).join('')}
    ${ed ? `<td><button type="button" class="btn-mini" title="ใช้ราคาปีแรกที่ใส่ไว้ เติมในปีถัดไปที่ยังว่าง" onclick="ovFill(this)">เติมปีที่ว่าง</button></td>` : ''}</tr>`; };
  let m = $('ov-modal'); if (!m) { m = document.createElement('div'); m.id = 'ov-modal'; m.className = 'modal-overlay'; document.body.appendChild(m); }
  const diffEn = r.b && r.b.en && r.en && r.b.en !== r.en, cons = uniq(Object.values(BGT.d.px || {}).flatMap(x => Object.values(x.p || {}).map(v => v.con))).sort((a, b) => a.localeCompare(b, 'th'));
  m.innerHTML = `<div class="modal modal-wide ov-m" role="dialog" aria-label="รายละเอียดโครงการ"><h2>📈 ${esc(r.c)} <small>${esc(r.n)}</small></h2><div class="modal-body">
    <div class="ov-i"><div><small>สัญญา</small><b>${esc(r.st) || '-'} ถึง ${esc(r.en) || '-'}</b></div><div><small>เหลือ</small><b>${ovLeftTx(r)}</b></div><div><small>Owner</small><b>${esc(r.o) || '-'}</b></div><div><small>งบ QPM + AN ที่ยังใช้ได้</small><b>${r.b ? bgF(BG_PA.reduce((s, c) => { const v = r.b.b[c] || [0, 0, 0]; return s + v[0] - v[1] - v[2]; }, 0)) : 'ไม่พบงบ'}</b></div></div>
    ${diffEn ? `<p class="op-warn">⚠️ วันจบสัญญาในไฟล์งบคือ ${esc(r.b.en)} ไม่ตรงกับ Project list OM งบรายปีคิดจากวันในไฟล์งบ</p>` : ''}
    <h3>ราคา ผรม. รายปี <span class="hint">(฿ ต่อปี รวมทุกครั้งในปีนั้น)</span></h3>
    ${ys.length ? `<div class="table-wrap"><table class="bg-t ov-pt"><thead><tr><th>งาน</th><th>ผรม.</th>${ys.map(y => `<th class="r">${y}</th>`).join('')}${ed ? '<th></th>' : ''}</tr></thead><tbody>${ovT.map(t => `<tr class="h"><td>${t}</td><td colspan="${ys.length + (ed ? 2 : 1)}"></td></tr>${ovKeys(r, px, t).map(line).join('')}`).join('')}</tbody></table></div>` : `<p class="bg-n">สัญญาหมดก่อนปี ${ny} จึงไม่มีปีข้างหน้าให้ใส่ราคา</p>`}
    <datalist id="ov-cons">${cons.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="ov-f"><label>หมายเหตุ<input type="text" id="ov-note" maxlength="300" value="${esc(px.note || '')}" placeholder="เช่น เลขที่ใบเสนอราคา"${dis}></label></div>
    <h3>เทียบงบปีต่อปี</h3><div id="ov-cmp"></div>${px.at ? `<p class="bg-n">แก้ราคาล่าสุด ${esc(thaiDate(px.at))}${px.by ? ' โดย ' + esc(px.by) : ''}</p>` : ''}</div>
    <div class="modal-footer modal-footer-sticky">${ed ? '' : '<small>เฉพาะผู้ดูแลระบบแก้ราคาได้</small>'}${r.b ? `<button type="button" class="btn-secondary" onclick="ovToCost()">💰 ดูงบตาม Cost Code</button>` : ''}<button type="button" class="btn-cancel" onclick="ovClose()">ปิด</button>${ed && ys.length ? '<button type="button" id="ov-save" class="btn-primary" onclick="ovSave()">💾 บันทึกราคา</button>' : ''}</div></div>`;
  OV.was = JSON.stringify(ovRead()); m.classList.add('open'); ovCompare();
}
function ovFill(b) {
  const a = [...b.closest('tr').querySelectorAll('.ov-in')], s = a.findIndex(i => ovN(i.value)); if (s < 0) { toast('ใส่ราคาปีแรกก่อน'); return; }
  const has = OV.cur.a[b.closest('tr').dataset.k] || {}, any = Object.keys(has).length; a.slice(s + 1).forEach(i => { if (!i.value.trim() && (has[i.dataset.y] || !any)) i.value = a[s].value; }); ovCompare();
}
function ovRead() {
  const p = {}; document.querySelectorAll('#ov-modal tr[data-k]').forEach(tr => { const y = {}, con = tr.querySelector('.ov-con').value.trim(); tr.querySelectorAll('.ov-in').forEach(i => { const v = ovN(i.value); if (v) y[i.dataset.y] = v; }); if (con || Object.keys(y).length) p[tr.dataset.k] = { con, y }; });
  return { note: $('ov-note').value.trim(), p };
}
function ovCompare() {
  const r = OV.cur, px = ovRead(), fs = new Set(bgFYears(BGT.d)), ys = OV.ys.filter(y => fs.has(y));
  document.querySelectorAll('#ov-modal .ov-in').forEach(i => i.classList.toggle('bad', !!i.value.trim() && !/^(\d[\d,]*\.?\d*|\.\d+)$/.test(i.value.trim())));
  if (!r.b || !ys.length) { $('ov-cmp').innerHTML = `<p class="bg-n">${!r.b ? 'ไม่พบงบของโครงการนี้ในไฟล์ Dashboard' : 'สัญญาไม่มีปีข้างหน้าให้เทียบ'}</p>`; return; }
  const C = [...ys.map(y => ovCalc(r, [y], px)), ovCalc(r, ys, px)], all = C[C.length - 1], td = v => `<td class="r${v < -0.5 ? ' neg' : ''}">${v == null ? '<small>ยังไม่ใส่ราคา</small>' : bgF(v)}</td>`, row = (n, f, c = '') => `<tr class="${c}"><td>${n}</td>${C.map(z => td(f(z))).join('')}</tr>`;
  $('ov-cmp').innerHTML = `<div class="table-wrap"><table class="bg-t"><thead><tr><th>รายการ</th>${ys.map(y => `<th class="r">${y}</th>`).join('')}<th class="r">รวม</th></tr></thead><tbody>
    ${ovT.map(t => row('งบ ' + t, z => z.bud[t]) + row('ผรม. ' + t, z => z.priced[t] ? z.cost[t] : null) + row('ต่าง ' + t, z => z.dt[t], 'h')).join('')}${row('งบ − ผรม.', z => z.diff, 't')}</tbody></table></div>
    ${all.any ? `<p class="bg-n">ช่องรวมของ "ต่าง" และ "งบ − ผรม." นับเฉพาะปีที่ใส่ราคาแล้ว</p>` : ''}${all.miss.length && all.any ? `<p class="bg-n bg-w">⚠️ ยังไม่ใส่ราคา: ${esc(all.miss.join(' • '))}</p>` : ''}`;
}
function ovClose(force) { if (!force && bgAdmin() && OV.was !== JSON.stringify(ovRead()) && !confirm('ยังไม่ได้บันทึกราคา ต้องการปิดหรือไม่?')) return; $('ov-modal').classList.remove('open'); OV.cur = null; }
async function ovSave() {
  if (!bgAdmin() || !OV.cur) return; if (document.querySelector('#ov-modal .ov-in.bad')) { alert('ราคาต้องเป็นตัวเลขเท่านั้น'); return; }
  const key = OV.cur.key, v = ovRead(), empty = !v.note && !Object.keys(v.p).length, b = $('ov-save'); b.disabled = true;
  v.at = new Date().toISOString(); if (bgCloud()) v.by = CLOUD.name || CLOUD.user.email;
  const put = d => { const px = { ...(d.px || {}) }; if (empty) delete px[key]; else px[key] = v; return { ...d, px }; };
  try {
    if (bgCloud()) for (let n = 0; ; n++) {                       // แก้เฉพาะโครงการนี้บนข้อมูลล่าสุด — คนอื่นแก้โครงการอื่นพร้อมกันได้
      const c = await CLOUD.sb.from('app_data').select('value,version').eq('key', 'budget').maybeSingle(); if (c.error) throw c.error; if (!c.data) throw new Error('ไม่พบข้อมูลงบประมาณ');
      const d = put(c.data.value), r = await CLOUD.sb.from('app_data').update({ value: d, version: c.data.version + 1, updated_by: CLOUD.user.email, updated_at: v.at }).eq('key', 'budget').eq('version', c.data.version).select('version');
      if (r.error) throw r.error; if (r.data && r.data.length) { BGT.d = d; BGT.ver = r.data[0].version; break; } if (n > 2) throw new Error('มีคนบันทึกพร้อมกัน — ลองใหม่อีกครั้ง');
    } else BGT.d = put(BGT.d);
    ovClose(true); renderBudget(); toast('บันทึกราคา ผรม. แล้ว');
  } catch (e) { b.disabled = false; alert('บันทึกไม่สำเร็จ: ' + (e.message || e)); }
}

// ── Export Excel (ตามตัวกรอง): ภาพรวม + งานและราคารายปี ──
// เปิดงบตาม Cost Code ของโครงการที่กำลังดู
function ovToCost() { const i = BGT.d.sites.indexOf(OV.cur.b); ovClose(); if (!OV.cur) bgPick(i); }
function overviewSheets(wb) {
  const fl = BGT.fy === 'all' ? 'ทุกปีข้างหน้า' : 'ปี ' + BGT.fy, R = OV.rows, fs = bgFYears(BGT.d).slice(0, 6), z0 = v => v == null ? 'ไม่พบงบ' : v;
  const sheet = (name, C, rows) => { const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] }); ws.columns = C.map(c => ({ width: c[1] })); ws.addRow(C.map(c => c[0])); rows.forEach(r => ws.addRow(C.map(c => c[2](r))));
    ws.eachRow((r, i) => r.eachCell({ includeEmpty: true }, (c, j) => { c.font = { name: 'Tahoma', size: 10, bold: i === 1, color: { argb: i === 1 ? 'FFFFFFFF' : 'FF2C2C2C' } }; if (typeof c.value === 'number') c.numFmt = C[j - 1][3] || '#,##0;[Red]-#,##0'; if (i === 1) { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2A5444' } }; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; } }));
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: C.length } }; };
  const list = (r, t) => r.z.acts[t].filter(a => a.c).map(a => `${a.n} ${a.c}`).join(', ');
  bvSheet(sheet, bgHit());
  sheet('Project Budget', [['Project', 24, r => r.c], ['ชื่อโครงการ', 42, r => r.n], ['Owner', 16, r => r.o], ['เริ่มสัญญา', 12, r => r.st], ['จบสัญญา', 12, r => r.en], ['กำลังการผลิต (MW)', 13, r => r.cap || '', '0.0000'], ['สัญญาเหลือ', 14, ovLeftTx],  ['งบ QPM + AN ตลอดสัญญา', 16, r => z0(r.tb)], ['QPM + AN ที่ยังใช้ได้', 16, r => z0(r.tl)], [`QPM (ครั้ง) ${fl}`, 28, r => list(r, 'QPM')], [`AN (ครั้ง) ${fl}`, 44, r => list(r, 'AN')],
    [`งบ QPM ${fl}`, 14, r => z0(r.z.bud.QPM)], ['ผรม. QPM', 14, r => r.z.priced.QPM ? r.z.cost.QPM : ''], [`งบ AN ${fl}`, 14, r => z0(r.z.bud.AN)], ['ผรม. AN', 14, r => r.z.priced.AN ? r.z.cost.AN : ''], ['งบ − ผรม.', 14, r => r.z.diff == null ? '' : r.z.diff], ['สถานะ', 16, r => OV_S[r.z.s][0]], ['ผรม.', 30, r => ovCons(r).join(', ')], ['หมายเหตุ', 30, r => ovPx(r).note || '']], R);
  const L = R.flatMap(r => { const px = ovPx(r); return ovT.flatMap(t => ovKeys(r, px, t).map(k => ({ r, t, n: ovAct(k), con: ((px.p || {})[k] || {}).con || '', c: r.a[k] || {}, p: y => ovPrice(px, k, y) }))); });
  sheet('ราคา ผรม. รายปี', [['Project', 24, x => x.r.c], ['Owner', 16, x => x.r.o], ['QPM/AN', 9, x => x.t], ['งาน', 32, x => x.n], ['ผรม.', 26, x => x.con], ...fs.flatMap(y => [[`ครั้ง ${y}`, 9, x => x.c[y] || ''], [`ราคา ${y}`, 13, x => x.p(y) || '']])], L);
}
