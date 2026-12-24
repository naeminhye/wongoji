import type { CSSProperties } from "react";
import type { RuleExample } from "../data/rules";
import { buildStrip } from "../lib/ruleStrip";
import { glyphScale } from "../lib/wongojiLayout";
import CellGlyph from "./CellGlyph";
import Icon from "./Icon";

/** Một ví dụ vẽ trên ô 원고지. Cỡ ô = 1em, tự co theo bề rộng khung (xem .wg-ex). */
export default function RuleStrip({ example }: { example: RuleExample }) {
  const { cols, rows } = buildStrip(example);
  const mark = new Set(example.mark);
  const wrong = example.verdict === "wrong";
  const spoken = example.text ?? rows.map((r) => r.map((c) => (c ? c.t + (c.side ?? "") : " ")).join("")).join(" / ");
  return (
    <figure className={`wg-ex ${wrong ? "wrong" : ""}`} style={{ "--cols": cols } as CSSProperties}>
      {(example.verdict || example.caption) && (
        <figcaption>
          {example.verdict && <Icon name={wrong ? "close" : "check"} />}
          {example.verdict ? (wrong ? "Sai" : "Đúng") : example.caption}
        </figcaption>
      )}
      <div className="wg-ex-grid" role="img" aria-label={spoken} lang="ko">
        {rows.map((row, r) => (
          <div key={r}>
            {row.map((cell, c) => (
              <span key={c} className={mark.has(r * cols + c) ? "mark" : undefined}>
                <CellGlyph cell={cell && { ...cell, side: undefined }} fontSize={`${glyphScale(cell)}em`} />
                {cell?.side && <i>{cell.side}</i>}
              </span>
            ))}
          </div>
        ))}
      </div>
    </figure>
  );
}
