// ของใช้ร่วมกันระหว่าง checkin/ และ gifts/: แจ้งเตือน (toast), แถบเชื่อมต่อไม่ได้, กันกดซ้ำ,
// render เฉพาะเมื่อ HTML เปลี่ยน, และตัวดึงข้อมูล/บันทึกลำดับแบบไม่ชนกัน
(() => {
document.head.insertAdjacentHTML("beforeend", `<style>
#ui-stack{position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:6px;width:max-content;max-width:calc(100vw - 24px);pointer-events:none}
.ui-toast{background:#4a3b45;color:#fff;border-radius:14px;padding:10px 16px;font:500 15px Prompt,system-ui,sans-serif;box-shadow:0 8px 24px rgba(74,59,69,.3)}
.ui-net{background:#fff4e5;color:#8a4b00;border:1px solid #f1d3a6;border-radius:99px;padding:6px 14px;font:500 14px Prompt,system-ui,sans-serif}
.ui-toast[hidden],.ui-net[hidden]{display:none}
</style>`);
document.body.insertAdjacentHTML("beforeend", `<div id="ui-stack"><div class="ui-net" role="status" hidden>⚠ เชื่อมต่อไม่ได้ กำลังลองใหม่…</div><div class="ui-toast" role="alert" hidden></div></div>`);
const stack = document.getElementById("ui-stack"), netEl = stack.querySelector(".ui-net"), toastEl = stack.querySelector(".ui-toast");
let tt;
function toast(msg, ms = 3500) {
  toastEl.textContent = msg; toastEl.hidden = false;
  clearTimeout(tt); tt = setTimeout(() => toastEl.hidden = true, ms);
}
function net(ok) { netEl.hidden = !!ok; }
// กันแตะซ้ำ: คืน true ครั้งแรก, false ถ้าปุ่มเดิมถูกกดอีกภายใน ms
const last = new Map();
function once(key, ms = 600) {
  const t = performance.now(), p = last.get(key);
  if (p != null && t - p < ms) return false;
  last.set(key, t); return true;
}
// เปลี่ยน innerHTML เฉพาะเมื่อ HTML ต่างจากเดิม (แตะ/โฟกัสไม่หาย) และคืนโฟกัสตาม data-key
function html(el, h) {
  if (el._h === h) return false;
  const a = document.activeElement, k = a && el.contains(a) ? a.dataset?.key : null;
  el.innerHTML = h; el._h = h;
  if (k) {
    const n = el.querySelector(`[data-key="${CSS.escape(k)}"]`);
    if (n && !n.disabled) n.focus({ preventScroll: true });
  }
  return true;
}
// ดึงรายชื่อเป็นระยะ ทีละคำขอ + ทิ้งผลที่เก่ากว่าการบันทึกล่าสุด + บันทึกลำดับทีละครั้ง (เก็บเฉพาะลำดับล่าสุด)
function sync({ list, apply, reorder, render, fail, every = 4000 }) {
  let inflight = false, again = false, epoch = 0, saving = false, pending = null;
  const dragging = () => !!window.DragSort?.active;
  async function load() {
    if (saving || dragging()) return;
    if (inflight) { again = true; return; }
    inflight = true;
    const e = epoch;
    try {
      const rows = await list();
      net(true);
      if (e === epoch && !saving && !dragging()) apply(rows);
    } catch {
      net(false); fail?.();
    } finally {
      inflight = false;
      if (again) { again = false; load(); }
    }
  }
  async function saveOrder(ids) {
    if (!ids) return;
    pending = ids; epoch++; render();
    if (saving) return;
    saving = true;
    while (pending) {
      const x = pending; pending = null;
      try { await reorder(x); }
      // ล้มเหลว → ทิ้งลำดับที่รออยู่ด้วย (ตั้งใจ): load() ด้านล่างดึงลำดับจริงจากเซิร์ฟเวอร์กลับมา + แจ้ง toast
      catch { pending = null; toast("บันทึกลำดับไม่สำเร็จ ลองอีกครั้ง"); break; }
    }
    saving = false; epoch++; load();
  }
  function start() {
    load();
    setInterval(() => !document.hidden && load(), every);
    document.addEventListener("visibilitychange", () => !document.hidden && load());
  }
  return { start, load, saveOrder, bump: () => { epoch++; }, get saving() { return saving; } };
}
window.UI = { toast, net, once, html, sync };
})();
