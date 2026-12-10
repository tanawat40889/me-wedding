// แก้ไขรายชื่อ (ใช้ร่วมกันระหว่าง checkin/ และ gifts/)
// GuestEdit.open(g, rpc, onSaved) — บันทึกผ่าน guest_update
(() => {
const css = `
.ge{margin:auto;border:0;border-radius:18px;padding:0;width:min(94vw,480px);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;box-shadow:0 12px 40px rgba(74,59,69,.3);color:#4a3b45;font-family:Prompt,system-ui,sans-serif}
.ge::backdrop{background:rgba(74,59,69,.35)}
.ge form{display:flex;flex-direction:column;gap:12px;padding:20px}
.ge h3{font-family:Kanit,sans-serif;font-weight:600;font-size:19px;margin:0}
.ge label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#6b5765}
.ge input,.ge textarea,.ge select{font:inherit;font-size:16px;padding:10px 12px;border:1px solid #f0d9e2;border-radius:10px;color:#4a3b45;background:#fff}
.ge textarea{resize:vertical;min-height:64px}
.ge .r{display:grid;grid-template-columns:1fr 100px;gap:10px}
.ge .hint{font-size:12px;color:#6b5765}
.ge .btns{display:flex;gap:10px;justify-content:flex-end;position:sticky;bottom:0;background:#fff;padding:10px 0 2px;margin-top:0}
.ge .err{margin:0;font-size:14px;color:#b3261e}
.ge h3:focus{outline:none}
.ge .btns button{font:inherit;font-weight:600;font-size:15px;min-height:44px;padding:10px 18px;border-radius:10px;cursor:pointer;border:1px solid #f0d9e2;background:#fff;color:#4a3b45}
.ge .btns .ok{border:0;background:#ad4568;color:#fff}
.ge .btns button:disabled{opacity:.5}`;
document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
document.body.insertAdjacentHTML("beforeend", `
<dialog class="ge" id="ge"><form method="dialog">
  <h3 tabindex="-1">แก้ไขรายชื่อ</h3>
  <label>ชื่อ<textarea name="name" rows="2" required></textarea><span class="hint">หลายคน: ขึ้นบรรทัดใหม่ หรือคั่นด้วย "และ"</span></label>
  <label>ชื่อเรียก (เช่น เหล่าซาเจ๊ก)<input name="nick" autocomplete="off"></label>
  <label>ความสัมพันธ์<input name="rel" autocomplete="off"></label>
  <div class="r"><label>ของรับไหว้<select name="gift"><option value="">ไม่มี</option><option>แก้ว</option><option>ผ้าแพร</option></select></label>
    <label>จำนวน<input name="qty" type="number" min="0" max="20" inputmode="numeric"></label></div>
  <label>หมายเหตุ<input name="note" autocomplete="off"></label>
  <p class="err" role="alert" hidden></p>
  <div class="btns"><button type="button" value="x" class="no">ยกเลิก</button><button class="ok">บันทึก</button></div>
</form></dialog>`);
// แยกชื่อในรายการเป็นรายคน: ขึ้นบรรทัดใหม่, คอมมา, "และ" หรือ "ปู่ผวน ย่าพงษ์" (คำเรียกญาตินำหน้าทุกคำ)
const KIN = /^(ปู่|ย่า|ตา|ยาย|ลุง|ป้า|น้า|อา|พ่อ|แม่|พี่|น้อง)/;
const names = s => s.split(/\n|,|\s*และ\s*/).map(x => x.trim()).filter(Boolean)
  .flatMap(x => { const t = x.split(/\s+/); return !x.includes("คุณ") && t.length > 1 && t.every(w => KIN.test(w)) ? t : [x]; });
const d = document.getElementById("ge"), f = d.querySelector("form"), err = d.querySelector(".err");
let cur = null;
const showErr = t => { err.textContent = t; err.hidden = !t; };
d.querySelector(".no").onclick = () => d.close();
d.addEventListener("close", () => showErr(""));
f.onsubmit = async e => {
  e.preventDefault();
  const { rpc, done } = cur, g = { ...cur.g }, ok = f.querySelector(".ok");
  const name = f.name.value.trim(), nick = f.nick.value.trim(), rel = f.rel.value.trim();
  if (!name) { showErr("กรุณาใส่ชื่อ"); f.name.focus(); return; }
  showErr(""); ok.disabled = true;
  try {
    const r = await rpc("guest_update", { p_id: g.id, p_name: name, p_relation: nick ? `${nick} · ${rel}` : rel,
      p_note: f.note.value, p_gift: f.gift.value, p_qty: +f.qty.value || 0 });
    Object.assign(g, r);
    // เอาคนออก → ลดเก้าอี้ตามจำนวนชื่อ (และตัดคนที่เช็คชื่อไว้เกินจำนวน)
    const was = names(cur.name).length, n = names(g.name).length;
    if (n < was && (g.seats || 1) > n) {
      Object.assign(g, await rpc("guest_seats", { p_id: g.id, p_n: n }));
      if (g.present?.some(i => i >= n)) Object.assign(g, await rpc("guest_mark", { p_id: g.id, p_present: g.present.filter(i => i < n) }));
    }
    d.close(); done?.(g);
  } catch {
    // ปิดหน้าต่างไปแล้วระหว่างบันทึก → แจ้งด้วย toast แทน (ไม่งั้นข้อความหายไปกับหน้าต่าง)
    if (d.open) showErr("บันทึกไม่สำเร็จ ลองอีกครั้ง"); else window.UI?.toast?.("บันทึกไม่สำเร็จ ลองอีกครั้ง");
  }
  ok.disabled = false;
};
function open(g, rpc, done) {
  cur = { g, rpc, done, name: g.name };
  const rel = g.relation || "", i = rel.indexOf(" · ");
  f.name.value = g.name; f.nick.value = i < 0 ? "" : rel.slice(0, i); f.rel.value = i < 0 ? rel : rel.slice(i + 3);
  f.gift.value = g.gift || ""; f.qty.value = g.gift_qty ?? 1; f.note.value = g.note || "";
  showErr("");
  const touch = matchMedia("(pointer:coarse)").matches, h3 = d.querySelector("h3");
  h3.autofocus = touch;  // มือถือ: ไม่เด้งคีย์บอร์ดทับฟอร์ม
  d.showModal(); if (touch) h3.focus(); else f.name.focus();
}
window.GuestEdit = { open, names };
})();
