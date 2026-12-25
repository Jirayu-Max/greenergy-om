// ═══ 📈 ภาพรวมโครงการ (v1.43) ═══════════════════════════════════════════════
// รวม 3 แหล่ง: Project list OM (สัญญา) + Plan PM & AN (งานและจำนวนครั้ง/ปี) + Budget control (งบที่ใช้ได้แต่ละปี)
// ราคา ผรม. เก็บใน px ของแถว 'budget' บนคลาวด์ → สิทธิ์เดียวกับ Budget control (อ่าน: ผู้ได้รับสิทธิ์, แก้: ผู้ดูแล) และไม่เก็บลงเครื่อง
// px['p' + pid] = { note, p: { 'QPM|Inspection & Cleaning': { con: ชื่อ ผรม., y: { 2027: ราคาทั้งปี } } }, by, at } — แต่ละงานมี ผรม. 1 เจ้า ราคาต่างกันได้ทุกปี
const OV = { sort: ['left', 1], y: 0, rows: [], cur: null };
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
  const rows = list.map(p => {
    const i = got.get(p);
    const b = i == null ? null : S[i], end = /^\d{4}-\d\d-\d\d$/.test(p.stopOM || '') ? p.stopOM : '';
    return { key: 'p' + p.pid, c: p.codeOm && !/ยังไม่/.test(p.codeOm) ? p.codeOm : p.refErp || pjShort(p.name) || p.name, n: p.name, o: p.owner || (b ? b.o : ''), st: p.startOM || '', en: end || (b ? b.en : ''), b, a: plan.get(p.name) || {} };
  });
  S.forEach((s, i) => { if (!used.has(i) && s.en >= today()) rows.push({ key: 's' + ovNz(s.c), c: s.c, n: s.n, o: s.o, st: '', en: s.en, b: s, a: {}, x: true }); });
  return rows;
}
const ovPx = r => ((BGT.d && BGT.d.px) || {})[r.key] || {};
const ovCons = r => uniq(Object.values(ovPx(r).p || {}).map(x => x.con));
const ovYears = () => (OV.y === 'all' ? bgFYears(BGT.d) : [OV.y]);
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
    o.bud[t] = r.b ? bgFut([r.b], BG_G[t], ys) : null; o.priced[t] = py.length > 0;
    o.cost[t] = ks.reduce((s, k) => s + ys.reduce((a, y) => a + ovPrice(px, k, y), 0), 0);
    o.dt[t] = py.length && r.b ? bgFut([r.b], BG_G[t], py) - o.cost[t] : null;
    ks.forEach(k => { const m = ys.filter(y => (r.a[k] || {})[y] && !ovPrice(px, k, y)); if (m.length) o.miss.push(`${ovAct(k)} (${m.join(', ')})`); });
  });
  o.any = o.priced.QPM || o.priced.AN; o.tb = ovT.reduce((s, t) => s + (o.bud[t] || 0), 0); o.tc = o.cost.QPM + o.cost.AN;
  o.diff = o.any && r.b ? (o.dt.QPM || 0) + (o.dt.AN || 0) : null;
  o.s = !o.any ? 'none' : !r.b ? 'nob' : o.diff < -0.5 ? 'over' : o.miss.length ? 'part' : 'ok';
  return o;
}
// สัญญามีผลในปีที่เลือก (หรือมีงบให้ใช้ในปีนั้น) • ทุกปีข้างหน้า = สัญญาใช้ต่อถึงปีแรกข้างหน้า
const ovIn = r => r.z.tb > 0.5 || (OV.y === 'all' ? r.en >= BGT.d.ny + '-01-01' : r.en >= OV.y + '-01-01' && (!r.st || r.st <= OV.y + '-12-31'));
// แสดงเฉพาะโครงการที่มีในไฟล์งบ (Budget control) หรือมีแผน (Plan PM & AN) หรือเคยใส่ราคา ผรม. ไว้ • byYear = นับแผนเฉพาะปีที่เลือก
const ovHas = (r, byYear) => !!r.b || (byYear ? r.z.cnt.QPM + r.z.cnt.AN > 0 : Object.keys(r.a).length > 0) || Object.keys(ovPx(r).p || {}).length > 0;
const ovLeft = r => r.en ? (Date.parse(r.en) - Date.parse(today())) / 864e5 + 1 : null;
function ovLeftTx(r) {
  const n = ovLeft(r); if (n == null) return '-'; if (n <= 0) return 'หมดแล้ว';
  let m = Math.round(n / 30.4375); if (m < 1) return Math.ceil(n) + ' วัน'; const y = Math.floor(m / 12); m %= 12; return [y ? y + ' ปี' : '', m ? m + ' เดือน' : ''].filter(Boolean).join(' ');
}
const OV_S = { none: ['ยังไม่ใส่ราคา', ''], part: ['ราคายังไม่ครบ', 'w'], ok: ['อยู่ในงบ', 'g'], over: ['เกินงบ', 'r'], nob: ['ไม่พบงบ', 'w'] };
const ovChip = s => `<span class="ov-s ${OV_S[s][1]}">${OV_S[s][0]}</span>`;

function overviewTab() { switchTab('overview'); if (bgCloud() && bgCan() && !BGT.busy) budgetLoad(); }
function renderOverview() {
  const box = $('ov-body'); if (!box) return; const d = BGT.d, ok = !!d && bgCan();
  $('ov-tools').style.display = ok ? '' : 'none'; $('ov-exp').style.display = ok ? '' : 'none';
  if (!ok) {
    if (bgCan() && bgCloud() && BGT.ver === null && !BGT.err) { if (!BGT.busy) budgetLoad(); box.innerHTML = '<div class="bg-empty">กำลังโหลด…</div>'; return; }
    box.innerHTML = `<div class="bg-empty">${!bgCan() ? '🔒 คุณไม่มีสิทธิ์ดูหน้านี้ — กรุณาแจ้งผู้ดูแลระบบ' : BGT.err ? '⚠️ ' + esc(BGT.err) : 'ยังไม่มีข้อมูลงบประมาณ — ผู้ดูแลระบบอัปโหลดได้ที่แท็บ 💰 Budget control'}</div>`; return;
  }
  const fs = bgFYears(d); if (OV.y !== 'all' && !fs.includes(OV.y)) OV.y = fs.includes(d.ny) ? d.ny : fs[0] || d.ny;
  $('ov-y').innerHTML = '<option value="all">เทียบงบ: ทุกปีข้างหน้า</option>' + fs.map(y => `<option value="${y}">เทียบงบ: ปี ${y}</option>`).join(''); $('ov-y').value = OV.y;
  const all = ovBuild(), cur = $('ov-owner').value, ys = ovYears(), fl = OV.y === 'all' ? 'ทุกปีข้างหน้า' : 'ปี ' + OV.y;
  $('ov-owner').innerHTML = '<option value="">ทุก Owner</option>' + uniq(all.map(r => r.o)).sort((a, b) => a.localeCompare(b, 'th')).map(o => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('');
  const q = $('ov-q').value.trim().toLowerCase(), en = $('ov-en').value, ss = $('ov-s').value;
  const ovYr = !['off', 'na', ''].includes(en), hid = [];
  const rows = OV.rows = all.map(r => ({ ...r, left: ovLeft(r), z: ovCalc(r, ys) })).filter(r => {
    const L = r.left; if (cur && r.o !== cur || q && !(r.c + ' ' + r.n + ' ' + r.o + ' ' + ovCons(r).join(' ')).toLowerCase().includes(q)) return false;
    if (en === 'on' ? !(L > 0) : en === '1' ? !(L > 0 && L <= 366) : en === '3' ? !(L > 366 && L <= 1096) : en === '9' ? !(L > 1096) : en === 'off' ? !(L != null && L <= 0) : en === 'na' ? L != null : false) return false;
    if (ovYr && !ovIn(r)) return false;   // แสดงตามปีที่เทียบงบ
    if (ss && r.z.s !== ss) return false;
    if (!ovHas(r, ovYr)) { hid.push(r.c); return false; }
    return true;
  });
  const [k, dir] = OV.sort, val = r => k === 'c' ? r.c : k === 'o' ? r.o : k === 'left' ? (r.left == null ? 1e9 : r.left) : k === 'q' ? r.z.cnt.QPM : k === 'a' ? r.z.cnt.AN : k === 'bq' ? r.z.bud.QPM || 0 : k === 'ba' ? r.z.bud.AN || 0 : k === 'cq' ? r.z.cost.QPM : k === 'ca' ? r.z.cost.AN : k === 'd' ? (r.z.diff == null ? 1e15 * dir : r.z.diff) : r.z.s;
  rows.sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y, 'th') : x - y) * dir; });
  $('ov-count').textContent = rows.length + ' โครงการ';
  const sum = f => rows.reduce((s, r) => s + (f(r) || 0), 0), priced = rows.filter(r => r.z.diff != null), D = priced.reduce((s, r) => s + r.z.diff, 0);
  const th = (id, n, c = 'r') => `<th class="${c} bg-s" onclick="ovSort('${id}')">${n}${k === id ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  const td = (v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${v == null ? '<small>ไม่พบงบ</small>' : bgF(v)}</td>`, cost = (r, t) => r.z.priced[t] ? td(r.z.cost[t]) : '<td class="r"><small>ยังไม่ใส่</small></td>';
  const acts = (r, t) => { const a = r.z.acts[t].filter(x => x.c).sort((x, y) => y.c - x.c); return a.length ? a.map(x => `<span class="ov-a">${esc(x.n)} <b>${x.c}</b></span>`).join('') : `<small>${r.x ? 'ไม่พบใน Project list' : 'ไม่มีแผน'}</small>`; };
  const card = (l, v, s, c = '') => `<div class="kpi-card ${c}"><div class="kpi-label">${l}</div><div class="kpi-value bg-v">${v}</div><div class="kpi-sub">${s}</div></div>`;
  box.innerHTML = `<div class="kpi-grid ov-k">
    ${card(ovYr ? '📑 โครงการ' + (OV.y === 'all' ? 'ปีข้างหน้า' : 'ในปี ' + OV.y) : '📑 โครงการที่แสดง', rows.length, ovYr ? (OV.y === 'all' ? `สัญญาใช้ต่อถึงปี ${d.ny}` : 'สัญญายังมีผลในปีนี้').replace('ปีนี้', 'ปี ' + OV.y) : 'ตามตัวกรองสัญญา')}
    ${OV.y === 'all' ? card('⏳ หมดสัญญาใน 1 ปี', rows.filter(r => r.left > 0 && r.left <= 366).length, 'โครงการ', 'amber') : card('⏳ หมดสัญญาในปี ' + OV.y, rows.filter(r => r.en.slice(0, 4) === String(OV.y)).length, 'โครงการ', 'amber')}
    ${card('💼 งบที่ใช้ได้' + fl, bgF(sum(r => r.z.tb)), 'QPM + AN', 'moss')}
    ${card('👷 ราคา ผรม. ' + fl, bgF(sum(r => r.z.tc)), `ใส่ราคาแล้ว ${rows.filter(r => r.z.any).length} จาก ${rows.length} โครงการ`, 'blue')}
    ${card('⚖️ งบ − ผรม.', priced.length ? bgF(D) : '–', priced.length ? `เฉพาะที่ใส่ราคาแล้ว • เกินงบ ${rows.filter(r => r.z.s === 'over').length} โครงการ` : 'ยังไม่มีราคาให้เทียบ', D < -0.5 ? 'danger' : 'moss')}
  </div>
  <div class="table-card"><div class="table-header"><h3>ภาพรวมโครงการ</h3><span class="hint">คลิกแถวเพื่อดูรายปี${bgAdmin() ? 'และใส่ราคา ผรม.' : ''} • ตัวเลขหลังชื่องาน = จำนวนครั้ง${OV.y === 'all' ? 'รวมทุกปีข้างหน้า' : 'ในปี ' + OV.y}</span></div><div class="table-wrap tbl-scroll"><table class="bg-t bg-p ov-t"><thead><tr>
    ${th('c', 'Project', '')}${th('o', 'Owner', '')}${th('left', 'สัญญาเหลือ', '')}${th('q', 'QPM (ครั้ง)', '')}${th('a', 'AN (ครั้ง)', '')}${th('bq', 'งบ QPM')}${th('cq', 'ผรม. QPM')}${th('ba', 'งบ AN')}${th('ca', 'ผรม. AN')}${th('d', 'งบ − ผรม.')}${th('s', 'สถานะ', '')}</tr></thead><tbody>
    ${rows.map((r, i) => `<tr class="row-click" onclick="ovOpen(${i})"><td title="${esc(r.n)}"><b>${esc(r.c)}</b></td><td>${esc(r.o)}</td><td class="nw${r.left <= 0 && r.left != null ? ' neg' : r.left <= 366 && r.left != null ? ' ov-soon' : ''}">${ovLeftTx(r)}<br><small>${r.en ? 'ถึง ' + esc(r.en) : ''}</small></td><td>${acts(r, 'QPM')}</td><td class="ov-an">${acts(r, 'AN')}</td>${td(r.z.bud.QPM)}${cost(r, 'QPM')}${td(r.z.bud.AN)}${cost(r, 'AN')}${r.z.diff == null ? '<td class="r">–</td>' : td(r.z.diff, 'b')}<td>${ovChip(r.z.s)}</td></tr>`).join('') || '<tr><td colspan="11" class="bg-empty">ไม่พบโครงการตามตัวกรอง</td></tr>'}
    </tbody><tfoot><tr class="t"><td>รวม ${rows.length} โครงการ</td><td></td><td></td><td></td><td></td>${td(sum(r => r.z.bud.QPM))}${td(sum(r => r.z.cost.QPM))}${td(sum(r => r.z.bud.AN))}${td(sum(r => r.z.cost.AN))}${priced.length ? td(D) : '<td class="r">–</td>'}<td></td></tr></tfoot></table></div>
    <p class="bg-n">งบ = งบที่ใช้ได้ของปีนั้นจาก Budget control (เฉลี่ยตามวันที่เหลือในสัญญา) • ผรม. = ราคารายปีของทุกงานรวมกัน • งบ − ผรม. เทียบเฉพาะปีและกลุ่มงาน (QPM / AN) ที่ใส่ราคาแล้ว</p>${hid.length ? `<p class="bg-n">ไม่แสดง ${hid.length} โครงการที่มีใน Project list OM แต่ไม่มีทั้งงบและแผน${ovYr ? fl : ''}: ${esc(hid.join(', '))}</p>` : ''}</div>`;
}
function ovSort(k) { OV.sort = [k, OV.sort[0] === k ? -OV.sort[1] : 1]; renderOverview(); }
function ovY(v) { OV.y = v === 'all' ? v : +v; renderOverview(); }
function ovClear() { $('ov-q').value = ''; $('ov-owner').value = ''; $('ov-en').value = 'on'; $('ov-s').value = ''; OV.y = 0; renderOverview(); }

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
    <div class="modal-footer modal-footer-sticky">${ed ? '' : '<small>เฉพาะผู้ดูแลระบบแก้ราคาได้</small>'}<button type="button" class="btn-cancel" onclick="ovClose()">ปิด</button>${ed && ys.length ? '<button type="button" id="ov-save" class="btn-primary" onclick="ovSave()">💾 บันทึกราคา</button>' : ''}</div></div>`;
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
  if (!r.b || !ys.length) { $('ov-cmp').innerHTML = `<p class="bg-n">${!r.b ? 'ไม่พบงบของโครงการนี้ใน Budget control' : 'สัญญาไม่มีปีข้างหน้าให้เทียบ'}</p>`; return; }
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
    ovClose(true); renderOverview(); toast('บันทึกราคา ผรม. แล้ว');
  } catch (e) { b.disabled = false; alert('บันทึกไม่สำเร็จ: ' + (e.message || e)); }
}

// ── Export Excel (ตามตัวกรอง): ภาพรวม + งานและราคารายปี ──
async function overviewExport() {
  if (!BGT.d || !bgCan()) return; let X; try { X = await loadExcelJS(); } catch (e) { alert(e.message); return; }
  const wb = new X.Workbook(), fl = OV.y === 'all' ? 'ทุกปีข้างหน้า' : 'ปี ' + OV.y, R = OV.rows, fs = bgFYears(BGT.d).slice(0, 6), z0 = v => v == null ? 'ไม่พบงบ' : v;
  const sheet = (name, C, rows) => { const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] }); ws.columns = C.map(c => ({ width: c[1] })); ws.addRow(C.map(c => c[0])); rows.forEach(r => ws.addRow(C.map(c => c[2](r))));
    ws.eachRow((r, i) => r.eachCell({ includeEmpty: true }, c => { c.font = { name: 'Tahoma', size: 10, bold: i === 1, color: { argb: i === 1 ? 'FFFFFFFF' : 'FF2C2C2C' } }; if (typeof c.value === 'number') c.numFmt = '#,##0;[Red]-#,##0'; if (i === 1) { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2A5444' } }; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; } }));
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: C.length } }; };
  const list = (r, t) => r.z.acts[t].filter(a => a.c).map(a => `${a.n} ${a.c}`).join(', ');
  sheet('ภาพรวม', [['Project', 24, r => r.c], ['ชื่อโครงการ', 42, r => r.n], ['Owner', 16, r => r.o], ['เริ่มสัญญา', 12, r => r.st], ['จบสัญญา', 12, r => r.en], ['สัญญาเหลือ', 14, ovLeftTx], [`QPM (ครั้ง) ${fl}`, 28, r => list(r, 'QPM')], [`AN (ครั้ง) ${fl}`, 44, r => list(r, 'AN')],
    [`งบ QPM ${fl}`, 14, r => z0(r.z.bud.QPM)], ['ผรม. QPM', 14, r => r.z.priced.QPM ? r.z.cost.QPM : ''], [`งบ AN ${fl}`, 14, r => z0(r.z.bud.AN)], ['ผรม. AN', 14, r => r.z.priced.AN ? r.z.cost.AN : ''], ['งบ − ผรม.', 14, r => r.z.diff == null ? '' : r.z.diff], ['สถานะ', 16, r => OV_S[r.z.s][0]], ['ผรม.', 30, r => ovCons(r).join(', ')], ['หมายเหตุ', 30, r => ovPx(r).note || '']], R);
  const L = R.flatMap(r => { const px = ovPx(r); return ovT.flatMap(t => ovKeys(r, px, t).map(k => ({ r, t, n: ovAct(k), con: ((px.p || {})[k] || {}).con || '', c: r.a[k] || {}, p: y => ovPrice(px, k, y) }))); });
  sheet('ราคา ผรม. รายปี', [['Project', 24, x => x.r.c], ['Owner', 16, x => x.r.o], ['QPM/AN', 9, x => x.t], ['งาน', 32, x => x.n], ['ผรม.', 26, x => x.con], ...fs.flatMap(y => [[`ครั้ง ${y}`, 9, x => x.c[y] || ''], [`ราคา ${y}`, 13, x => x.p(y) || '']])], L);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = `ภาพรวมโครงการ_${today()}.xlsx`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  toast(`Export ภาพรวม ${R.length} โครงการแล้ว`);
}
