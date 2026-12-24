import { useEffect, useRef, useState } from "react";
import { MODES } from "../data/prompts";
import type { SavedEssay } from "../lib/storage";
import { fmtClock } from "../lib/time";
import Icon from "./Icon";

export interface EssaysModalProps {
  open: boolean;
  essays: SavedEssay[];
  onClose: () => void;
  onReopen: (essay: SavedEssay) => void;
  onDelete: (id: string) => void;
}

const KIND_LABEL: Record<SavedEssay["kind"], string> = { training: "Luyện tập", test: "Thi thử", free: "Viết tự do" };
const fmtDate = (t: number) => new Date(t).toLocaleString("vi-VN", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Các bài đã cất hoặc đã nộp — xem lại, mở ra viết tiếp, hoặc xoá. */
export default function EssaysModal({ open, essays, onClose, onReopen, onDelete }: EssaysModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print wg-modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="wg-essays-title" className="wg-modal-dialog">
        <div className="wg-modal-head">
          <h2 id="wg-essays-title">Bài đã viết</h2>
          <button ref={closeRef} className="wg-btn quiet icon" onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        <div className="wg-modal-body">
          {essays.length === 0 ? (
            <p className="wg-hint">Chưa có bài nào. Bấm “Cất bài” dưới trang giấy, hoặc nộp một bài Thi thử, bài sẽ được giữ ở đây.</p>
          ) : (
            <ul className="wg-essays">
              {essays.map((e) => {
                const { min, max, label } = MODES[e.mode];
                const inRange = max === 0 || (e.counted >= min && e.counted <= max);
                const isOpen = viewing === e.id;
                return (
                  <li key={e.id}>
                    <button className="wg-essay-row" aria-expanded={isOpen} onClick={() => setViewing(isOpen ? null : e.id)}>
                      <span className="wg-essay-title" lang="ko">
                        {e.prompt?.title || e.text.trim().slice(0, 24)}
                      </span>
                      <span className={`wg-essay-count ${inRange ? "ok" : "bad"}`}>{e.counted}자</span>
                      <span className="wg-essay-meta">
                        {label === KIND_LABEL[e.kind] ? label : `${label}, ${KIND_LABEL[e.kind].toLowerCase()}`}
                        {e.usedSecs !== undefined && `, ${fmtClock(e.usedSecs)}`}
                      </span>
                      <time className="wg-essay-meta">{fmtDate(e.savedAt)}</time>
                    </button>
                    {isOpen && (
                      <div className="wg-essay-body">
                        <pre lang="ko">{e.text}</pre>
                        <div className="wg-actions">
                          <button className="wg-btn small on" onClick={() => onReopen(e)}>
                            Mở ra viết tiếp
                          </button>
                          {deleting === e.id ? (
                            <button className="wg-btn small danger solid" onClick={() => onDelete(e.id)}>
                              Xoá hẳn, không khôi phục được
                            </button>
                          ) : (
                            <button className="wg-btn small danger" onClick={() => setDeleting(e.id)}>
                              Xoá
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
