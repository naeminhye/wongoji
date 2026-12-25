import type { ReactNode } from "react";
import { cellRect, cellsPerSheet } from "../lib/sheetGrid";
import type { Sheet } from "../lib/useSheets";
import { glyphScale, type WongojiLayout } from "../lib/wongojiLayout";
import CellGlyph from "./CellGlyph";
import SheetGuides from "./SheetGuides";

export interface SheetPageProps {
  sheet: Sheet;
  /** tờ thứ mấy (từ 0) — bài dài hơn một tờ thì lặp lại ảnh nền */
  page: number;
  layout: WongojiLayout;
  /** bề rộng tờ giấy, theo `unit` */
  width: number;
  unit: "px" | "mm";
  /** hệ số bù cỡ của font — xem data/fonts.ts */
  fontScale: number;
  selected?: Set<number>;
  /** vẽ viền ô đè lên ảnh để kiểm tra độ khớp */
  guides?: boolean;
  /** nội dung thêm vào một ô (con trỏ) */
  renderExtra?: (pos: number, size: number) => ReactNode;
}

/** Một tờ "Giấy của tôi": ảnh nền và các ô trong suốt đặt đúng chỗ. Dùng chung cho màn hình và bản in. */
export default function SheetPage({ sheet, page, layout, width, unit, fontScale, selected, guides, renderExtra }: SheetPageProps) {
  const { grid } = sheet;
  const height = (width * sheet.height) / sheet.width;
  const first = page * cellsPerSheet(grid);
  return (
    <div style={{ position: "relative", width: `${width}${unit}`, height: `${height}${unit}`, breakInside: "avoid" }}>
      <img src={sheet.url} alt="" draggable={false} style={{ display: "block", width: "100%", height: "100%" }} />
      {guides && <SheetGuides grid={grid} />}
      {Array.from({ length: cellsPerSheet(grid) }, (_, i) => {
        const pos = first + i;
        const box = cellRect(grid, Math.floor(i / grid.cols), i % grid.cols);
        // ô trong ảnh có thể không vuông: chữ theo cạnh ngắn để không tràn
        const size = Math.min(box.w * width, box.h * height);
        const cell = layout.cells.get(pos);
        return (
          <div
            key={pos}
            data-pos={pos}
            style={{
              position: "absolute",
              left: `${box.x * width}${unit}`,
              top: `${box.y * height}${unit}`,
              width: `${box.w * width}${unit}`,
              height: `${box.h * height}${unit}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 1,
              background: selected?.has(pos) ? "color-mix(in srgb, var(--select) 65%, transparent)" : undefined,
            }}
          >
            <CellGlyph cell={cell} fontSize={`${size * fontScale * glyphScale(cell)}${unit}`} sideFontSize={`${size * fontScale * 0.5}${unit}`} />
            {renderExtra?.(pos, size)}
          </div>
        );
      })}
    </div>
  );
}
