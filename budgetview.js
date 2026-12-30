// ═══ 📊 ภาพรวม (v1.48) — มุมมองแรกของ Budget control: กราฟงบรายปี เลือกช่วงปี และดูทีละโครงการได้ ═══
// ปีที่ผ่านมา: งบที่แบ่งตามรหัส + ต้นทุนตรงที่ใช้จริง (s.y) • ปีข้างหน้า: งบที่ยังใช้ได้เฉลี่ยตามวันที่เหลือ (s.f) + ราคา ผรม. ที่ใส่ไว้
const BV = { r: null, sort: ['ab', -1], rows: [], pk: '' };   // r = [ปีเริ่ม, ปีจบ], pk = โครงการที่ไม่มีงบในไฟล์ (ที่มีงบใช้ BGT.site)
const bvAll = d => [...new Set([...Object.keys(d.yrs).map(Number), ...bgFYears(d)])].sort((a, b) => a - b);
const bvK = v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; return s + (a >= 1e6 ? +(a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'K' : Math.round(a)); };
const bvD = x => /^\d{4}-\d\d-\d\d$/.test(x || '');
// อายุสัญญาเป็นปี (รวมวันแรกและวันสุดท้าย)
const bvLen = r => { if (!bvD(r.st) || !bvD(r.en) || r.en < r.st) return null; return ((Date.parse(r.en) - Date.parse(r.st)) / 864e5 + 1) / 365.25; };
function bvLenTx(n) { if (n == null) return '-'; let m = Math.round(n * 12); if (m < 1) return 'ไม่ถึง 1 เดือน'; const y = Math.floor(m / 12); m %= 12; return [y ? y + ' ปี' : '', m ? m + ' เดือน' : ''].filter(Boolean).join(' '); }
// งาน PM & AN ในสัญญา: นับเฉพาะปีที่อยู่ในช่วงสัญญา (ไม่ทราบวันสัญญา = นับทุกปีที่มีแผน)
function bvActs(r) {
  const a = bvD(r.st) ? +r.st.slice(0, 4) : 0, z = bvD(r.en) ? +r.en.slice(0, 4) : 9999;
  return Object.keys(r.a).map(k => { const y = {}; Object.keys(r.a[k]).forEach(x => { if (+x >= a && +x <= z) y[x] = r.a[k][x]; }); return { k, t: k.split('|')[0], n: ovAct(k), y, c: Object.values(y).reduce((s, v) => s + v, 0) }; }).filter(x => x.c).sort((p, q) => (p.t === q.t ? q.c - p.c || p.n.localeCompare(q.n) : p.t === 'QPM' ? -1 : 1));
}
// v1.56: วิธีแบ่งงบรายปี — BV.eq = หารเท่ากันทุกปี (งบตลอดสัญญา ÷ จำนวนปีของสัญญา) • ปกติ = ตามไฟล์ Dashboard
try { BV.eq = localStorage.getItem('om_bv_eq') === '1'; } catch (e) { }
function bvEq(on) { BV.eq = on; try { localStorage.setItem('om_bv_eq', on ? '1' : '0'); } catch (e) { } renderBudget(); }
function bvShare(r, y) {   // ปีเต็ม = 1 ส่วนเท่ากันทุกปี (ไม่ขึ้นกับปีอธิกสุรทิน) ปีไม่เต็มคิดตามวัน
  if (bvLen(r) == null) return 0; const s = Date.parse(r.st), e = Date.parse(r.en) + 864e5;
  const part = k => { const p = Date.parse(k + '-01-01'), q = Date.parse((k + 1) + '-01-01'); return Math.max(0, Math.min(e, q) - Math.max(s, p)) / (q - p); };
  let t = 0; for (let k = +r.st.slice(0, 4); k <= +r.en.slice(0, 4); k++) t += part(k); return part(y) / t;
}
// v1.60: ทุก Cost Code (รวม Monitor รปภ. งานเพิ่มเติม) เทียบกับตาราง "งบเท่ากันทุกปี" ในไฟล์ Dashboard ได้โดยตรง — ใช้เฉพาะมุมมองภาพรวม
try { BV.ac = localStorage.getItem('om_bv_ac') === '1'; } catch (e) { }
function bvAc(on) { BV.ac = on; try { localStorage.setItem('om_bv_ac', on ? '1' : '0'); } catch (e) { } renderBudget(); }
const bvCode = () => `<div class="bv-p" role="group" aria-label="Cost Code ที่นำมารวม">${[[false, 'QPM + AN'], [true, 'ทุก Cost Code']].map(([v, n]) => `<button type="button" class="${!!BV.ac === v ? 'on' : ''}" aria-pressed="${!!BV.ac === v}" onclick="bvAc(${v})">${n}</button>`).join('')}</div>`;
const bvNm = () => BV.ac ? 'งบทุก Cost Code' : 'งบ QPM + AN', bvAn = () => BV.ac ? 'ใช้จริงทุก Cost Code (รวมค่าแรง)' : 'ใช้จริง (ผรม. + Internal)';
function bvRem(s, y) {   // เหลือใช้ได้จริงของปีข้างหน้า = (งบ − ใช้แล้ว − PO ค้าง) เฉลี่ยตามวันที่เหลือในสัญญา
  const ny = BGT.d.ny, b = s.b.all; if (!b || !bvD(s.en) || s.en < ny + '-01-01' || y < ny || y > +s.en.slice(0, 4)) return 0;
  const day = x => Date.parse(x) / 864e5, a = day(ny + '-01-01'), n = Math.min(day(s.en), day(y + '-12-31')) - day(y + '-01-01') + 1; return Math.max(0, b[0] - b[1] - b[2]) * n / (day(s.en) - a + 1);
}
const bvBud = (r, y) => !r.b ? 0 : BGT.d.yrs[y] || BV.eq ? ((r.b.b.all || [])[0] || 0) * bvShare(r, y) : bvRem(r.b, y);
const bvDf = o => o.act == null ? null : o.bud - (o.lab || 0) - o.act;   // + เหลือ, − เกินงบ (หักค่าแรงแล้ว ถ้าปีนั้นมีข้อมูล)
// ยอดของปี y รวมทุกโครงการใน rows
function bvYear(rows, y) {
  const past = !!BGT.d.yrs[y], o = { y, past, QPM: 0, AN: 0, act: past ? 0 : null, lab: null, px: null, cQ: 0, cA: 0 };
  rows.forEach(r => {
    const s = bgS(r); if (s && BV.ac) {
      const h = past || BV.eq ? bvShare(r, y) : null; ovT.forEach(t => BG_G[t].forEach(c => { o[t] += h == null ? (r.b.f[y] || {})[c] || 0 : ((r.b.b[c] || [])[0] || 0) * h; }));
      o.all = (o.all || 0) + bvBud(r, y); if (past && o.act != null) o.act = r.b.a ? o.act + (r.b.a[y] || 0) : null;
    } else if (s) ovT.forEach(t => BG_G[t].forEach(c => { if (past) { const v = (s.y[y] || {})[c]; if (v) { o[t] += v[0]; o.act += v[1]; } } else o[t] += (s.f[y] || {})[c] || 0; }));
    const px = ovPx(r); Object.keys(px.p || {}).forEach(k => { const v = ovPrice(px, k, y); if (v) o.px = (o.px || 0) + v; });
    Object.keys(r.a).forEach(k => { const n = r.a[k][y] || 0; if (k.startsWith('QPM|')) o.cQ += n; else o.cA += n; });
  });
  if (BV.ac) { o.bud = o.all || 0; o.oth = o.bud - o.QPM - o.AN; return o; }   // ค่าแรงรวมอยู่ในใช้จริงแล้ว
  const b = rows.filter(r => r.b); o.lab = !past ? bgLabNext(b.map(bgSite), y).v : BGT.d.yrs[y].lab ? b.reduce((t, r) => t + BG_LB.reduce((a, c) => a + (((r.b.y[y] || {})[c] || [])[2] || 0), 0), 0) : null;   // ปีที่ผ่านมา = ค่าแรงจริง • ปีข้างหน้า = ค่าเดียวกับกล่อง ④
  o.bud = o.QPM + o.AN; return o;
}
// % ใช้จริงต่องบของปีนั้น (ไม่มีงบ = ไม่คำนวณ)
const bvPc = (a, b) => a == null || !(b > 0.5) ? null : a / b * 100, bvPt = p => p == null ? '–' : (p > 0 && p < 1 ? '<1' : Math.round(p)) + '%';
const bvPer = y => { const g = BGT.d.yrs[y]; return g && BV.ac && BGT.view === 'ov' ? (y === BGT.d.year ? 'ถึง ' + BGT.d.asof : 'ทั้งปี') : g ? (g.a === 0 && g.z === 11 ? 'ทั้งปี' : `${PPM_MN[g.a + 1]}–${PPM_MN[g.z + 1]}`) : 'Forecast'; };

function bvChart(Y) {
  const S = [['bud', bvNm(), 'b'], ['act', bvAn(), 'a'], ['px', 'ราคา ผรม. ที่ใส่ไว้', 'p']].filter(s => Y.some(o => o[s[0]] != null));
  const mx = Math.max(1, ...Y.flatMap(o => S.map(s => o[s[0]] || 0))), p = Math.pow(10, Math.floor(Math.log10(mx))), step = [0.25, 0.5, 1, 2, 2.5].map(k => k * p).find(k => mx / k <= 5) || p * 5, top = Math.ceil(mx / step) * step;
  const ticks = []; for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  const col = (o, i) => { const tip = [`<b>ปี ${o.y}</b> <small>${bvPer(o.y)}</small>`, `งบ QPM <b>${bgF(o.QPM)}</b>`, `งบ AN <b>${bgF(o.AN)}</b>`, o.oth != null ? `งบรหัสอื่น <b>${bgF(o.oth)}</b>` : '', o.act != null ? `ใช้จริง <b>${bgF(o.act)}</b> (${bvPt(bvPc(o.act, o.bud))} ของงบ)` : '', o.px != null ? `ราคา ผรม. <b>${bgF(o.px)}</b>` : ''].filter(Boolean).join('<br>');
    return `<div class="bv-c${o.past ? ' pa' : ' fu'}${i && Y[i - 1].past && !o.past ? ' cut' : ''}" tabindex="0" aria-label="ปี ${o.y} งบ ${bgF(o.bud)}${o.act != null ? ' ใช้จริง ' + bgF(o.act) + ' คิดเป็น ' + bvPt(bvPc(o.act, o.bud)) : ''}${o.px != null ? ' ราคา ผรม. ' + bgF(o.px) : ''}"><div class="bv-bs">${S.filter(s => o[s[0]] != null).map(s => `<i class="${s[2]}" style="height:${(Math.max(0, o[s[0]]) / top * 100).toFixed(2)}%">${s[0] === 'bud' ? `<em>${Math.abs(o.bud) < 0.5 ? '–' : bvK(o.bud)}</em>` : s[0] === 'act' ? `<em>${Math.abs(o.act) < 0.5 ? '–' : bvK(o.act)}<b class="${bvPc(o.act, o.bud) > 100 ? 'x' : ''}">${bvPt(bvPc(o.act, o.bud))}</b></em>` : ''}</i>`).join('')}</div><span>${o.y}</span><div class="bv-tip${i > Y.length / 2 ? ' l' : ''}">${tip}</div></div>`; };
  return `<div class="bv-lg">${S.map(s => `<span><i class="${s[2]}"></i>${s[1]}</span>`).join('')}${Y.some(o => !o.past) ? '<span><i class="z"></i>ปีข้างหน้า (Forecast)</span>' : ''}</div>
  <div class="bv-sc"><div class="bv-ch" style="min-width:${Y.reduce((s, o) => s + (o.past ? 88 : 44), 60)}px"><div class="bv-gr">${ticks.map(v => `<div style="bottom:${(v / top * 100).toFixed(2)}%"><small>${v ? bvK(v) : 0}</small></div>`).join('')}</div><div class="bv-cs">${Y.map(col).join('')}</div></div></div>`;
}

const bvMw = v => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: v < 1 ? 4 : 2 });
// สัญญามีผลอย่างน้อยบางส่วนของช่วงปี a–z (ไม่มีวันจบ = ไม่นับ, ไม่มีวันเริ่ม = ถือว่าเริ่มแล้ว)
const bvIn = (r, a, z) => bvD(r.en) && r.en >= a + '-01-01' && (!bvD(r.st) || r.st <= z + '-12-31');
// v1.54: ตารางรายโครงการแสดงเฉพาะสัญญาที่ยังไม่หมดและมีผลในช่วงปีที่เลือก (BV.end = แสดงที่หมดแล้วด้วย)
const bvLive = (r, a, z) => ovLeft(r) > 0 && bvIn(r, a, z);
function bvEnd() { BV.end = !BV.end; renderBudget(); }
function bvHtml(hit) {
  const d = BGT.d, ay = bvAll(d), lo = ay[0], hi = ay[ay.length - 1];
  if (!BV.r) BV.r = [lo, Math.min(hi, d.ny + 4)]; BV.r = [Math.max(lo, Math.min(BV.r[0], hi)), Math.min(hi, Math.max(BV.r[1], lo))]; if (BV.r[0] > BV.r[1]) BV.r.reverse();
  const [a, z] = BV.r, ys = ay.filter(y => y >= a && y <= z), rows = hit.filter(r => ovHas(r, false)), one = bvOne() ? rows[0] : null;
  const py = ys.filter(y => d.yrs[y]);
  const L = BV.rows = rows.map(r => { const t = r.b ? bgCalc([r.b]) : null, n = bvLen(r), act = bvActs(r), yy = Object.fromEntries(ys.map(y => [y, bvYear([r], y)])); return { ...r, nm: r.n, t, n, act, yy, ab: t ? t.ab : 0, tb: t ? t.tb : 0, tl: t ? t.left : 0, avg: t && n ? (BV.ac ? t.ab : t.tb) / Math.max(n, 1) : null, rg: ys.reduce((s, y) => s + yy[y].bud, 0), ...Object.fromEntries(py.map(y => ['d' + y, r.b ? bvDf(yy[y]) : 0])) }; });
  const Y = ys.map(y => bvYear(rows, y)), sum = f => Y.reduce((s, o) => s + (f(o) || 0), 0), T = bgCalc(rows.filter(r => r.b).map(r => r.b));
  const card = (l, v, s, c = '') => `<div class="kpi-card ${c}"><div class="kpi-label">${l}</div><div class="kpi-value bg-v">${v}</div><div class="kpi-sub">${s}</div></div>`;
  const cnt = (r, t) => r.act.filter(x => x.t === t).reduce((s, x) => s + x.c, 0), o = one && L[0], pn = `ปี ${a}${z > a ? '–' + z : ''}`,
    had = L.filter(r => bvIn(r, a, z)), inn = L.filter(r => bvLive(r, a, z)), lens = inn.filter(r => r.n), mw = l => bvMw(l.reduce((s, r) => s + r.cap, 0));   // การ์ดสัญญาและกำลังการผลิตนับตามช่วงปีที่เลือก
  const cards = o ? [
    card('📄 สัญญา', bvLenTx(o.n), `${esc(o.st) || 'ไม่มีวันเริ่ม'} ถึง ${esc(o.en) || 'ไม่มีวันจบ'} • ${o.left == null ? 'ไม่ทราบวันจบ' : o.left > 0 ? 'เหลือ ' + ovLeftTx(o) : 'หมดแล้ว'}`, o.left > 0 && o.left <= 366 ? 'amber' : 'blue'),
    card('⚡ กำลังการผลิต', o.cap ? bvMw(o.cap) + ' MW' : '–', o.cap ? `${(o.cap * 1000).toLocaleString('en-US', { maximumFractionDigits: 2 })} kW` : 'ยังไม่ใส่ใน Project list OM', 'moss'),
    card(`📅 ${bvNm()} เฉลี่ยปีละ`, o.avg == null ? '–' : bgF(o.avg), o.avg == null ? (o.t ? 'ไม่ทราบอายุสัญญา' : '') : o.n < 1 ? 'สัญญาไม่ถึง 1 ปี' : `งบตลอดสัญญา ${bgF(BV.ac ? o.ab : o.tb)} ÷ ${o.n.toFixed(1)} ปี`, 'amber'),
    card('🛠️ PM & AN ในสัญญา', `${cnt(o, 'QPM') + cnt(o, 'AN')} ครั้ง`, `QPM ${cnt(o, 'QPM')} • AN ${cnt(o, 'AN')}`, 'moss')
  ] : [
    card(`📄 สัญญาที่ยังไม่หมด ${pn}`, inn.length, `${had.length > inn.length ? `รวมที่หมดแล้ว ${had.length}` : `จาก ${rows.length} โครงการ`}${lens.length ? ` • เฉลี่ยสัญญาละ ${bvLenTx(lens.reduce((s, r) => s + r.n, 0) / lens.length)}` : ''}`, 'blue'),
    card(`⚡ กำลังการผลิต ${pn}`, mw(inn) + ' MW', `จาก ${inn.length} สัญญา${had.length > inn.length ? ` • รวมที่หมดแล้ว ${mw(had)} MW` : ''}`, 'moss'),
    card(`📅 ${bvNm()} ปี ${a}${z > a ? '–' + z : ''}`, bgF(sum(x => x.bud)), Y.length ? `เฉลี่ยปีละ ${bgF(sum(x => x.bud) / Y.length)}` : '', 'amber'),
    card(`🛠️ PM & AN ปี ${a}${z > a ? '–' + z : ''}`, (sum(x => x.cQ) + sum(x => x.cA)).toLocaleString('en-US') + ' ครั้ง', `QPM ${sum(x => x.cQ).toLocaleString('en-US')} • AN ${sum(x => x.cA).toLocaleString('en-US')}`, 'moss')
  ];
  const sel = (i, v, lb) => `<select class="filter-sel" aria-label="${lb}" onchange="bvR(${i},this.value)">${ay.map(y => `<option${y === v ? ' selected' : ''}>${y}</option>`).join('')}</select>`;
  const cs = o && bvD(o.en) ? [Math.max(lo, bvD(o.st) ? +o.st.slice(0, 4) : lo), Math.min(hi, +o.en.slice(0, 4))] : null, ok = r => r && r[0] <= r[1];
  const pre = [[cs, 'ตลอดสัญญา'], [[lo, hi], 'ทุกปี'], [[lo, d.year], 'ที่ผ่านมา'], [[d.ny, Math.min(hi, d.ny + 4)], '5 ปีข้างหน้า']].filter(p => ok(p[0])).map(([r, n]) => `<button type="button" class="${r[0] === a && r[1] === z ? 'on' : ''}" aria-pressed="${r[0] === a && r[1] === z}" onclick="bvSet(${r[0]},${r[1]})">${n}</button>`).join('');
  const td = (v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${v == null ? '–' : bgF(v)}</td>`, row = (n, f, c = '', tot = true) => `<tr class="${c}"><td>${n}</td>${Y.map(x => td(f(x), x.past ? '' : 'fu')).join('')}${tot ? td(Y.some(x => f(x) != null) ? sum(f) : null, 'b') : '<td></td>'}</tr>`, num = v => v ? v.toLocaleString('en-US') : '–';
  const nrow = (n, f) => `<tr><td>${n}</td>${Y.map(x => `<td class="r${x.past ? '' : ' fu'}">${num(f(x))}</td>`).join('')}<td class="r b">${num(sum(f))}</td></tr>`;
  const pp = Y.filter(x => x.past), noA = pp.some(x => x.act == null), pcell = (p, c = '') => `<td class="r${p > 100 ? ' neg' : ''} ${c}">${bvPt(p)}</td>`, prow = `<tr class="sub"><td>% ใช้จริงต่องบ${BV.ac ? '' : ' (ไม่รวมค่าแรง)'}</td>${Y.map(x => pcell(bvPc(x.act, x.bud), x.past ? '' : 'fu')).join('')}${pcell(noA ? null : bvPc(pp.reduce((s, x) => s + x.act, 0), pp.reduce((s, x) => s + x.bud, 0)), 'b')}</tr>`;
  const dcell = (v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${v == null ? '–' : v < -0.5 ? 'เกิน ' + bgF(-v) : bgF(v)}</td>`, drow = `<tr class="t"><td>เหลือ / เกินงบ</td>${Y.map(x => dcell(o && !x.past && x.px != null ? x.bud - (x.lab || 0) - x.px : bvDf(x), x.past ? '' : 'fu')).join('')}${dcell(noA ? null : pp.reduce((s, x) => s + bvDf(x), 0), 'b')}</tr>`;
  const crow = o ? '' : `<tr class="sub"><td>โครงการที่ใช้เกินงบ</td>${Y.map(x => `<td class="r${x.past ? '' : ' fu'}">${x.past && x.act != null ? L.filter(r => r['d' + x.y] < -0.5).length : '–'}</td>`).join('')}<td></td></tr>`;
  const noL = Y.filter(x => x.lab == null).map(x => x.y), nx = Y.find(x => !x.past) ? bgLabNext([], Y.find(x => !x.past).y).ly : null;
  const lrow = BV.ac ? '' : `<tr><td>หัก ค่าแรง (I009001 + I009201)</td>${Y.map(x => x.lab == null ? '<td class="r"><small>ไม่มีข้อมูล</small></td>' : td(-x.lab, x.past ? '' : 'fu')).join('')}${td(-sum(x => x.lab), 'b')}</tr>` + row('คงเหลือหลังหักค่าแรง', x => x.bud - (x.lab || 0), 't');
  const early = o && o.b && bvD(o.st) && Object.keys(o.b.y).some(y => +y < +o.st.slice(0, 4)), unq = d.yrs[a] || Object.keys(d.yrs).some(y => ys.includes(+y) && bvPer(y) !== 'ทั้งปี');
  BV.per = `<div class="bv-p" role="group" aria-label="ช่วงเวลา">${pre}</div><label>ปี ${sel(0, a, 'ตั้งแต่ปี')}</label><label>ถึง ${sel(1, z, 'ถึงปี')}</label>`;   // แสดงบนแถวตัวกรอง (#bg-per)
  return `<div class="kpi-grid bv-k">${cards.join('')}</div>
  <div class="table-card bv-card"><div class="table-header"><h3>${bvNm()} แต่ละปี ${o ? `<span class="hint">${esc(o.c)}</span>` : ''}</h3><div class="bv-r"><span>รวม</span>${bvCode()}<span>แบ่งงบ</span>${bgMode()}</div></div>
    ${rows.length ? bvChart(Y) : '<div class="bg-empty">ไม่พบโครงการตามตัวกรอง</div>'}
    <div class="table-wrap"><table class="bg-t bv-t"><thead><tr><th>รายการ</th>${Y.map(x => `<th class="r">${x.y}<small>${bvPer(x.y)}</small></th>`).join('')}<th class="r">รวม</th></tr></thead><tbody>
    ${row('งบ QPM', x => x.QPM)}${row('งบ AN', x => x.AN)}${BV.ac ? row('งบรหัสอื่น (Monitor, รปภ., งานเพิ่มเติม)', x => x.oth) : ''}${row('รวม' + bvNm(), x => x.bud, 't')}${lrow}${Y.some(x => x.past) ? row(bvAn(), x => x.act) + prow + drow + crow : ''}${Y.some(x => x.px != null) ? row('ราคา ผรม. ที่ใส่ไว้', x => x.px) : ''}${nrow('QPM (ครั้ง)', x => x.cQ)}${nrow('AN (ครั้ง)', x => x.cA)}</tbody></table></div>
    <p class="bg-n">${BV.ac ? `${noA ? '⚠️ ยังไม่มียอดใช้จริงทุก Cost Code — ผู้ดูแลระบบกด <b>📥 อัปโหลดไฟล์ Dashboard</b> อีกครั้ง 1 ครั้ง (ใช้ไฟล์เดิมได้)<br>' : ''}เทียบกับตาราง <b>งบเท่ากันทุกปี เทียบใช้จริง</b> ในไฟล์ Dashboard: ปีที่ผ่านมา = งบเฉลี่ย (หารเท่ากันทุกปี) เทียบใช้จริงรวมค่าแรงและ Unbook • ปีข้างหน้า = ${BV.eq ? 'งบเฉลี่ย' : 'เหลือใช้ได้จริง หลังหักที่ใช้ไปแล้วและ PO ค้าง'} • ยอดรวมยังต่างได้ตามโครงการที่ไม่รวมและวันสัญญาใน Project list OM${early ? '<br>⚠️ ไฟล์งบมียอดก่อนวันเริ่มสัญญานี้ (น่าจะเป็นสัญญาเดิมก่อนต่ออายุ)' : ''}` : `${BV.eq ? 'หารเท่ากันทุกปี = งบตลอดสัญญา ÷ จำนวนปีของสัญญา • ปีแรกและปีสุดท้ายที่ไม่เต็มปี คิดตามจำนวนวัน' : 'ปีที่ผ่านมา = งบที่แบ่งตามสัดส่วนในสัญญา เทียบใช้จริง'} • เหลือ / เกินงบ = งบ − ค่าแรง − ใช้จริง${noL.length ? ` (ปี ${noL.join(', ')} ไม่มีค่าแรงแยกตามรหัส จึงยังไม่หัก)` : ''}${nx ? ` • ค่าแรงปีข้างหน้าใช้ยอดจริงปี ${nx} เฉพาะโครงการที่ยังมีสัญญาในปีนั้น ตรงกับกล่อง ④ ในหน้างบตาม Cost Code` : ''}${unq ? ' • % = ใช้จริง ÷ งบของปีเดียวกัน (บางปีมีข้อมูลไม่ครบ 12 เดือน ดูช่วงเดือนใต้ปี)' : ''}${BV.eq ? ' • ปีข้างหน้าไม่ได้หักยอดที่ใช้เกินไปแล้ว ดูงบที่ใช้ได้จริงที่ "ตามไฟล์ Dashboard"' : ' • ปีข้างหน้า = งบที่ยังใช้ได้ เฉลี่ยตามวันที่เหลือในสัญญา ไม่รวมสัญญาใหม่หรือการต่อสัญญา'}${early ? '<br>⚠️ ไฟล์งบมียอดก่อนวันเริ่มสัญญานี้ (น่าจะเป็นสัญญาเดิมก่อนต่ออายุ) งบทั้งหมดและค่าเฉลี่ยปีละจึงอาจรวมสัญญาเดิมด้วย' : ''}`}</p></div>
  ${o ? bvPlan(o) : bvList(L, a, z, py)}`;
}
// ดูทีละโครงการ: PM & AN ในสัญญา แยกงานและปี
function bvPlan(o) {
  const ys = [...new Set(o.act.flatMap(x => Object.keys(x.y).map(Number)))].sort((a, b) => a - b), i = OV.rows.findIndex(r => r.key === o.key);
  const line = (n, l, c) => `<tr class="${c}"><td>${n}</td>${ys.map(y => { const v = l.reduce((s, x) => s + (x.y[y] || 0), 0); return `<td class="r">${v || '–'}</td>`; }).join('')}<td class="r b">${l.reduce((s, x) => s + x.c, 0)}</td></tr>`;
  return `<div class="table-card"><div class="table-header"><h3>🛠️ PM &amp; AN ในสัญญา</h3><span class="hint">จำนวนครั้งต่อปี จาก Plan PM &amp; AN</span><span class="bg-act">${i >= 0 ? `<button type="button" class="btn-mini" onclick="ovOpen(${i})">📈 ราคา ผรม. รายปี</button>` : ''}${o.b ? `<button type="button" class="btn-mini" onclick="bgView('cost')">💰 งบตาม Cost Code</button>` : ''}</span></div>
  ${o.act.length ? `<div class="table-wrap"><table class="bg-t bv-t"><thead><tr><th>งาน</th>${ys.map(y => `<th class="r">${y}</th>`).join('')}<th class="r">รวม</th></tr></thead><tbody>${ovT.map(t => { const l = o.act.filter(x => x.t === t); return l.length ? line(t, l, 'h') + l.map(x => line(esc(x.n), [x], 'sub')).join('') : ''; }).join('')}</tbody></table></div>` : `<div class="bg-empty">${o.x ? 'ไม่พบโครงการนี้ใน Project list OM จึงไม่มีวันเริ่มสัญญาและแผนงาน' : 'ยังไม่มีแผน PM &amp; AN ในช่วงสัญญานี้'}</div>`}</div>`;
}
function bvList(all, a, z, py) {
  const out = all.filter(r => !bvLive(r, a, z)), L = BV.rows = BV.end ? all : all.filter(r => bvLive(r, a, z)), amt = out.reduce((s, r) => s + r.rg, 0);
  const note = out.length ? `<p class="bg-n">${BV.end ? 'แสดงรวม' : 'นำออก'} <b>${out.length}</b> โครงการที่หมดสัญญาแล้ว หรือไม่มีสัญญาในปี ${a}${z > a ? '–' + z : ''}${Math.abs(amt) > 0.5 ? ` (งบช่วงนี้ ${bgF(amt)} ยังรวมอยู่ในกราฟ)` : ''} <button type="button" class="btn-mini" onclick="bvEnd()">${BV.end ? 'นำออก' : 'แสดง'}</button></p>` : '';
  const [k, dir] = BV.sort, val = r => k === 'c' ? r.c : k === 'n' ? r.n || 0 : k === 'en' ? r.en || '' : k === 'q' ? r.act.reduce((s, x) => s + x.c, 0) : k === 'avg' ? r.avg || 0 : r[k] || 0;
  L.sort((p, q) => { const x = val(p), y = val(q); return (typeof x === 'string' ? x.localeCompare(y, 'th') : x - y) * dir; });
  const th = (id, n, c = 'r') => `<th class="${c} bg-s" onclick="bvSort('${id}')">${n}${k === id ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`, td = (r, v, c = '') => `<td class="r${v < -0.5 ? ' neg' : ''} ${c}">${!r.b ? '<small>ไม่พบงบ</small>' : v == null ? '–' : bgF(v)}</td>`, sum = f => L.reduce((s, r) => s + (f(r) || 0), 0);
  return `<div class="table-card"><div class="table-header"><h3>รายโครงการ</h3><span class="hint"><b>${L.length}</b> โครงการ • คลิกแถวเพื่อดูกราฟและ PM &amp; AN ของโครงการนั้น</span></div><div class="table-wrap tbl-scroll"><table class="bg-t bg-p ov-t"><thead><tr>${th('c', 'Project / Owner', '')}${th('n', 'สัญญากี่ปี', '')}${th('en', 'ช่วงสัญญา', '')}${th('ab', 'งบทั้งหมดในสัญญา')}${th('tb', 'งบ QPM + AN')}${th('avg', 'เฉลี่ยปีละ')}${th('rg', `งบปี ${a}${z > a ? '–' + z : ''}`)}${py.map(y => th('d' + y, 'เหลือ / เกิน ' + y)).join('')}${th('q', 'PM & AN ในสัญญา (ครั้ง)', '')}</tr></thead><tbody>
  ${L.map((r, i) => `<tr class="row-click" onclick="bvPick(BV.rows[${i}].key)"><td title="${esc(r.nm)}"><b>${esc(r.c)}</b><br><small>${esc(r.o)}${r.cap ? ' • ' + bvMw(r.cap) + ' MW' : ''}</small></td><td class="nw">${bvLenTx(r.n)}</td><td class="nw">${esc(r.st) || '?'} ถึง ${esc(r.en) || '?'}<br><small class="${r.left != null && r.left <= 0 ? 'neg' : ''}">${r.left == null ? '' : r.left <= 0 ? 'หมดแล้ว' : 'เหลือ ' + ovLeftTx(r)}</small></td>${td(r, r.ab)}${td(r, r.tb)}${td(r, r.avg)}${td(r, r.rg, 'b')}${py.map(y => { const x = r.yy[y], v = r['d' + y]; return !r.b || (Math.abs(x.bud) < 0.5 && Math.abs(x.act + (x.lab || 0)) < 0.5) ? '<td class="r">–</td>' : v == null ? '<td class="r"><small>ไม่มีข้อมูล</small></td>' : `<td class="r${v < -0.5 ? ' neg b' : ''}">${v < -0.5 ? 'เกิน ' + bgF(-v) : bgF(v)}<br><small>ใช้ ${bvK(x.act + (x.lab || 0))} จาก ${bvK(x.bud)}</small></td>`; }).join('')}<td class="ov-an">${r.act.map(x => `<span class="ov-a">${x.t === 'QPM' ? 'QPM ' : ''}${esc(x.n)} <b>${x.c}</b></span>`).join('') || `<small>${r.x ? 'ไม่พบใน Project list' : 'ไม่มีแผน'}</small>`}</td></tr>`).join('') || '<tr><td colspan="${8 + py.length}" class="bg-empty">ไม่พบโครงการตามตัวกรอง</td></tr>'}
  </tbody><tfoot><tr class="t"><td>รวม ${L.length} โครงการ</td><td></td><td></td>${[sum(r => r.ab), sum(r => r.tb), null, sum(r => r.rg), ...py.map(y => sum(r => r['d' + y]))].map(v => `<td class="r${v < -0.5 ? ' neg' : ''}">${v == null ? '' : bgF(v)}</td>`).join('')}<td></td></tr></tfoot></table></div>
  ${note}  <p class="bg-n">เฉลี่ยปีละ = ${bvNm()} ตลอดสัญญา ÷ จำนวนปีของสัญญา (สัญญาไม่ถึง 1 ปี ไม่หาร) • วันสัญญามาจาก Project list OM</p></div>`;
}
const bvOne = () => BGT.site >= 0 || !!BV.pk;
function bvPick(key) {   // '' = ทุกโครงการ
  const r = BGT.all.find(x => x.key === key); BGT.site = r && r.b ? BGT.d.sites.indexOf(r.b) : -1; BV.pk = r && !r.b ? key : ''; BV.r = null;
  if (r && bvD(r.en)) { const ay = bvAll(BGT.d), p = [Math.max(ay[0], bvD(r.st) ? +r.st.slice(0, 4) : ay[0]), Math.min(ay[ay.length - 1], +r.en.slice(0, 4))]; if (p[0] <= p[1]) BV.r = p; }
  renderBudget(); window.scrollTo({ top: 0, behavior: 'smooth' });
}
function bvSet(a, z) { BV.r = [a, z]; renderBudget(); }
function bvR(i, v) { BV.r[i] = +v; if (BV.r[0] > BV.r[1]) BV.r[1 - i] = +v; renderBudget(); }
function bvSort(k) { BV.sort = [k, BV.sort[0] === k ? -BV.sort[1] : k === 'c' || k === 'en' || /^d\d/.test(k) ? 1 : -1]; renderBudget(); }
// ชีต "ภาพรวม" ในไฟล์ Excel
function bvSheet(sheet, hit) {
  const [a, z] = BV.r || [bvAll(BGT.d)[0], BGT.d.ny + 4], ys = bvAll(BGT.d).filter(y => y >= a && y <= z), n0 = v => v == null ? '' : v;
  const L = hit.filter(r => ovHas(r, false) && (BV.end || bvOne() || bvLive(r, a, z))).map(r => { const t = r.b ? bgCalc([r.b]) : null, n = bvLen(r); return { r, t, n, act: bvActs(r), avg: t && n ? (BV.ac ? t.ab : t.tb) / Math.max(n, 1) : null, y: Object.fromEntries(ys.map(y => [y, bvYear([r], y)])) }; });
  const tx = (x, t) => x.act.filter(v => v.t === t).map(v => `${v.n} ${v.c}`).join(', ');
  sheet('ภาพรวม', [['Project', 24, x => x.r.c], ['ชื่อโครงการ', 42, x => x.r.n], ['Owner', 16, x => x.r.o], ['เริ่มสัญญา', 12, x => x.r.st], ['จบสัญญา', 12, x => x.r.en], ['กำลังการผลิต (MW)', 13, x => x.r.cap || '', '0.0000'], ['สัญญากี่ปี', 14, x => bvLenTx(x.n)], ['งบทั้งหมดในสัญญา', 16, x => x.t ? x.t.ab : 'ไม่พบงบ'], ['งบ QPM + AN', 15, x => x.t ? x.t.tb : 'ไม่พบงบ'], ['เฉลี่ยปีละ', 14, x => n0(x.avg)], ['QPM ในสัญญา (ครั้ง)', 28, x => tx(x, 'QPM')], ['AN ในสัญญา (ครั้ง)', 44, x => tx(x, 'AN')],
    ...ys.flatMap(y => [[`${BV.ac ? 'งบทุก Cost Code' : 'งบ'} ${y} (${BV.eq || (BV.ac && BGT.d.yrs[y]) ? 'หารเท่ากัน' : bvPer(y)})`, 14, x => x.r.b ? x.y[y].bud : ''], ...(x0 => x0 ? [[`ค่าแรง ${y}`, 13, x => x.r.b ? x.y[y].lab || 0 : '']] : [])(!BV.ac && (!BGT.d.yrs[y] || BGT.d.yrs[y].lab)), ...(BGT.d.yrs[y] ? [[`ใช้จริง ${y}`, 14, x => x.r.b ? n0(x.y[y].act) : ''], [`เหลือ/เกิน ${y}`, 14, x => x.r.b ? n0(bvDf(x.y[y])) : '']] : BV.ac ? [] : [[`คงเหลือหลังหักค่าแรง ${y}`, 16, x => x.r.b ? x.y[y].bud - (x.y[y].lab || 0) : '']])])], L);
}
