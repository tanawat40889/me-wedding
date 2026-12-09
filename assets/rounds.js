// ลำดับรอบรับไหว้ (ใช้ร่วมกันระหว่าง gifts/ และ checkin/) — เลขรอบคงที่ ไม่เปลี่ยนตามว่าใครมาแล้ว
(() => {
const ORDER = ["เจ้าสาว", "เจ้าบ่าว"];  // เจ้าสาวขึ้นเวทีก่อน
const SKIP = "ไม่ต้องขึ้น";
// ขึ้นก่อนทุกรอบ ตามลำดับนี้: ปู่ย่าเจ้าสาว → พ่อแม่เจ้าสาว → พ่อแม่เจ้าบ่าว แล้วค่อยไล่ฝั่งเจ้าสาว ตามด้วยฝั่งเจ้าบ่าว
const FIRST = ["เจ้าสาว|1", "เจ้าสาว|2", "เจ้าบ่าว|1"];
const rank = r => { const i = FIRST.indexOf(r.side + "|" + r.first); return i < 0 ? FIRST.length : i; };
// รอบ = กลุ่มที่ขึ้นเวทีด้วยกัน (คอลัมน์ "กลุ่มที่ขึ้น" ในชีต) ถ้าไม่มีกลุ่ม = 1 รายการ 1 รอบ
// คืนทุกรอบ (รวมคนที่ยังไม่มา) พร้อม no = เลขรอบคงที่
function all(guests) {
  const map = new Map();
  for (const g of guests) {
    if (g.grp === SKIP) continue;
    const key = g.side + "|" + (g.grp || "#" + g.seq);
    if (!map.has(key)) map.set(key, { side: g.side, grp: g.grp, all: [] });
    map.get(key).all.push(g);
  }
  // ถ้าเคยจัดลำดับเอง (ord) ใช้ ord ก่อน ที่เหลือ (เพิ่มใหม่) ต่อท้ายตามลำดับปกติ
  return [...map.values()]
    .map(r => ({ ...r, first: Math.min(...r.all.map(g => g.seq)), ord: Math.min(...r.all.map(g => g.ord ?? Infinity)) }))
    .sort((a, b) => rank(a) - rank(b) || ORDER.indexOf(a.side) - ORDER.indexOf(b.side) || a.first - b.first)
    .map((r, i) => ({ ...r, def: i }))
    .sort((a, b) => a.ord - b.ord || a.def - b.def)
    .map((r, i) => ({ ...r, no: i + 1, all: r.all.sort((x, y) => x.seq - y.seq) }));
}
// ย้ายรอบที่ no ขึ้น (-1) / ลง (+1) — sameSide: ข้ามรอบของอีกฝั่ง
// คืน id ทั้งหมดตามลำดับใหม่ (ส่งให้ guests_reorder) หรือ null ถ้าย้ายไม่ได้
function move(guests, no, dir, sameSide = false) {
  const rs = all(guests), i = rs.findIndex(r => r.no === no);
  if (i < 0) return null;
  let j = i + dir;
  while (sameSide && rs[j] && rs[j].side !== rs[i].side) j += dir;
  if (!rs[j]) return null;
  const [r] = rs.splice(i, 1); rs.splice(j, 0, r);
  const ids = rs.flatMap(r => r.all.map(g => g.id));
  ids.forEach((id, k) => { const g = guests.find(x => x.id === id); if (g) g.ord = k + 1; });
  return ids;
}
// id ของ guest → เลขรอบ
const noOf = guests => new Map(all(guests).flatMap(r => r.all.map(g => [g.id, r.no])));
window.Rounds = { ORDER, SKIP, all, noOf, move };
})();
