import { rowRect, type SheetGrid } from "../lib/sheetGrid";

export interface SheetGuidesProps {
  grid: SheetGrid;
  /** các dòng đang chọn để chỉnh — tô nền cho dễ thấy */
  picked?: Set<number>;
}

/** Viền các ô vẽ đè lên ảnh, để so với đường kẻ có sẵn. Phủ kín khung cha. */
export default function SheetGuides({ grid, picked }: SheetGuidesProps) {
  const rects = Array.from({ length: grid.rows }, (_, r) => rowRect(grid, r));
  const lines = rects
    .flatMap((b) => Array.from({ length: grid.cols - 1 }, (_, c) => `M${b.x + ((c + 1) * b.w) / grid.cols} ${b.y}v${b.h}`))
    .join("");
  return (
    <svg className="wg-sheet-guides" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
      {rects.map((b, r) => (
        <rect key={r} x={b.x} y={b.y} width={b.w} height={b.h} className={picked?.has(r) ? "picked" : undefined} />
      ))}
      <path d={lines} />
    </svg>
  );
}
