/* ────────────────────────────────────────────────────────────────────────────
   Hình học của "Giấy của tôi": ảnh nền do người dùng tải lên + lưới ô mà họ đã
   căn cho khớp. Mọi toạ độ là TỈ LỆ theo bề rộng/cao của ảnh (0..1), nên thu
   nhỏ ảnh, phóng to màn hình hay in ra giấy đều không làm lệch ô.
   ──────────────────────────────────────────────────────────────────────────── */

export interface SheetGrid {
  cols: number;
  rows: number;
  /** khung từ góc trên-trái ô đầu tiên tới góc dưới-phải ô cuối cùng */
  x: number;
  y: number;
  w: number;
  h: number;
  /** khoảng hở giữa hai dòng, tính theo phần của một nhịp dòng (0 = liền nhau) */
  gap: number;
  /** độ lệch dọc riêng của từng dòng, cho giấy có dòng không đều */
  offsets: number[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const COLS_RANGE = [5, 40] as const;
export const ROWS_RANGE = [1, 60] as const;
export const MAX_GAP = 0.7;
export const MIN_BOX = 0.03;

export const DEFAULT_GRID: SheetGrid = { cols: 20, rows: 10, x: 0.1, y: 0.1, w: 0.8, h: 0.8, gap: 0, offsets: [] };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export const cellsPerSheet = (g: SheetGrid) => g.cols * g.rows;

/** Khung của cả dòng `r`. Dòng cuối không có khoảng hở phía dưới. */
export function rowRect(g: SheetGrid, r: number): Rect {
  const pitch = g.h / (g.rows - g.gap);
  return { x: g.x, y: g.y + r * pitch + (g.offsets[r] ?? 0), w: g.w, h: pitch * (1 - g.gap) };
}

export function cellRect(g: SheetGrid, r: number, c: number): Rect {
  const row = rowRect(g, r);
  const w = g.w / g.cols;
  return { x: g.x + c * w, y: row.y, w, h: row.h };
}

/**
 * Số tờ cần để hiện hết `used` ô. Ảnh nền không tự dài ra được như lưới
 * thường, nên bài dài hơn thì sang tờ mới — không bao giờ giấu chữ đã gõ.
 */
export function sheetCount(g: SheetGrid, used: number): number {
  return Math.max(1, Math.ceil(used / cellsPerSheet(g)));
}

export type Corner = "nw" | "ne" | "sw" | "se";

/** Kéo một góc khung; góc đối diện đứng yên. */
export function moveCorner(g: SheetGrid, corner: Corner, dx: number, dy: number): SheetGrid {
  let [x1, y1, x2, y2] = [g.x, g.y, g.x + g.w, g.y + g.h];
  if (corner.endsWith("w")) x1 = clamp(x1 + dx, 0, x2 - MIN_BOX);
  else x2 = clamp(x2 + dx, x1 + MIN_BOX, 1);
  if (corner.startsWith("n")) y1 = clamp(y1 + dy, 0, y2 - MIN_BOX);
  else y2 = clamp(y2 + dy, y1 + MIN_BOX, 1);
  return { ...g, x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

export function moveBox(g: SheetGrid, dx: number, dy: number): SheetGrid {
  return { ...g, x: clamp(g.x + dx, 0, 1 - g.w), y: clamp(g.y + dy, 0, 1 - g.h) };
}

/** Các dòng từ `a` tới `b`, kể cả hai đầu, theo chiều nào cũng được. */
export function rowRange(a: number, b: number): number[] {
  const lo = Math.min(a, b);
  return Array.from({ length: Math.abs(a - b) + 1 }, (_, i) => lo + i);
}

/** Dời các dòng trong `rows` cùng một đoạn; cả nhóm dừng lại khi một dòng chạm mép ảnh. */
export function nudgeRows(g: SheetGrid, rows: ReadonlySet<number>, dy: number): SheetGrid {
  const boxes = [...rows].map((r) => rowRect(g, r));
  if (boxes.length === 0) return g;
  const up = Math.min(0, -Math.min(...boxes.map((b) => b.y)));
  const down = Math.max(0, 1 - Math.max(...boxes.map((b) => b.y + b.h)));
  const d = clamp(dy, up, down);
  return { ...g, offsets: Array.from({ length: g.rows }, (_, i) => (g.offsets[i] ?? 0) + (rows.has(i) ? d : 0)) };
}

export function resetRows(g: SheetGrid, rows: ReadonlySet<number>): SheetGrid {
  return { ...g, offsets: Array.from({ length: g.rows }, (_, i) => (rows.has(i) ? 0 : (g.offsets[i] ?? 0))) };
}

/** Đọc lại lưới đã lưu; thiếu hoặc hỏng thì trả null thay vì vẽ ô sai chỗ. */
export function parseGrid(v: unknown): SheetGrid | null {
  if (typeof v !== "object" || v === null) return null;
  const g = v as Record<string, unknown>;
  const keys = ["cols", "rows", "x", "y", "w", "h", "gap"] as const;
  if (!keys.every((k) => Number.isFinite(g[k]))) return null;
  const n = g as Record<(typeof keys)[number], number>;
  const inRange = (value: number, [lo, hi]: readonly [number, number]) => Number.isInteger(value) && value >= lo && value <= hi;
  if (!inRange(n.cols, COLS_RANGE) || !inRange(n.rows, ROWS_RANGE)) return null;
  if (n.w <= 0 || n.h <= 0 || n.gap < 0 || n.gap > MAX_GAP) return null;
  const raw = Array.isArray(g.offsets) ? g.offsets : [];
  const offsets = Array.from({ length: n.rows }, (_, i) => (Number.isFinite(raw[i]) ? (raw[i] as number) : 0));
  return { cols: n.cols, rows: n.rows, x: n.x, y: n.y, w: n.w, h: n.h, gap: n.gap, offsets };
}
