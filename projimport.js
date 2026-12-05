'use strict';
// ═══ นำเข้าข้อมูลโครงการจาก Excel (10 Customer database › แผ่น "Customer data") ═══════════
// • จับคู่ด้วยชื่อ: ชื่อโครงการในเว็บต้องตรงกับ Project name (OM) / Project / O&M service / Project name (ERP) / Project code (OM) / Ref.code (ERP)
//   (ไม่สนตัวพิมพ์เล็ก-ใหญ่และช่องว่างซ้ำ)
// • ช่องที่ Excel ว่าง (หรือ #REF!, N/A) ไม่ทับข้อมูลเดิม • ไฟล์อ่านในเครื่องผู้ใช้เท่านั้น ไม่อัปโหลดไปที่ไหน
const PI_EN_PROV = {
  'bangkok': 'กรุงเทพมหานคร', 'amnat charoen': 'อำนาจเจริญ', 'ang thong': 'อ่างทอง', 'bueng kan': 'บึงกาฬ', 'buriram': 'บุรีรัมย์', 'buri ram': 'บุรีรัมย์',
  'chachoengsao': 'ฉะเชิงเทรา', 'chai nat': 'ชัยนาท', 'chainat': 'ชัยนาท', 'chaiyaphum': 'ชัยภูมิ', 'chanthaburi': 'จันทบุรี', 'chiang mai': 'เชียงใหม่', 'chiang rai': 'เชียงราย',
  'chonburi': 'ชลบุรี', 'chon buri': 'ชลบุรี', 'chumphon': 'ชุมพร', 'kalasin': 'กาฬสินธุ์', 'kamphaeng phet': 'กำแพงเพชร', 'kanchanaburi': 'กาญจนบุรี', 'khon kaen': 'ขอนแก่น',
  'krabi': 'กระบี่', 'lampang': 'ลำปาง', 'lamphun': 'ลำพูน', 'loei': 'เลย', 'lopburi': 'ลพบุรี', 'lop buri': 'ลพบุรี', 'mae hong son': 'แม่ฮ่องสอน', 'maha sarakham': 'มหาสารคาม',
  'mukdahan': 'มุกดาหาร', 'nakhon nayok': 'นครนายก', 'nakhon pathom': 'นครปฐม', 'nakhon phanom': 'นครพนม', 'nakhon ratchasima': 'นครราชสีมา', 'nakhon sawan': 'นครสวรรค์',
  'nakhon si thammarat': 'นครศรีธรรมราช', 'nan': 'น่าน', 'narathiwat': 'นราธิวาส', 'nong bua lamphu': 'หนองบัวลำภู', 'nong khai': 'หนองคาย', 'nonthaburi': 'นนทบุรี',
  'pathum thani': 'ปทุมธานี', 'pattani': 'ปัตตานี', 'phang nga': 'พังงา', 'phangnga': 'พังงา', 'phatthalung': 'พัทลุง', 'phayao': 'พะเยา', 'phetchabun': 'เพชรบูรณ์',
  'phetchaburi': 'เพชรบุรี', 'phichit': 'พิจิตร', 'phitsanulok': 'พิษณุโลก', 'phra nakhon si ayutthaya': 'พระนครศรีอยุธยา', 'ayutthaya': 'พระนครศรีอยุธยา', 'phrae': 'แพร่',
  'phuket': 'ภูเก็ต', 'prachinburi': 'ปราจีนบุรี', 'prachin buri': 'ปราจีนบุรี', 'prachuap khiri khan': 'ประจวบคีรีขันธ์', 'ranong': 'ระนอง', 'ratchaburi': 'ราชบุรี',
  'rayong': 'ระยอง', 'roi et': 'ร้อยเอ็ด', 'sa kaeo': 'สระแก้ว', 'sakon nakhon': 'สกลนคร', 'samut prakan': 'สมุทรปราการ', 'samut sakhon': 'สมุทรสาคร',
  'samut songkhram': 'สมุทรสงคราม', 'saraburi': 'สระบุรี', 'satun': 'สตูล', 'sing buri': 'สิงห์บุรี', 'singburi': 'สิงห์บุรี', 'sisaket': 'ศรีสะเกษ', 'si sa ket': 'ศรีสะเกษ',
  'songkhla': 'สงขลา', 'sukhothai': 'สุโขทัย', 'suphan buri': 'สุพรรณบุรี', 'suphanburi': 'สุพรรณบุรี', 'surat thani': 'สุราษฎร์ธานี', 'surin': 'สุรินทร์', 'tak': 'ตาก',
  'trang': 'ตรัง', 'trat': 'ตราด', 'ubon ratchathani': 'อุบลราชธานี', 'udon thani': 'อุดรธานี', 'uthai thani': 'อุทัยธานี', 'uttaradit': 'อุตรดิตถ์', 'yala': 'ยะลา', 'yasothon': 'ยโสธร',
};
const PI_EN_REGION = { 'central': 'ภาคกลาง', 'bkk-metro': 'ภาคกลาง', 'east': 'ภาคตะวันออก', 'north': 'ภาคเหนือ', 'north-east': 'ภาคตะวันออกเฉียงเหนือ', 'northeast': 'ภาคตะวันออกเฉียงเหนือ', 'south': 'ภาคใต้', 'west': 'ภาคตะวันตก' };
// กลุ่มข้อมูลที่เลือกนำเข้าได้ — field: ชื่อช่องในเว็บ
const PI_GROUPS = [
  ['ids', 'Project no. / Ref.code / ชื่อ (ERP) • Project no. / code (OM)', ['noErp', 'refErp', 'nameErp', 'noOm', 'codeOm']],
  ['basic', 'Owner • Project Type • Capacity', ['owner', 'type', 'capacity']],
  ['status', 'Status OM', ['status']],
  ['place', 'Province • Regional', ['province', 'region']],
  ['dates', 'OM/Y • Start/Stop OM • Warranty Year • Start/Stop Warranty', ['omY', 'startOM', 'stopOM', 'warrantyY', 'startWarranty', 'stopWarranty']],
  ['budget', 'Budget ตามสัญญา • Budget 1 ปี', ['budgetContract', 'budgetYear']],
  ['contact', 'เบอร์ติดต่อ (ผู้ติดต่อ 1–4)', ['phones']],
  ['gps', 'GPS (Latitude, Longitude / ลิงก์แผนที่)', ['gps']],
];
const PI_LABEL = { noErp: 'Project no. (ERP)', refErp: 'Ref.code (ERP)', nameErp: 'Project name (ERP)', noOm: 'Project no. (OM)', codeOm: 'Project code (OM)', owner: 'Owner', type: 'Project Type', capacity: 'Capacity', status: 'Status OM', province: 'Province', region: 'Regional', omY: 'OM/Y', startOM: 'Start OM', stopOM: 'Stop OM', warrantyY: 'Warranty Year', startWarranty: 'Start Warranty', stopWarranty: 'Stop Warranty', budgetContract: 'Budget ตามสัญญา', budgetYear: 'Budget 1 ปี', phones: 'เบอร์ติดต่อ', gps: 'GPS' };
let piPlan = null;

const piNorm = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
const piKey = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9ก-๙]/g, '');
function piVal(v) {
  if (v == null) return '';
  if (v instanceof Date) return v;
  if (typeof v === 'object') {
    if ('result' in v) return piVal(v.result);
    if (Array.isArray(v.richText)) return v.richText.map(t => t.text).join('');
    if ('text' in v) return piVal(v.text);
    return '';
  }
  return v;
}
const PI_BAD = /^(#ref!|#div\/0!|#n\/a|#value!|n\/a|-|–|—|0)$/i;
function piStr(v) { v = piVal(v); if (v instanceof Date) return v.toISOString().slice(0, 10); const s = String(v).replace(/\s+/g, ' ').trim(); return PI_BAD.test(s) && s !== '0' ? '' : s === '0' ? '0' : s; }
const piText = v => { const s = piStr(v); return s === '0' ? '' : s; };
function piNum(v) { v = piVal(v); const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) && n > 0 ? Math.round(n * 10000) / 10000 : ''; }
function piDate(v) {
  v = piVal(v);
  if (v instanceof Date) return isNaN(v) ? '' : v.toISOString().slice(0, 10);
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10);
  const s = String(v).trim(); let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); if (m) { const y = +m[3] > 2400 ? +m[3] - 543 : +m[3]; return `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`; }
  return '';
}

function piOpen() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  inp.onchange = () => { if (inp.files[0]) piRead(inp.files[0]); };
  inp.click();
}
async function piRead(file) {
  let X; try { X = await loadExcelJS(); } catch (e) { alert(e.message); return; }
  toast('กำลังอ่านไฟล์ Excel…');
  const wb = new X.Workbook();
  try { await wb.xlsx.load(await file.arrayBuffer()); } catch (e) { alert('เปิดไฟล์ Excel ไม่ได้: ' + e.message); return; }
  const ws = wb.getWorksheet('Customer data') || wb.worksheets.find(w => /customer/i.test(w.name)) || wb.worksheets[0];
  // หาแถวหัวตาราง (มีคำว่า Project name (OM)) ใน 10 แถวแรก
  let hr = 0, cols = {};
  for (let r = 1; r <= 10 && !hr; r++) {
    const row = ws.getRow(r), map = {};
    row.eachCell({ includeEmpty: false }, (c, col) => { const k = piKey(piStr(c.value)); if (k && !(k in map)) map[k] = col; });
    if (map.projectnameom) { hr = r; cols = map; }
  }
  if (!hr) { alert(`ไม่พบหัวตาราง "Project name (OM)" ในแผ่น "${ws.name}"`); return; }
  const get = (row, k) => cols[k] ? row.getCell(cols[k]).value : null;
  const rows = [];
  for (let r = hr + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r), d = {};
    d.nameOm = piText(get(row, 'projectnameom')); d.service = piText(get(row, 'projectomservice')); d.nameErp = piText(get(row, 'projectnameerp'));
    d.codeOm = piText(get(row, 'projectcodeom')).toUpperCase(); d.refErp = piText(get(row, 'refcodeerp'));
    if (!d.nameOm && !d.service && !d.nameErp && !d.codeOm) continue;
    d.noErp = piText(get(row, 'projectno')); d.noOm = piText(get(row, 'projectnoom'));
    d.owner = piText(get(row, 'owner')); d.type = piText(get(row, 'type')); d.capacity = piNum(get(row, 'capacitymwp'));
    d.status = piText(get(row, 'status'));
    const prov = piText(get(row, 'province')); d.province = PI_EN_PROV[piNorm(prov)] || prov;
    d.region = (typeof pjRegionOf === 'function' && pjRegionOf(d.province)) || PI_EN_REGION[piNorm(piText(get(row, 'regional')))] || '';
    d.omY = piNum(get(row, 'serviceyear')); d.warrantyY = piNum(get(row, 'installationwarranty'));
    d.startOM = piDate(get(row, 'startom')); d.stopOM = piDate(get(row, 'finishom'));
    d.startWarranty = piDate(get(row, 'startdatewarranty')) || piDate(get(row, 'startwarranty'));
    d.stopWarranty = piDate(get(row, 'finishdatewarranty')) || piDate(get(row, 'finishwarranty'));
    d.budgetContract = piNum(get(row, 'budgeterp')); d.budgetYear = piNum(get(row, 'budgetyear'));
    d.phones = [1, 2, 3, 4].map(i => { const ph = piText(get(row, 'phonenumber' + i)); if (!ph) return ''; const who = [piText(get(row, 'contactperson' + i)), piText(get(row, 'position' + i))].filter(Boolean).join(' • '); return who ? `${who} ${ph}` : ph; }).filter(Boolean);
    const lat = piNum(get(row, 'latitude')), lng = piNum(get(row, 'longitude')), loc = piText(get(row, 'location'));
    d.gps = lat && lng ? `${lat}, ${lng}` : (/^https?:\/\//i.test(loc) ? loc : '');
    d.excelRow = r;
    rows.push(d);
  }
  piBuild(rows, ws.name, file.name);
}
// จับคู่กับโครงการในเว็บ แล้วคำนวณว่าช่องไหนจะเปลี่ยน
function piBuild(rows, sheet, fname) {
  const names = ['nameOm', 'service', 'nameErp', 'codeOm', 'refErp'], nameLbl = { nameOm: 'Project name (OM)', service: 'Project / O&M service', nameErp: 'Project name (ERP)', codeOm: 'Project code (OM)', refErp: 'Ref.code (ERP)' };
  const used = new Set(), matched = [], webMissing = [];
  (pjRecords || []).forEach(p => {
    const k = piNorm(p.name); let hit = null, via = '';
    for (const n of names) { hit = rows.find(d => !used.has(d) && piNorm(d[n]) === k); if (hit) { via = nameLbl[n]; break; } }
    if (!hit) { webMissing.push(p.name); return; }
    used.add(hit);
    const ch = {};
    PI_GROUPS.forEach(([g, , fields]) => fields.forEach(f => {
      if (f === 'phones') { const add = hit.phones.filter(x => !(p.phones || []).includes(x)); if (add.length) ch[f] = { g, old: (p.phones || []).join(' | '), val: [...(p.phones || []), ...add], show: add.join(' | ') }; return; }
      const nv = hit[f]; if (nv === '' || nv == null) return;
      if (String(nv) !== String(p[f] == null ? '' : p[f])) ch[f] = { g, old: p[f] == null ? '' : String(p[f]), val: nv, show: String(nv) };
    }));
    matched.push({ p, d: hit, via, ch });
  });
  const extra = rows.filter(d => !used.has(d));
  piPlan = { matched, extra, webMissing, sheet, fname };
  piRender();
}
function piRender() {
  const { matched, extra, webMissing, sheet, fname } = piPlan, withCh = matched.filter(m => Object.keys(m.ch).length);
  const cnt = g => matched.filter(m => Object.values(m.ch).some(c => c.g === g)).length;
  $('pi-sum').innerHTML = `<b>${esc(fname)}</b> › แผ่น <b>${esc(sheet)}</b><div class="pi-chips"><span class="pi-chip ok">ตรงกัน ${matched.length} โครงการ</span><span class="pi-chip">มีข้อมูลจะเปลี่ยน ${withCh.length}</span><span class="pi-chip warn">ในเว็บแต่ไม่พบใน Excel ${webMissing.length}</span><span class="pi-chip">ใน Excel แต่ไม่มีในเว็บ ${extra.length}</span></div>`;
  $('pi-groups').innerHTML = PI_GROUPS.map(([g, lbl]) => `<label class="u-tab"><input type="checkbox" value="${g}" checked onchange="piRenderRows()"><span>${esc(lbl)} <small>(${cnt(g)})</small></span></label>`).join('');
  $('pi-extra-n').textContent = extra.length;
  $('pi-miss').innerHTML = webMissing.length ? webMissing.map(n => `<span class="pi-tag">${esc(n)}</span>`).join('') : '<em>ไม่มี ✓</em>';
  $('pi-extra').innerHTML = extra.length ? extra.map(d => `<span class="pi-tag">${esc(d.nameOm || d.service || d.nameErp)}${d.codeOm ? ` <small>${esc(d.codeOm)}</small>` : ''}</span>`).join('') : '<em>ไม่มี ✓</em>';
  $('pi-add').checked = false;
  piRenderRows();
  $('pi-modal').classList.add('open');
}
const piSelGroups = () => new Set([...document.querySelectorAll('#pi-groups input:checked')].map(i => i.value));
function piRenderRows() {
  const gs = piSelGroups(), list = piPlan.matched.map(m => ({ m, cs: Object.entries(m.ch).filter(([, c]) => gs.has(c.g)) })).filter(x => x.cs.length);
  $('pi-n').textContent = `${list.length} โครงการ • ${list.reduce((a, x) => a + x.cs.length, 0)} ช่อง`;
  $('pi-rows').innerHTML = list.length ? list.map(({ m, cs }) => `<details class="pi-row"><summary><b>${esc(m.p.name)}</b> <small>ตรงกับ ${esc(m.via)} (แถว ${m.d.excelRow})</small><span class="pi-cnt">${cs.length} ช่อง</span></summary>
      <table class="mini"><thead><tr><th>ช่อง</th><th>เดิม</th><th>ใหม่จาก Excel</th></tr></thead><tbody>${cs.map(([f, c]) => `<tr><td>${esc(PI_LABEL[f] || f)}</td><td class="pi-old">${esc(c.old || '–')}</td><td class="pi-new">${esc(c.show)}</td></tr>`).join('')}</tbody></table></details>`).join('')
    : '<div class="hint" style="padding:10px">ไม่มีข้อมูลที่จะเปลี่ยนในกลุ่มที่เลือก</div>';
}
function piApply() {
  if (!piPlan) return;
  const gs = piSelGroups(), addNew = $('pi-add').checked; let nP = 0, nF = 0, nNew = 0;
  piPlan.matched.forEach(m => {
    const cs = Object.entries(m.ch).filter(([, c]) => gs.has(c.g)); if (!cs.length) return;
    cs.forEach(([f, c]) => { m.p[f] = c.val; nF++; }); nP++;
  });
  if (addNew) piPlan.extra.forEach(d => {
    const name = d.nameOm || d.service || d.nameErp; if (!name || pjRecords.some(p => piNorm(p.name) === piNorm(name))) return;
    const p = pjMigrate({ pid: nextPid++, no: Math.max(0, ...pjRecords.map(x => +x.no || 0)) + 1, name, unit: 'MW' });
    PI_GROUPS.forEach(([g, , fields]) => { if (gs.has(g)) fields.forEach(f => { const v = d[f]; if (f === 'phones' ? v.length : v !== '' && v != null) p[f] = v; }); });
    pjRecords.push(p); nNew++;
  });
  if (!nP && !nNew) { alert('ไม่มีข้อมูลให้นำเข้า'); return; }
  if (!confirm(`นำเข้าข้อมูล\n• อัปเดต ${nP} โครงการ (${nF} ช่อง)${addNew ? `\n• เพิ่มโครงการใหม่ ${nNew}` : ''}\n\nบันทึกเลยหรือไม่?`)) return;
  pjRecords.forEach(p => {
    if (p.owner && !options.pjOwner.includes(p.owner)) options.pjOwner.push(p.owner);
    if (p.status && !options.pjStatus.includes(p.status)) options.pjStatus.push(p.status);
  });
  saveOpts(); pjSave(); projInit(); renderProjects();
  $('pi-modal').classList.remove('open'); piPlan = null;
  toast(`นำเข้าแล้ว • อัปเดต ${nP} โครงการ${nNew ? ` • เพิ่มใหม่ ${nNew}` : ''}`);
}
