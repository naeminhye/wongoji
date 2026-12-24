import type { ProofRule } from "../data/rules";

const CELL = 20;
const TOP = 22;
const ROW_STEP = 32;

/** Vài ô 원고지 vẽ bằng SVG, kèm nét sửa bài đè lên trên (nếu có). */
export default function ProofMark({ rows, ink, insert, label }: { rows: string[]; ink?: string; insert?: ProofRule["insert"]; label: string }) {
  const lines = rows.map((r) => r.split("|"));
  const cols = Math.max(...lines.map((l) => l.length));
  const w = cols * CELL + 24;
  const h = TOP + (lines.length - 1) * ROW_STEP + CELL + 10;
  return (
    <svg className="wg-proof-svg" viewBox={`-8 0 ${w} ${h}`} style={{ maxWidth: w * 1.45 }} role="img" aria-label={label} lang="ko">
      {lines.map((line, r) =>
        Array.from({ length: cols }, (_, c) => (
          <g key={`${r}-${c}`}>
            <rect x={c * CELL} y={TOP + r * ROW_STEP} width={CELL} height={CELL} />
            <text x={c * CELL + CELL / 2} y={TOP + r * ROW_STEP + 14.5}>
              {line[c]}
            </text>
          </g>
        )),
      )}
      {ink && <path d={ink} />}
      {insert && (
        <text className="ink" x={insert.x} y={insert.y}>
          {insert.text}
        </text>
      )}
    </svg>
  );
}
