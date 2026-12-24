import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon, { type IconName } from "./Icon";

export interface PopoverProps {
  label: string;
  icon: IconName;
  /** lớp thêm cho nút mở, mặc định là nút phẳng */
  buttonClass?: string;
  title?: string;
  /** `close` để các mục dạng lệnh (vd In) tự đóng bảng sau khi bấm */
  children: (close: () => void) => ReactNode;
}

/** Nút mở một bảng nhỏ ngay dưới nó; đóng khi bấm ra ngoài hoặc Esc. */
export default function Popover({ label, icon, buttonClass = "quiet", title, children }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btnRef.current?.focus();
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="wg-popover" ref={rootRef}>
      <button ref={btnRef} className={`wg-btn ${buttonClass}`} title={title} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name={icon} />
        <span>{label}</span>
      </button>
      {open && <div className="wg-popover-panel">{children(() => setOpen(false))}</div>}
    </div>
  );
}
