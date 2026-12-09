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
  return [...map.values()]
    .map(r => ({ ...r, first: Math.min(...r.all.map(g => g.seq)) }))
    .sort((a, b) => rank(a) - rank(b) || ORDER.indexOf(a.side) - ORDER.indexOf(b.side) || a.first - b.first)
    .map((r, i) => ({ ...r, no: i + 1 }));
}
// id ของ guest → เลขรอบ
const noOf = guests => new Map(all(guests).flatMap(r => r.all.map(g => [g.id, r.no])));
window.Rounds = { ORDER, SKIP, all, noOf };
})();
