'use strict';
// ═══ มุมมองหน้าจอ: อัตโนมัติ / คอมพิวเตอร์ / iPad / มือถือ ═══════════════════════════
// ตั้งค่า <html data-view="desktop|tablet|phone"> ให้ style.css จัดหน้า • เลือกเองแล้วจำไว้ในเครื่องนั้น
// เลือก iPad / มือถือ บนจอที่กว้างกว่า → แสดงเป็นกรอบกลางจอ (data-view-forced) ไว้ดูตัวอย่าง
(function () {
  const KEY = 'greenergy_view_mode';
  const MODES = [['auto', '🔄', 'อัตโนมัติ', 'ตามขนาดหน้าจอ'], ['desktop', '🖥️', 'คอมพิวเตอร์', 'เต็มจอ'], ['tablet', '📲', 'iPad / แท็บเล็ต', 'จัดหน้า 2–3 คอลัมน์'], ['phone', '📱', 'มือถือ', 'จัดหน้า 1–2 คอลัมน์']];
  const WIDTH = { tablet: 834, phone: 430 };
  let mode = 'auto';
  try { mode = localStorage.getItem(KEY) || 'auto'; } catch (e) {}
  if (!MODES.some(m => m[0] === mode)) mode = 'auto';
  // ความกว้างจอจริง: มือถือที่ถูกย่อหน้า (zoom out) จะรายงาน innerWidth กว้างเกินจริง จึงใช้ค่าที่เล็กที่สุดของ innerWidth / clientWidth / screen.width
  const screenW = () => Math.min(...[window.innerWidth, document.documentElement.clientWidth, window.screen && window.screen.width].filter(n => n > 0));
  const auto = () => { const w = screenW(); return w <= 640 ? 'phone' : w <= 1100 ? 'tablet' : 'desktop'; };
  let last = '';
  function apply() {
    const eff = mode === 'auto' ? auto() : mode, h = document.documentElement;
    h.dataset.view = eff; h.dataset.viewMode = mode;
    if (mode !== 'auto' && WIDTH[eff] && window.innerWidth > WIDTH[eff] + 30) h.dataset.viewForced = eff; else delete h.dataset.viewForced;
    const key = eff + '|' + (h.dataset.viewForced || '');
    if (key !== last) { last = key; setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 60); }   // ให้กราฟปรับขนาดตาม
    const b = document.getElementById('view-btn'); if (b) { const m = MODES.find(x => x[0] === mode); b.innerHTML = `${m[1]} <span class="hb-txt">${mode === 'auto' ? 'มุมมอง' : m[2]}</span>`; }
    document.querySelectorAll('#view-menu [data-m]').forEach(el => el.classList.toggle('on', el.dataset.m === mode));
  }
  window.viewSet = function (m) { mode = m; try { localStorage.setItem(KEY, m); } catch (e) {} apply(); viewMenu(false); };
  window.viewMenu = function (open) {
    const menu = document.getElementById('view-menu'); if (!menu) return;
    const show = open === undefined ? menu.hidden : open; menu.hidden = !show;
  };
  apply();
  window.addEventListener('resize', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const menu = document.getElementById('view-menu');
    if (menu) menu.innerHTML = '<div class="vm-h">มุมมองหน้าจอ</div>' + MODES.map(([k, ic, lbl, sub]) => `<button type="button" data-m="${k}" onclick="viewSet('${k}')"><span class="vm-ic">${ic}</span><span><b>${lbl}</b><small>${sub}</small></span></button>`).join('');
    apply();
  });
  document.addEventListener('click', e => { if (!e.target.closest('#view-menu, #view-btn')) viewMenu(false); });
})();
