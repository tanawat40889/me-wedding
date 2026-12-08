// ใช้ร่วมกันระหว่างหน้า seats/ (เจ้าหน้าที่) และ find/ (แขก) — ให้ผังตรงกันเสมอ
(() => {
// ลำดับฝั่งในรายการ (เจ้าสาวก่อน)
const SIDES = ["เจ้าสาว", "เจ้าบ่าว"];
// ตำแหน่งบนผัง มองจากที่นั่งไปทางเวที: [ซ้าย, ขวา] — ฝั่งเจ้าบ่าวคนเยอะกว่าจึงอยู่ซ้ายที่มีเก้าอี้มากกว่า · สลับฝั่งได้ที่นี่ (ต้องปรับจำนวนเก้าอี้ใน "ตั้งค่าเก้าอี้" ให้ตรงด้วย)
const AREAS = ["เจ้าบ่าว", "เจ้าสาว"];
const isLeft = a => a === AREAS[0];
// จัดที่นั่งอัตโนมัติตามลำดับในชีต: แถวหน้าสุด (ติดเวที) ก่อน, ในแถวเริ่มจากเก้าอี้ติดทางเดินกลาง
// รายการที่มาหลายคนนั่งติดกันในแถวเดียว — ใส่ช่องว่างแรกที่พอ (รายการหลังๆ เติมช่องว่างแถวหน้าได้)
// ถ้าฝั่งไหนเก้าอี้ไม่พอ คนที่เหลือจะไปนั่งอีกฝั่ง โดยเริ่มแถวใหม่ต่อจากญาติฝั่งนั้น
// คนที่จัดเอง (pin_area/pin_row/pin_off) ลงก่อน แล้วคนที่จัดอัตโนมัติเติมรอบๆ; pin_area = "tray" = เอาออกจากเก้าอี้
const SKIP = "ไม่ต้องขึ้น";
const TRAY = "tray";
const ICON = { "เจ้าสาว": "👰", "เจ้าบ่าว": "🤵" };
const other = s => s === SIDES[0] ? SIDES[1] : SIDES[0];
const isInt = v => Number.isInteger(v);
const free = (row, off, k) => { for (let i = off; i < off + k; i++) if (row[i]) return false; return true; };
const mark = (row, off, k, id) => { for (let i = off; i < off + k; i++) row[i] = id; };

function fill(layout, area, list, start = 0) {
  const { rows, cols } = layout[area.side], left = [];
  for (const g of list) {
    const k = g.seats || 1;
    let r = start;
    if (k <= cols) {
      let off = -1;
      for (; r < rows; r++) {
        for (let o = 0; o + k <= cols; o++) if (free(area.occ[r], o, k)) { off = o; break; }
        if (off >= 0) break;
      }
      if (off >= 0) { area.parts.push({ g, area: area.side, r, off, n: k, manual: false }); mark(area.occ[r], off, k, g.id); continue; }
    } else {  // มากกว่า 1 แถว: ใช้แถวว่างที่ติดกัน
      const need = Math.ceil(k / cols);
      while (r + need <= rows && area.occ.slice(r, r + need).some(row => row.some(Boolean))) r++;
      if (r + need <= rows) {
        for (let x = 0, rest = k; x < need; x++, rest -= cols) {
          const n = Math.min(cols, rest);
          area.parts.push({ g, area: area.side, r: r + x, off: 0, n, manual: false }); mark(area.occ[r + x], 0, n, g.id);
        }
        continue;
      }
    }
    left.push(g);
  }
  return left;
}
function placeAll(guests, layout) {
  const A = {};
  for (const s of AREAS) {
    const { rows, cols } = layout[s];
    A[s] = { side: s, rows, cols, occ: Array.from({ length: rows }, () => Array(cols).fill(0)), used: [], parts: [] };
  }
  // คนที่ "ไม่ต้องขึ้น" (คอลัมน์กลุ่มที่ขึ้น) ไม่ต้องมีที่นั่งในผังรับไหว้
  const act = guests.filter(g => g.grp !== SKIP).sort((a, b) => SIDES.indexOf(a.side) - SIDES.indexOf(b.side) || a.seq - b.seq);
  const tray = act.filter(g => g.pin_area === TRAY), bad = [], pinned = new Set();
  for (const g of act) {
    if (!AREAS.includes(g.pin_area)) continue;
    const a = A[g.pin_area], k = g.seats || 1, r = g.pin_row, o = g.pin_off;
    if (a && isInt(r) && isInt(o) && r >= 0 && r < a.rows && o >= 0 && k <= a.cols && o + k <= a.cols && free(a.occ[r], o, k)) {
      mark(a.occ[r], o, k, g.id); a.parts.push({ g, area: a.side, r, off: o, n: k, manual: true }); pinned.add(g.id);
    } else bad.push(g.id);
  }
  const lists = Object.fromEntries(SIDES.map(s => [s, act.filter(g => g.side === s && g.pin_area !== TRAY && !pinned.has(g.id))]));
  const left = Object.fromEntries(SIDES.map(s => [s, fill(layout, A[s], lists[s])]));
  // คนที่ย้ายไปอีกฝั่ง เริ่มแถวใหม่ ไม่นั่งปนแถวเดียวกับญาติอีกฝั่ง
  const over = SIDES.flatMap(s => {
    if (!left[s].length) return [];
    const a = A[other(s)], last = a.occ.reduce((m, row, i) => row.some(Boolean) ? i : m, -1);
    return fill(layout, a, left[s], last + 1);
  });
  const where = new Map();
  for (const s of AREAS) {
    A[s].used = A[s].occ.map(row => row.filter(Boolean).length);
    A[s].parts.sort((p, q) => p.r - q.r || p.off - q.off);
    for (const p of A[s].parts) { if (!where.has(p.g.id)) where.set(p.g.id, []); where.get(p.g.id).push(p); }
  }
  return { A, over, tray, bad, where };
}
// เก้าอี้ว่างในแถว (offset นับจากทางเดินกลาง)
const freeOffs = (P, area, r) => (P.A[area]?.occ[r] || []).reduce((a, id, i) => (id || a.push(i), a), []);
const isPinned = g => !!g && (AREAS.includes(g.pin_area) || g.pin_area === TRAY);
// ตรวจว่าจัด g ลงที่ (area, r, off) ได้ไหม — ทับคนที่จัดอัตโนมัติได้ (เขาจะขยับหลบ) แต่ห้ามทับคนที่จัดเอง
function canPin(P, layout, g, area, r, off) {
  const L = layout?.[area], k = g.seats || 1;
  if (!L || !isInt(r) || r < 0 || r >= L.rows) return { ok: false, msg: "ตำแหน่งนี้ไม่มีเก้าอี้" };
  if (k > L.cols) return { ok: false, msg: `รายการนี้มี ${k} คน เกินเก้าอี้ต่อแถว จัดเองไม่ได้` };
  off = Math.max(0, Math.min(off | 0, L.cols - k));
  const clash = (P.A[area]?.parts || []).some(p => p.manual && p.g.id !== g.id && p.r === r && p.off < off + k && off < p.off + p.n);
  return clash ? { ok: false, msg: "ที่ตรงนี้มีคนจัดไว้แล้ว" } : { ok: true, off };
}
const posOf = (P, g) => (P.where.get(g.id) || []);
const posStr = ps => ps.map(p => `แถว ${p.r + 1} · ที่ ${p.off + 1}${p.n > 1 ? "–" + (p.off + p.n) : ""}`).join(", ");
const areaName = a => `ฝั่ง${isLeft(a) ? "ซ้าย" : "ขวา"} (ฝั่ง${a})`;
// คอลัมน์บนจอ: ฝั่งซ้าย ทางเดินอยู่ทางขวา จึงนับจากขวา
const colStart = (side, cols, off, n) => isLeft(side) ? cols - off - n + 1 : off + 1;

window.Seating = { SIDES, AREAS, isLeft, SKIP, TRAY, ICON, other, placeAll, posOf, posStr, areaName, colStart, canPin, freeOffs, isPinned };
})();
