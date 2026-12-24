import { useRef, type KeyboardEvent, type PointerEvent } from "react";

export interface SideSplitterProps {
  /** bề rộng đang hiển thị thật của cột đề (px) */
  measure: () => number;
  /** null = về bề rộng mặc định */
  onResize: (width: number | null) => void;
}

/** Vạch kéo giữa cột đề và trang giấy: kéo chuột, phím ←/→, nhấp đúp để về mặc định. Giới hạn bề rộng nằm ở CSS. */
export default function SideSplitter({ measure, onResize }: SideSplitterProps) {
  const start = useRef<{ x: number; width: number } | null>(null);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, width: measure() };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current) onResize(Math.round(start.current.width + e.clientX - start.current.x));
  };
  const stop = () => {
    // chốt theo bề rộng thật để lần kéo sau không phải "trả nợ" đoạn kéo quá giới hạn
    if (start.current) onResize(Math.round(measure()));
    start.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    onResize(Math.round(measure() + (e.key === "ArrowRight" ? 24 : -24)));
  };

  return (
    <div
      className="wg-splitter"
      role="separator"
      aria-orientation="vertical"
      aria-label="Kéo để đổi độ rộng cột đề"
      title="Kéo để đổi độ rộng, nhấp đúp để về mặc định"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDoubleClick={() => onResize(null)}
      onKeyDown={onKeyDown}
    />
  );
}
