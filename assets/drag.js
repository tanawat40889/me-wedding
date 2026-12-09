// ลากวางเพื่อเรียงลำดับ (เมาส์ + นิ้ว) — ใช้ร่วมกันระหว่าง checkin/ และ gifts/
// DragSort.attach(box, { item, handle, ok(from, to), drop(fromKey, toKey) })
(() => {
document.head.insertAdjacentHTML("beforeend", `<style>
.dh{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.dh:active{cursor:grabbing}
.drag-src{opacity:.35}
.drag-ghost{position:fixed;z-index:50;pointer-events:none;opacity:.92;box-shadow:0 12px 32px rgba(74,59,69,.3);transform:rotate(1deg)}
.drop-before{box-shadow:0 -4px 0 0 var(--sc,#ad4568)!important}
.drop-after{box-shadow:0 4px 0 0 var(--sc,#ad4568)!important}
</style>`);
const S = { active: false };
function attach(box, o) {
  box.addEventListener("pointerdown", e => {
    const h = e.target.closest(o.handle), src = h && h.closest(o.item);
    if (!src || e.button > 0) return;
    e.preventDefault();
    const key = src.dataset.no, items = () => [...box.querySelectorAll(o.item)];
    const r = src.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const ghost = src.cloneNode(true);
    ghost.classList.add("drag-ghost"); ghost.style.width = r.width + "px";
    document.body.append(ghost);
    const srcs = items().filter(x => x.dataset.no === key);
    srcs.forEach(x => x.classList.add("drag-src"));
    S.active = true;
    let tgt = null, vy = 0, raf;
    const pos = (x, y) => { ghost.style.left = x - dx + "px"; ghost.style.top = y - dy + "px"; };
    const clear = () => items().forEach(x => x.classList.remove("drop-before", "drop-after"));
    let lx = e.clientX, ly = e.clientY;
    const over = () => {
      clear(); tgt = null;
      const el = document.elementFromPoint(lx, ly)?.closest(o.item);
      if (!el || el.dataset.no === key || !box.contains(el) || (o.ok && !o.ok(src, el))) return;
      tgt = el;
      const all = items(), down = all.indexOf(el) > all.indexOf(src);
      el.classList.add(down ? "drop-after" : "drop-before");
    };
    // เลื่อนจออัตโนมัติเมื่อลากใกล้ขอบบน/ล่าง
    const scroll = () => { if (vy) { scrollBy(0, vy); over(); } raf = requestAnimationFrame(scroll); };
    raf = requestAnimationFrame(scroll);
    pos(e.clientX, e.clientY);
    const move = ev => {
      lx = ev.clientX; ly = ev.clientY; pos(lx, ly);
      const m = 70;
      vy = ly < m ? -Math.ceil((m - ly) / 5) : ly > innerHeight - m ? Math.ceil((ly - innerHeight + m) / 5) : 0;
      over();
    };
    const end = ev => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      cancelAnimationFrame(raf); ghost.remove(); clear(); srcs.forEach(x => x.classList.remove("drag-src"));
      S.active = false;
      if (ev.type === "pointerup" && tgt) o.drop(+key, +tgt.dataset.no);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  });
}
S.attach = attach;
window.DragSort = S;
})();
