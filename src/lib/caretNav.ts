/* ────────────────────────────────────────────────────────────────────────────
   Quy đổi qua lại giữa vị trí trong chuỗi gốc (src) và ô trên lưới (pos), cùng
   phép di chuyển con trỏ theo LƯỚI. Textarea ẩn không biết gì về lưới — nếu để
   trình duyệt tự xử lý ↑/↓ thì con trỏ nhảy theo dòng của textarea chứ không
   phải dòng 원고지. Hàm thuần, không đụng DOM.
   ──────────────────────────────────────────────────────────────────────────── */
import type { WongojiLayout } from "./wongojiLayout";

/** Ô mà con trỏ đứng ở vị trí `src` sẽ hiện ra. */
export function posAtSrc(L: WongojiLayout, src: number): number {
  return L.caretMap.find((e) => e.src >= src)?.pos ?? L.endPos;
}

/**
 * Vị trí trong chuỗi ứng với ô `pos`. Bấm vào khoảng trống sau chữ cuối của
 * một dòng → cuối dòng đó; bấm vào ô thụt đầu dòng → chữ đầu tiên của dòng.
 */
export function srcAtPos(L: WongojiLayout, pos: number): number {
  const row = Math.floor(pos / L.cols);
  let before: number | null = null;
  let firstOnRow: number | null = null;
  let lastAbove = 0;
  for (const e of L.caretMap) {
    const r = Math.floor(e.pos / L.cols);
    if (r < row) lastAbove = e.src;
    if (r !== row) continue;
    firstOnRow ??= e.src;
    if (e.pos <= pos) before = e.src;
  }
  return before ?? firstOnRow ?? lastAbove;
}

/** Lên/xuống `delta` dòng, giữ cột `goalCol`; vượt mép thì về đầu/cuối bài. */
export function moveByRow(L: WongojiLayout, src: number, delta: number, goalCol: number): number {
  const target = Math.floor(posAtSrc(L, src) / L.cols) + delta;
  if (target < 0) return 0;
  if (target > Math.floor(L.endPos / L.cols)) return L.caretMap[L.caretMap.length - 1].src;
  return srcAtPos(L, target * L.cols + goalCol);
}

/** Đầu dòng / cuối dòng trên lưới (Home / End). */
export function rowEdge(L: WongojiLayout, src: number, edge: "start" | "end"): number {
  const start = Math.floor(posAtSrc(L, src) / L.cols) * L.cols;
  return srcAtPos(L, edge === "start" ? start : start + L.cols - 1);
}

/** Các ô cần tô khi đang chọn đoạn [from, to) — gồm cả ô dấu cách. */
export function selectedCells(L: WongojiLayout, from: number, to: number): Set<number> {
  const out = new Set<number>();
  if (to <= from) return out;
  for (let i = 0; i < L.caretMap.length - 1; i++) {
    const cur = L.caretMap[i];
    const next = L.caretMap[i + 1];
    if (cur.src < from || cur.src >= to) continue;
    // qua dòng mới (Enter, ngoặc bị đẩy xuống): phần đuôi dòng chỉ tô 1 ô
    const sameRun = next.pos - cur.pos <= 2;
    const end = sameRun ? next.pos : cur.pos + 1;
    for (let p = cur.pos; p < end; p++) out.add(p);
  }
  return out;
}
