import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import Icon from "./Icon";

export interface ImageViewerProps {
  images: string[];
  /** ảnh đang xem; null = đóng */
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
}

const MAX_ZOOM = 4;
const STEP = 1.4;

/**
 * Xem ảnh đề hết màn hình. Mức 100% là vừa khung; bấm vào ảnh để phóng to đúng
 * chỗ vừa bấm, kéo để di chuyển, bấm lần nữa để về vừa khung.
 */
export default function ImageViewer({ images, index, onIndex, onClose }: ImageViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  /** điểm trên ảnh (0–1) cần giữ ở giữa khung sau khi đổi mức phóng */
  const focus = useRef({ x: 0.5, y: 0.5 });

  const open = index !== null;
  const src = open ? images[index] : undefined;
  const count = images.length;

  const zoomTo = (next: number, at?: { x: number; y: number }) => {
    const el = stageRef.current;
    if (el) focus.current = at ?? { x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth, y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight };
    setZoom(Math.min(MAX_ZOOM, Math.max(1, next)));
  };
  const go = (delta: number) => {
    if (index === null) return;
    setZoom(1);
    onIndex((index + delta + count) % count);
  };
  const close = () => {
    setZoom(1);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "+" || e.key === "=") zoomTo(zoom * STEP);
      else if (e.key === "-") zoomTo(zoom / STEP);
      else if (count > 1 && e.key === "ArrowRight") go(1);
      else if (count > 1 && e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!open || !el) return;
    const measure = () => setStage({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    el.scrollLeft = focus.current.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = focus.current.y * el.scrollHeight - el.clientHeight / 2;
  }, [zoom]);

  if (!open || !src) return null;

  const fit = natural && stage.w > 0 ? Math.min(stage.w / natural.w, stage.h / natural.h) : 0;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (e.pointerType !== "mouse" || e.button !== 0) return; // cảm ứng: để trình duyệt tự cuộn
    drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
    el.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    e.currentTarget.scrollLeft = d.left - dx;
    e.currentTarget.scrollTop = d.top - dy;
  };
  const onClick = (x: number, y: number) => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (moved) return;
    const r = stageRef.current?.querySelector("img")?.getBoundingClientRect();
    if (!r) return;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) close();
    else zoomTo(zoom > 1 ? 1 : 2, { x: (x - r.left) / r.width, y: (y - r.top) / r.height });
  };

  return (
    <div className="wg-viewer no-print" role="dialog" aria-modal="true" aria-label="Ảnh đề">
      <div className="wg-viewer-bar">
        {count > 1 && (
          <div className="wg-viewer-pages">
            <button className="wg-btn quiet icon prev" aria-label="Ảnh trước" onClick={() => go(-1)}>
              <Icon name="chevron" />
            </button>
            <span>
              {index + 1}/{count}
            </span>
            <button className="wg-btn quiet icon next" aria-label="Ảnh sau" onClick={() => go(1)}>
              <Icon name="chevron" />
            </button>
          </div>
        )}
        <div className="wg-viewer-zoom">
          <button className="wg-btn quiet icon" aria-label="Thu nhỏ" disabled={zoom <= 1} onClick={() => zoomTo(zoom / STEP)}>
            <Icon name="minus" />
          </button>
          <button className="wg-btn quiet" title="Về vừa khung" onClick={() => zoomTo(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button className="wg-btn quiet icon" aria-label="Phóng to thêm" disabled={zoom >= MAX_ZOOM} onClick={() => zoomTo(zoom * STEP)}>
            <Icon name="plus" />
          </button>
        </div>
        <button ref={closeRef} className="wg-btn icon" aria-label="Đóng ảnh" title="Đóng (Esc)" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div
        ref={stageRef}
        className={`wg-viewer-stage ${zoom > 1 ? "zoomed" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerCancel={() => (drag.current = null)}
        onClick={(e) => onClick(e.clientX, e.clientY)}
      >
        <img
          src={src}
          alt={`Ảnh đề ${index + 1}/${count}`}
          draggable={false}
          onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          style={{ width: natural ? natural.w * fit * zoom : undefined, height: natural ? natural.h * fit * zoom : undefined, visibility: fit > 0 ? undefined : "hidden" }}
        />
      </div>
    </div>
  );
}
