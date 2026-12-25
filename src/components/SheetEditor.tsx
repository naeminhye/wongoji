import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import {
  COLS_RANGE,
  MAX_GAP,
  ROWS_RANGE,
  cellsPerSheet,
  moveBox,
  moveCorner,
  nudgeRows,
  resetRows,
  rowRange,
  rowRect,
  type Corner,
  type SheetGrid,
} from "../lib/sheetGrid";
import SheetGuides from "./SheetGuides";
import Switch from "./Switch";

export interface SheetEditorProps {
  url: string;
  /** cỡ ảnh gốc (px) */
  width: number;
  height: number;
  initialName: string;
  initialGrid: SheetGrid;
  saving: boolean;
  onSave: (name: string, grid: SheetGrid) => void;
  onCancel: () => void;
}

const CORNERS: { id: Corner; label: string }[] = [
  { id: "nw", label: "Góc trên bên trái" },
  { id: "ne", label: "Góc trên bên phải" },
  { id: "sw", label: "Góc dưới bên trái" },
  { id: "se", label: "Góc dưới bên phải" },
];

/** kéo gì: một góc, cả khung, hay các dòng đang chọn */
type Part = Corner | "box" | "rows";

/** Ô số cho phép xoá trống khi đang gõ; chỉ báo ra ngoài khi giá trị hợp lệ. */
function NumberField({ label, value, range, onChange }: { label: string; value: number; range: readonly [number, number]; onChange: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [min, max] = range;
  return (
    <label className="wg-field">
      <span>{label}</span>
      <input
        className="wg-input"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft ?? value}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = Number(e.target.value);
          if (Number.isInteger(n) && n >= min && n <= max) onChange(n);
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  );
}

/** Căn lưới ô cho khớp ảnh: căn cả khung trước, rồi chọn một hay nhiều dòng còn lệch để dời riêng. */
export default function SheetEditor({ url, width, height, initialName, initialGrid, saving, onSave, onCancel }: SheetEditorProps) {
  const [name, setName] = useState(initialName);
  const [grid, setGrid] = useState(initialGrid);
  const [zoom, setZoom] = useState(false);
  const [guides, setGuides] = useState(true);
  const [byRow, setByRow] = useState(false);
  const [selection, setSelection] = useState<Set<number>>(new Set());
  const stageRef = useRef<HTMLDivElement>(null);
  /** dòng bấm gần nhất — đầu cố định khi giữ Shift để chọn một dải */
  const anchor = useRef(0);
  const drag = useRef<{ x: number; y: number; from: SheetGrid; part: Part; rows: Set<number>; collapseTo: number | null } | null>(null);

  // giảm số dòng thì các dòng không còn nữa tự rơi khỏi vùng chọn
  const picked = new Set([...selection].filter((r) => r < grid.rows));

  const apply = (g: SheetGrid, part: Part, rows: Set<number>, dx: number, dy: number) =>
    part === "rows" ? nudgeRows(g, rows, dy) : part === "box" ? moveBox(g, dx, dy) : moveCorner(g, part, dx, dy);

  const toggleRow = (r: number, e: MouseEvent) => {
    if (e.shiftKey) {
      setSelection(new Set([...picked, ...rowRange(anchor.current, r)]));
      return;
    }
    anchor.current = r;
    const next = new Set(picked);
    if (!next.delete(r)) next.add(r);
    setSelection(next);
  };

  const startDrag = (e: PointerEvent<HTMLElement>, part: Part, rows = picked, collapseTo: number | null = null) => {
    e.currentTarget.focus({ preventScroll: true }); // Safari không tự focus nút khi bấm
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, from: grid, part, rows, collapseTo };
  };

  const onRowDown = (e: PointerEvent<HTMLElement>, r: number) => {
    if (e.button !== 0) return;
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      toggleRow(r, e);
      return;
    }
    anchor.current = r;
    // bấm vào dòng đã chọn: có thể là để kéo cả nhóm, nên chỉ bỏ nhóm nếu thả ra mà không kéo
    const rows = picked.has(r) ? picked : new Set([r]);
    if (rows !== picked) setSelection(rows);
    startDrag(e, "rows", rows, rows.size > 1 ? r : null);
  };

  const dragProps = (part: Part) => ({
    onPointerMove: (e: PointerEvent) => {
      const d = drag.current;
      const box = stageRef.current?.getBoundingClientRect();
      if (!d || !box) return;
      if (Math.abs(e.clientY - d.y) > 2) d.collapseTo = null;
      setGrid(apply(d.from, d.part, d.rows, (e.clientX - d.x) / box.width, (e.clientY - d.y) / box.height));
    },
    onPointerUp: () => {
      const collapseTo = drag.current?.collapseTo ?? null;
      if (collapseTo !== null) setSelection(new Set([collapseTo]));
      drag.current = null;
    },
    onPointerCancel: () => {
      drag.current = null;
    },
    // căn chính xác từng pixel của ảnh bằng phím mũi tên
    onKeyDown: (e: KeyboardEvent) => {
      const step = e.shiftKey ? 10 : 1;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      if (!dx && !dy) return;
      e.preventDefault();
      setGrid((g) => apply(g, part, picked, dx / width, dy / height));
    },
  });

  const grab = (part: Part) => ({
    ...dragProps(part),
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button === 0) startDrag(e, part);
    },
  });

  const rowNumbers = Array.from({ length: grid.rows }, (_, r) => r);
  const firstPicked = picked.size > 0 ? Math.min(...picked) : null;
  const isMoved = (r: number) => (grid.offsets[r] ?? 0) !== 0;
  const pickedMoved = [...picked].some(isMoved);

  return (
    <div className="wg-sheet-editor">
      <div className="wg-sheet-view">
        <div className="wg-sheet-bar">
          <Switch label="Hiện khung ô" checked={guides} onChange={setGuides} />
          <Switch label="Phóng to" checked={zoom} onChange={setZoom} />
        </div>
        <div className="wg-sheet-scroll">
          <div
            className="wg-sheet-stage"
            ref={stageRef}
            // mặc định thấy trọn tờ giấy, để cả bốn góc luôn trong tầm kéo
            style={{ width: zoom ? "220%" : `min(100%, calc((var(--view-h) - 24px) * ${width / height}))`, aspectRatio: `${width} / ${height}` }}>
            <img src={url} alt="Ảnh giấy đang căn" draggable={false} />
            {/* tắt khung là để nhìn ảnh gốc, nên giấu luôn các tay nắm che trên đó */}
            {guides && <SheetGuides grid={grid} picked={byRow ? picked : undefined} />}
            {guides && !byRow && (
              <>
                <div
                  className="wg-sheet-box"
                  role="button"
                  tabIndex={0}
                  aria-label="Khung ô: kéo hoặc dùng phím mũi tên để dời"
                  style={{ left: `${grid.x * 100}%`, top: `${grid.y * 100}%`, width: `${grid.w * 100}%`, height: `${grid.h * 100}%` }}
                  {...grab("box")}
                />
                {CORNERS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    className="wg-sheet-handle"
                    aria-label={`${label}: kéo hoặc dùng phím mũi tên`}
                    style={{
                      left: `${(id.endsWith("w") ? grid.x : grid.x + grid.w) * 100}%`,
                      top: `${(id.startsWith("n") ? grid.y : grid.y + grid.h) * 100}%`,
                      cursor: id === "nw" || id === "se" ? "nwse-resize" : "nesw-resize",
                    }}
                    {...grab(id)}
                  />
                ))}
              </>
            )}
            {guides &&
              byRow &&
              rowNumbers.map((r) => {
                const b = rowRect(grid, r);
                return (
                  <div
                    key={r}
                    className="wg-sheet-line"
                    // bàn phím chọn dòng bằng dãy số bên cạnh; ở đây chỉ nhận focus khi bấm
                    tabIndex={-1}
                    style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
                    {...dragProps("rows")}
                    onPointerDown={(e) => onRowDown(e, r)}
                  />
                );
              })}
          </div>
        </div>
      </div>

      <div className="wg-sheet-controls">
        <label className="wg-field">
          <span>Tên giấy</span>
          <input className="wg-input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="wg-sheet-pair">
          <NumberField label="Số cột" value={grid.cols} range={COLS_RANGE} onChange={(cols) => setGrid((g) => ({ ...g, cols }))} />
          <NumberField label="Số dòng" value={grid.rows} range={ROWS_RANGE} onChange={(rows) => setGrid((g) => ({ ...g, rows }))} />
        </div>

        <div className="wg-segment" role="group" aria-label="Phần cần căn">
          <button type="button" aria-pressed={!byRow} onClick={() => setByRow(false)}>
            Cả khung
          </button>
          <button type="button" aria-pressed={byRow} onClick={() => setByRow(true)}>
            Từng dòng
          </button>
        </div>

        {!guides ? (
          <p className="wg-hint">Đang xem ảnh gốc. Bật Hiện khung ô để căn tiếp.</p>
        ) : !byRow ? (
          <>
            <p className="wg-hint">Kéo bốn góc cho khớp ô đầu tiên và ô cuối cùng. Bấm một góc rồi dùng phím mũi tên để chỉnh từng chút.</p>
            <label className="wg-field">
              <span>Khoảng hở giữa các dòng</span>
              <input type="range" min={0} max={MAX_GAP} step={0.005} value={grid.gap} onChange={(e) => setGrid((g) => ({ ...g, gap: Number(e.target.value) }))} />
            </label>
          </>
        ) : (
          <>
            <p className="wg-hint">Chọn các dòng bị lệch, ở đây hoặc ngay trên ảnh (giữ Shift để chọn nhiều), rồi kéo lên xuống. Các dòng đã chọn dời cùng nhau.</p>
            <div className="wg-row-chips" role="group" aria-label="Chọn dòng">
              {rowNumbers.map((r) => (
                <button key={r} type="button" aria-label={`Dòng ${r + 1}${isMoved(r) ? ", đã chỉnh" : ""}`} aria-pressed={picked.has(r)} className={isMoved(r) ? "moved" : undefined} onClick={(e) => toggleRow(r, e)}>
                  {r + 1}
                </button>
              ))}
            </div>
            <div className="wg-row-picks">
              <button type="button" className="wg-btn small quiet" onClick={() => setSelection(new Set(rowNumbers))}>
                Chọn hết
              </button>
              <button type="button" className="wg-btn small quiet" disabled={firstPicked === null} onClick={() => setSelection(new Set(rowRange(firstPicked ?? 0, grid.rows - 1)))}>
                {firstPicked === null ? "Từ dòng … xuống" : `Từ dòng ${firstPicked + 1} xuống`}
              </button>
              <button type="button" className="wg-btn small quiet" disabled={picked.size === 0} onClick={() => setSelection(new Set())}>
                Bỏ chọn
              </button>
            </div>
            <div className="wg-sheet-nudge">
              <button type="button" className="wg-btn small" disabled={picked.size === 0} onClick={() => setGrid((g) => nudgeRows(g, picked, -1 / height))}>
                Lên 1px
              </button>
              <button type="button" className="wg-btn small" disabled={picked.size === 0} onClick={() => setGrid((g) => nudgeRows(g, picked, 1 / height))}>
                Xuống 1px
              </button>
              <button type="button" className="wg-btn small" disabled={!pickedMoved} onClick={() => setGrid((g) => resetRows(g, picked))}>
                Đặt lại
              </button>
            </div>
          </>
        )}

        <div className="wg-sheet-save">
          <p className="wg-hint">Mỗi tờ có {cellsPerSheet(grid)} ô. Bài dài hơn sẽ tự sang tờ tiếp theo.</p>
          <div className="wg-actions">
            <button type="button" className="wg-btn on" disabled={saving} onClick={() => onSave(name.trim() || "Giấy của tôi", { ...grid, offsets: grid.offsets.slice(0, grid.rows) })}>
              Lưu và dùng
            </button>
            <button type="button" className="wg-btn" onClick={onCancel}>
              Huỷ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
