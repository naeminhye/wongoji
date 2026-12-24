import type { RuleExample } from "../data/rules";
import { layoutWongoji, type WongojiCell } from "./wongojiLayout";

interface Strip {
  cols: number;
  rows: (WongojiCell | undefined)[][];
}

/** ô viết tay (ví dụ sai, hoặc trường hợp ở mép dòng) → cùng kiểu ô với layoutWongoji */
function handCell(t: string): WongojiCell | undefined {
  if (t === "") return undefined;
  const kind = /^[“‘(]$/.test(t) ? "quote-open" : /^[”’)]$/.test(t) ? "quote-close" : "char";
  return { t, kind, narrow: /^[0-9a-z.,]{2,}$|^[0-9a-z]$/.test(t), tight: t === ".”", start: 0 };
}

export function buildStrip(ex: RuleExample): Strip {
  if (ex.rows) {
    const rows = ex.rows.map((line) => {
      const [body, side] = line.split("»");
      const cells = body.split("|").map(handCell);
      const last = cells[cells.length - 1];
      if (side && last) last.side = side;
      return cells;
    });
    return { cols: rows[0].length, rows };
  }
  const text = ex.text ?? "";
  if (ex.cols) {
    const cols = ex.cols;
    const L = layoutWongoji(text, cols);
    return { cols, rows: Array.from({ length: L.rowsUsed }, (_, r) => Array.from({ length: cols }, (_, c) => L.cells.get(r * cols + c))) };
  }
  // mẩu ngắn: xếp trên một dòng rất dài rồi bỏ ô thụt đầu dòng
  const L = layoutWongoji(text, 100);
  const cols = L.endPos - 1;
  return { cols, rows: [Array.from({ length: cols }, (_, c) => L.cells.get(c + 1))] };
}
