import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { type WongojiLayout, glyphScale, layoutWongoji } from "../lib/wongojiLayout";
import { moveByRow, posAtSrc, rowEdge, selectedCells, srcAtPos } from "../lib/caretNav";
import { computeCols, groupSizeForCols } from "../lib/responsiveCols";
import { gutterMarkAt } from "../lib/gutterMarks";
import { computeRows } from "../lib/pageRows";
import type { CellStyle } from "../data/cellStyle";
import { type ColorId, resolveColor } from "../data/inkColors";
import { cellRect, cellsPerSheet, sheetCount } from "../lib/sheetGrid";
import type { Sheet } from "../lib/useSheets";
import CellGlyph from "./CellGlyph";
import SheetPage from "./SheetPage";

/** Đường kẻ đậm NGANG cứ mỗi N dòng — khác nhịp với đường kẻ đậm dọc (bó 5
 * cột, xem groupSizeForCols): bó dòng dùng 4 để khối ô ngắn hơn theo chiều
 * cao, dễ đếm dòng hơn khi viết. */
const ROW_GROUP_SIZE = 4;

/** Bề rộng cột số bên phải lưới: chừa chỗ cho dấu câu viết tràn lề (cạnh ô
 * cuối dòng) rồi mới tới số 50, 100, 150… */
const GUTTER_WIDTH = 24;
const GUTTER_GAP = 13;

/** "Giấy của tôi": ô nhỏ hơn mức này thì không đọc được chữ, nên trên màn hình
 * hẹp giữ nguyên cỡ và cho cuộn ngang. */
const MIN_SHEET_CELL = 20;
/** khoảng cách giữa các tờ khi bài dài hơn một tờ */
const SHEET_GAP = 14;

/** Yêu cầu bôi chọn một đoạn từ bên ngoài (bảng Rà soát). `id` đổi mỗi lần bấm
 * để bấm lại đúng chỗ cũ vẫn có tác dụng. */
export interface JumpTarget {
  id: number;
  from: number;
  to: number;
}

export interface WongojiPaperProps {
  text: string;
  onChange: (text: string) => void;
  /** số ô tối thiểu hiển thị khi chưa viết gì (theo mode) — tính ra số dòng
   * dựa trên cols đang render, nên luôn đúng khi resize. */
  minCells: number;
  /** trần tuyệt đối số ô của cả trang — vd 300 cho câu 53, 700 cho câu 54,
   * mô phỏng đúng khổ giấy 원고지 thi thật (không tự thêm dòng vượt quá).
   * Bỏ trống (Viết tự do) = không giới hạn, tự thêm dòng khi viết tới cuối. */
  maxCells?: number;
  /** CSS font-family đầy đủ (đã kèm fallback) — xem data/fonts.ts */
  fontFamily: string;
  /** hệ số bù cỡ của font — xem data/fonts.ts */
  fontScale: number;
  /** "topik" (mặc định, liền dòng) hay "plain" (mỗi dòng tách rời, chừa
   * khoảng trống ghi chú) — xem data/cellStyle.ts */
  cellStyle: CellStyle;
  /** có thì viết lên ảnh nền này: số cột, số ô theo ảnh, bỏ qua minCells/maxCells */
  sheet?: Sheet;
  /** vẽ viền ô đè lên ảnh nền để kiểm tra độ khớp (chỉ trên màn hình) */
  sheetGuides?: boolean;
  /** màu đường kẻ — xem data/inkColors.ts */
  lineColorId: ColorId;
  /** màu chữ */
  inkColorId: ColorId;
  /** khoá trang giấy: chưa chọn đề, hoặc chưa bấm giờ ở Thi thử */
  disabled?: boolean;
  lockedMessage?: string;
  lockedAction?: { label: string; onClick: () => void };
  /** đọc và bôi chọn được nhưng không sửa — sau khi nộp bài thi, để người học
   * xem lại bài và nhảy tới từng chỗ trong bảng Rà soát */
  readOnly?: boolean;
  jump?: JumpTarget | null;
  /** báo layout mới nhất lên component cha (dùng cho fix-list, v.v.) */
  onLayout?: (layout: WongojiLayout) => void;
  className?: string;
}

/**
 * Lưới tương tác trên MÀN HÌNH — responsive, dùng để gõ bài. KHÔNG dùng để
 * in: bản in dùng `PrintPaper` (cỡ ô mm cố định) để tránh lỗi ô bị kéo dài
 * khi trình duyệt tự co giãn theo khổ giấy. Vì vậy component này luôn mang
 * class "no-print".
 */
export default function WongojiPaper({
  text,
  onChange,
  minCells,
  maxCells,
  fontFamily,
  fontScale,
  cellStyle,
  sheet,
  sheetGuides,
  lineColorId,
  inkColorId,
  disabled,
  lockedMessage,
  lockedAction,
  readOnly,
  jump,
  onLayout,
  className,
}: WongojiPaperProps) {
  /** vùng chọn trong chuỗi gốc; `head` là đầu đang di chuyển (nơi vẽ con trỏ) */
  const [sel, setSel] = useState({ from: 0, to: 0, head: 0 });
  const [focused, setFocused] = useState(false);
  const [fit, setFit] = useState({ cols: 20, cellSize: 38 });
  const [avail, setAvail] = useState(0);

  const taRef = useRef<HTMLTextAreaElement>(null);
  /** đầu cố định khi kéo chuột để bôi chọn */
  const dragAnchor = useRef<number | null>(null);
  /** cột muốn giữ khi bấm ↑/↓ liên tiếp qua các dòng ngắn dài khác nhau */
  const goalCol = useRef<number | null>(null);
  /** đo đúng độ rộng khả dụng của lưới (không tính padding riêng của .paper) */
  const gridRef = useRef<HTMLDivElement>(null);

  const cols = sheet?.grid.cols ?? fit.cols;
  const cell = fit.cellSize;
  const groupSize = groupSizeForCols(cols);

  const isPlain = cellStyle === "plain";
  const lineColor = resolveColor(lineColorId);
  const inkColor = resolveColor(inkColorId);
  // khoảng trống ghi chú giữa các dòng (chỉ kiểu "Thông thường") — tỉ lệ theo
  // cỡ ô hiện tại nên vẫn cân đối khi responsive.
  const rowGap = isPlain ? Math.round(cell * 0.55) : 0;

  const L = useMemo(() => layoutWongoji(text, cols), [text, cols]);

  useEffect(() => {
    onLayout?.(L);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L]);

  // số dòng cần render — xem lib/pageRows.ts (dùng chung với PrintPaper để 2
  // nơi không lệch nhau): tối thiểu đủ `minCells` khi trang còn trống, tự
  // thêm dòng khi viết tới cuối, và nếu có `maxCells` (câu 53/54) thì trần đó
  // chỉ được cắt bớt dòng TRỐNG thừa — không bao giờ cắt mất nội dung đã gõ.
  const rows = computeRows({ cols, endPos: L.endPos, minCells, maxCells });

  /* responsive cols/cell size — đo thật, re-layout thật (không phải CSS wrap) */
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      setFit(computeCols(w));
      setAvail(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const caretPos = useMemo(() => posAtSrc(L, sel.head), [sel.head, L]);
  const selected = useMemo(() => selectedCells(L, sel.from, sel.to), [L, sel.from, sel.to]);

  /** đọc vùng chọn thật từ textarea (sau khi gõ, ←/→, Cmd+A, …) */
  const syncSel = () => {
    const el = taRef.current;
    if (!el) return;
    const head = el.selectionDirection === "backward" ? el.selectionStart : el.selectionEnd;
    setSel((prev) =>
      prev.from === el.selectionStart && prev.to === el.selectionEnd && prev.head === head
        ? prev
        : { from: el.selectionStart, to: el.selectionEnd, head },
    );
  };

  const select = (anchor: number, head: number) => {
    const el = taRef.current;
    if (!el || disabled) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(Math.min(anchor, head), Math.max(anchor, head), head < anchor ? "backward" : "forward");
    syncSel();
  };

  /* Textarea ẩn nằm ngay tại ô con trỏ, nên cuộn theo nó là cuộn theo đúng chỗ
     đang viết. Trước đây nó phủ cả trang: gõ ở cuối bài dài là trang giật lên. */
  useLayoutEffect(() => {
    const el = taRef.current;
    if (el && document.activeElement === el) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [caretPos]);

  useEffect(() => {
    const el = taRef.current;
    if (!jump || !el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(jump.from, jump.to);
    syncSel(); // đổi vùng chọn bằng code không chắc phát sự kiện onSelect
    el.scrollIntoView({ block: "center" });
  }, [jump]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // đang ghép âm tiết (IME) hoặc có phím tắt hệ thống → để trình duyệt lo
    if (e.nativeEvent.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const vertical = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
    const edge = e.key === "Home" ? "start" : e.key === "End" ? "end" : null;
    if (!vertical) goalCol.current = null;
    if (!vertical && !edge) return;
    e.preventDefault();
    const el = e.currentTarget;
    const backward = el.selectionDirection === "backward";
    const head = backward ? el.selectionStart : el.selectionEnd;
    const anchor = backward ? el.selectionEnd : el.selectionStart;
    if (vertical) goalCol.current ??= posAtSrc(L, head) % cols;
    const next = edge ? rowEdge(L, head, edge) : moveByRow(L, head, vertical, goalCol.current ?? 0);
    select(e.shiftKey ? anchor : next, next);
  };

  /** vị trí trong bài ứng với điểm bấm; nửa phải của ô = sau chữ đó */
  const srcFromMouse = (e: MouseEvent): number | null => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-pos]");
    if (!target) return null;
    const p = Number(target.dataset.pos);
    const box = target.getBoundingClientRect();
    const after = L.cells.has(p) && e.clientX > box.left + box.width / 2;
    return srcAtPos(L, after && (p + 1) % cols !== 0 ? p + 1 : p);
  };

  const onMouseDown = (e: MouseEvent) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    goalCol.current = null;
    const src = srcFromMouse(e) ?? text.length;
    if (e.detail === 2) {
      // nhấp đúp: chọn cả từ
      const isWord = (ch: string | undefined) => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);
      let from = src;
      let to = src;
      while (isWord(text[from - 1])) from--;
      while (isWord(text[to])) to++;
      select(from, to);
      return;
    }
    const anchor = e.shiftKey ? (sel.head === sel.from ? sel.to : sel.from) : src;
    dragAnchor.current = anchor;
    select(anchor, src);
  };

  const onMouseMove = (e: MouseEvent) => {
    if (dragAnchor.current === null) return;
    if ((e.buttons & 1) === 0) {
      dragAnchor.current = null;
      return;
    }
    const src = srcFromMouse(e);
    if (src !== null) select(dragAnchor.current, src);
  };

  const caretRow = Math.floor(caretPos / cols);
  // cao mỗi dòng = ô + viền dưới 1px; kiểu "Thông thường" thêm viền trên + khoảng ghi chú
  const caretTop = 1 + caretRow * (isPlain ? cell + 2 + rowGap : cell + 1);
  let caretBox = { left: (caretPos % cols) * cell, top: caretTop, width: cell, height: cell };

  // "Giấy của tôi": cùng con trỏ, vùng chọn và ô nhập, chỉ khác chỗ đặt ô
  const sheetWidth = sheet ? Math.max(avail, (MIN_SHEET_CELL * cols) / sheet.grid.w) : 0;
  // tính cả ô con trỏ, để viết kín tờ này là thấy ngay tờ sau
  const pages = sheet ? sheetCount(sheet.grid, Math.max(L.endPos, caretPos) + 1) : 0;
  if (sheet) {
    const perPage = cellsPerSheet(sheet.grid);
    const page = Math.floor(caretPos / perPage);
    const sheetHeight = (sheetWidth * sheet.height) / sheet.width;
    const box = cellRect(sheet.grid, caretRow - page * sheet.grid.rows, caretPos % cols);
    caretBox = {
      left: box.x * sheetWidth,
      top: page * (sheetHeight + SHEET_GAP) + box.y * sheetHeight,
      width: box.w * sheetWidth,
      height: box.h * sheetHeight,
    };
  }

  const renderCaret = (pos: number, size: number) =>
    focused &&
    !disabled &&
    caretPos === pos && (
      <span className="wg-caret" style={{ position: "absolute", left: 1, top: "14%", height: "72%", width: Math.max(1.5, size * 0.05), background: "var(--accent)" }} />
    );

  /* Ô nhập ẩn, đi theo con trỏ — IME gõ ngay trên trang giấy. Cỡ chữ
     16px để iOS không tự phóng to trang khi chạm vào. */
  const input = (
    <textarea
      ref={taRef}
      className="wg-paper-input"
      value={text}
      disabled={disabled}
      readOnly={readOnly}
      onChange={(e) => {
        goalCol.current = null;
        onChange(e.target.value);
        syncSel();
      }}
      onKeyDown={onKeyDown}
      onSelect={syncSel}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      aria-label="Ô nhập 원고지"
      style={caretBox}
    />
  );

  return (
    <div
      className={`no-print wg-paper${className ? ` ${className}` : ""}`}
      style={
        {
          position: "relative",
          background: "var(--paper)",
          cursor: disabled ? "default" : "text",
          // ghi đè CỤC BỘ (chỉ trong cây con này) 2 biến CSS toàn cục --grid/
          // --grid-soft/--ink theo màu người dùng chọn — KHÔNG đụng tới biến
          // gốc ở :root (đang dùng chung cho cả nút bấm, StatusPanel...),
          // nên đổi màu đường kẻ/chữ trên trang giấy không ảnh hưởng UI khác.
          // Mọi chỗ bên dưới (và CellGlyph) vẫn tham chiếu var(--grid)/
          // var(--grid-soft)/var(--ink) y hệt cũ, tự động ăn theo giá trị mới
          // nhờ cascade — không cần sửa từng chỗ.
          "--grid": lineColor.bold,
          "--grid-soft": lineColor.soft,
          "--ink": inkColor.bold,
        } as CSSProperties
      }
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
    >
      <div style={{ display: "flex" }}>
        {/* Wrapper đo độ rộng khả dụng — flex-grow để lấp hết chỗ trống cho
            ResizeObserver đo đúng, nhưng KHÔNG có viền/nền riêng. Nếu đặt
            viền lưới trực tiếp lên chính div này, phần dư ra giữa
            cols*cell (nội dung thật) và độ rộng đã bị kéo giãn sẽ nằm LỌT
            VÀO trong viền — trông như ô cuối cùng bị kéo dài, không vuông.
            Lưới thật (có viền) vì vậy là một div con, rộng ĐÚNG BẰNG
            cols*cell, không hơn không kém. */}
        <div ref={gridRef} style={{ flex: "1 1 auto", minWidth: 0, overflowX: sheet ? "auto" : undefined }}>
          {sheet ? (
            <div style={{ position: "relative", width: sheetWidth, fontFamily, color: "var(--ink)", display: "grid", gap: SHEET_GAP }}>
              {avail > 0 &&
                Array.from({ length: pages }, (_, i) => (
                  <SheetPage key={i} sheet={sheet} page={i} layout={L} width={sheetWidth} unit="px" fontScale={fontScale} selected={selected} guides={sheetGuides} renderExtra={renderCaret} />
                ))}
              {input}
            </div>
          ) : (
          <div
            style={{
              position: "relative",
              width: cols * cell,
              fontFamily,
              // kiểu "Thông thường" (isPlain): mỗi dòng tự bọc viền riêng
              // (xem bên dưới), nên khung ngoài này KHÔNG cần viền trái/phải
              // liên tục nữa — nếu giữ sẽ chồng đôi viền, nhìn dày bất
              // thường ở 2 cạnh.
              borderLeft: isPlain ? undefined : "1px solid var(--grid)",
              borderRight: isPlain ? undefined : "1px solid var(--grid)",
              background: "var(--paper)",
            }}
          >
            {Array.from({ length: rows }, (_, r) => {
              // đường kẻ đậm ngang cứ mỗi `ROW_GROUP_SIZE` dòng (4 — khác
              // nhịp với bó cột 5) để dễ đếm dòng hơn. Dòng cuối cùng cũng
              // luôn đậm (đối xứng với viền trên cùng), tạo viền đáy rõ
              // ràng cho cả trang. Kiểu "Thông thường" không phân biệt
              // đậm/nhạt — mọi viền đều dùng chung 1 màu (isPlain=true).
              const isRowGroupMark = !isPlain && ((r + 1) % ROW_GROUP_SIZE === 0 || r === rows - 1);
              return (
                <div
                  key={r}
                  style={{
                    display: "flex",
                    // kiểu "Thông thường": mỗi dòng là 1 khối tách rời, tự
                    // bọc đủ 4 cạnh + chừa khoảng trống (marginBottom) bên
                    // dưới để ghi chú/sửa bài — khác hẳn kiểu Chuẩn TOPIK
                    // (các dòng liền sát, chỉ có borderBottom phân cách).
                    marginBottom: isPlain ? rowGap : undefined,
                    borderBottom: `1px solid ${isPlain || isRowGroupMark ? "var(--grid)" : "var(--grid-soft)"}`,
                    borderTop: isPlain || r === 0 ? "1px solid var(--grid)" : undefined,
                    borderLeft: isPlain ? "1px solid var(--grid)" : undefined,
                    borderRight: isPlain ? "1px solid var(--grid)" : undefined,
                  }}
                >
                {Array.from({ length: cols }, (_, c) => {
                  const p = r * cols + c;
                  const cl = L.cells.get(p);
                  const isCaret = focused && !disabled && caretPos === p;
                  // đường kẻ đậm cứ mỗi `groupSize` ô — đúng quy ước 원고지
                  // (thường là bó 10); nếu cols không chia hết cho 10 (VD 25)
                  // thì hạ xuống bó 5 để các bó đều nhau, tránh kiểu 10:10:5 lệch.
                  const isGroupMark = !isPlain && (c + 1) % groupSize === 0 && c !== cols - 1;
                  return (
                    <div
                      key={c}
                      data-pos={p}
                      style={{
                        position: "relative",
                        boxSizing: "border-box",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRight: c === cols - 1 ? undefined : `1px solid ${isPlain || isGroupMark ? "var(--grid)" : "var(--grid-soft)"}`,
                        color: "var(--ink)",
                        background: selected.has(p) ? "var(--select)" : undefined,
                        lineHeight: 1,
                        width: cell,
                        height: cell,
                      }}
                    >
                      <CellGlyph cell={cl} fontSize={cell * fontScale * glyphScale(cl)} sideFontSize={cell * fontScale * 0.5} />
                      {isCaret && (
                        <span
                          className="wg-caret"
                          style={{ position: "absolute", left: 1, top: cell * 0.14, height: cell * 0.72, width: 2, background: "var(--accent)" }}
                        />
                      )}
                    </div>
                  );
                })}
                </div>
              );
            })}

            {input}
          </div>
          )}
        </div>

        {/* gutter: số ô tích luỹ — luôn hiện đúng bội số 50 (50, 100, 150...)
            như thước trên giấy trả lời TOPIK thật, bất kể cols đang render
            (xem lib/gutterMarks.ts), tính lại theo cols hiện tại nên luôn
            đúng khi resize. Số neo ở mép dưới (bottom:0) của dòng nó đại
            diện, với line-height bằng đúng font-size để không có khoảng đệm
            trên/dưới dòng chữ (font có leading mặc định) — nhờ vậy mép dưới
            của chữ khớp thẳng luôn với bottom:0, không cần mẹo translateY.

            Mỗi dòng ở đây phải mượn ĐÚNG border (trong suốt, cùng độ dày)
            với dòng lưới bên trái: dòng lưới có borderBottom 1px (+ borderTop
            1px riêng dòng đầu) nên cao hơn `cell` đúng 1-2px — border CỘNG
            THÊM vào content chứ không nằm trong đó, vì đây là chiều cao auto
            theo children (cell con), không phải height khai báo trên chính
            dòng lưới. Nên dòng gutter cũng phải "content: cell + border"
            (content-box), KHÔNG được box-sizing:border-box (mặc định toàn
            cục ở index.css) — nếu không, border sẽ ăn ngược vào 34px đã khai
            báo thay vì cộng thêm, tổng vẫn chỉ ra 34px thay vì 34+1, lại lệch
            y như cũ. Kiểu "Thông thường" (isPlain) còn có thêm marginBottom
            (rowGap) và borderTop ở MỌI dòng (không chỉ dòng đầu) — gutter
            phải mượn đúng y hệt để 2 cột luôn cao bằng nhau từng dòng một. */}
        {!sheet && (
        <div aria-hidden="true" style={{ marginLeft: GUTTER_GAP, width: GUTTER_WIDTH, flexShrink: 0, display: "flex", flexDirection: "column" }}>
          {Array.from({ length: rows }, (_, r) => {
            const mark = gutterMarkAt(r, cols);
            return (
              <div
                key={r}
                style={{
                  height: cell,
                  boxSizing: "content-box",
                  position: "relative",
                  fontSize: 10,
                  color: "var(--paper-dim)",
                  marginBottom: isPlain ? rowGap : undefined,
                  borderBottom: "1px solid transparent",
                  borderTop: isPlain || r === 0 ? "1px solid transparent" : undefined,
                }}
              >
                {mark !== null && (
                  <span style={{ position: "absolute", left: 0, bottom: 0, fontSize: 10, lineHeight: "10px", whiteSpace: "nowrap" }}>{mark}</span>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>

      {disabled && lockedMessage && (
        <div className="wg-paper-lock">
          <div className="wg-paper-lock-card">
            <p>{lockedMessage}</p>
            {lockedAction && (
              <button className="wg-btn on" onMouseDown={(e) => e.stopPropagation()} onClick={lockedAction.onClick}>
                {lockedAction.label}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
