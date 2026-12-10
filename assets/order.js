// รายการจัดลำดับรอบแบบกะทัดรัด (ทั้งสองฝั่งปนกันได้) — ใช้ร่วมกันระหว่าง checkin/ และ gifts/
// OrderList.html(guests) → HTML; ปุ่มใช้ data-edit / data-mv / data-no, ลากที่ .dh ของ .or
(() => {
document.head.insertAdjacentHTML("beforeend", `<style>
.ol-hint{font-size:13px;color:var(--mute,#6b5765);margin-top:10px}
.ol{display:flex;flex-direction:column;gap:6px;margin:10px auto 0;width:100%;max-width:760px}
.or{display:flex;align-items:center;gap:6px;min-height:52px;padding:4px 6px 4px 0;border-radius:12px;background:var(--sbg);border:1px solid var(--sline);border-left:4px solid var(--sc)}
.or.away{opacity:.7}
.or .dh{flex:none;width:40px;align-self:stretch;display:flex;align-items:center;justify-content:center;font-size:20px;color:var(--sc);border-radius:10px 0 0 10px}
.or .no{flex:none;font-family:Kanit,sans-serif;font-weight:600;font-size:15px;min-width:24px;text-align:center;color:var(--sc)}
.or .t{flex:1;min-width:0}
.or .m{display:flex;align-items:center;gap:4px;min-width:0}
.or .nm{flex:0 1 auto;min-width:0;font-size:14px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.or small{display:block;font-size:12px;color:var(--mute,#6b5765);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.or .b{flex:none;font:inherit;font-size:14px;width:34px;height:34px;padding:0;border-radius:9px;border:1px solid var(--sline);background:#fff;color:var(--sc);cursor:pointer}
.or .b:disabled{opacity:.3;cursor:default}
.or .m .b{width:28px;height:28px;font-size:12px;border-color:transparent;background:transparent}
/* มือถือ/จอสัมผัส: ปุ่มใหญ่พอให้นิ้วกด (≥44px) */
@media (pointer:coarse),(max-width:600px){
  .or{gap:4px}
  .or .dh{width:44px}
  .or .b{width:44px;height:44px}
  .or .m{min-height:44px}
  .or .m .b{width:44px;height:44px;font-size:14px}
}
</style>`);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const gifts = ms => ["แก้ว", "ผ้าแพร"].map(t => [t, ms.filter(g => g.gift === t).reduce((a, g) => a + g.gift_qty, 0)]).filter(([, n]) => n).map(([t, n]) => `${t} ${n}`);
function html(guests) {
  const rs = Rounds.all(guests);
  return `<p class="ol-hint">ลาก ⠿ เพื่อย้ายรอบ (สลับฝั่งเจ้าบ่าว/เจ้าสาวได้) · ▲ ▼ เลื่อนทีละช่อง · ✎ แก้ไขชื่อ</p><div class="ol">` +
    rs.map((r, i) => {
      const away = !r.all.some(g => g.arrived_at);
      const info = [`ฝั่ง${r.side}`, r.grp, ...gifts(r.all), away ? "ยังไม่มา" : ""].filter(Boolean).join(" · ");
      const k = r.all[0].id;
      return `<div class="or ${away ? "away" : ""}" data-s="${esc(r.side)}" data-no="${r.no}">
      <span class="dh" aria-label="ลากเพื่อย้ายรอบ ${r.no}">⠿</span><span class="no">${r.no}</span>
      <div class="t">${r.all.map(g => `<div class="m"><span class="nm">${esc(g.name.replace(/\s*\n\s*/g, " / "))}</span><button class="b" data-edit="${g.id}" data-key="e${g.id}" aria-label="แก้ไข">✎</button></div>`).join("")}<small>${esc(info)}</small></div>
      <button class="b" data-mv="-1" data-no="${r.no}" data-key="u${k}" ${i ? "" : "disabled"} aria-label="เลื่อนขึ้น">▲</button><button class="b" data-mv="1" data-no="${r.no}" data-key="d${k}" ${i < rs.length - 1 ? "" : "disabled"} aria-label="เลื่อนลง">▼</button>
    </div>`; }).join("") + `</div>`;
}
window.OrderList = { html };
})();
