import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_GRID, cellsPerSheet, type SheetGrid } from "../lib/sheetGrid";
import { prepareImage, type SheetRecord } from "../lib/sheetStore";
import type { Sheet } from "../lib/useSheets";
import Icon from "./Icon";
import SheetEditor from "./SheetEditor";

export interface SheetsModalProps {
  sheets: Sheet[];
  activeId: string;
  /** mở thẳng màn hình căn ô của tờ này */
  alignFirst?: Sheet;
  onSave: (record: SheetRecord) => Promise<void>;
  onRemove: (sheet: Sheet) => Promise<void>;
  onUse: (id: string) => void;
  onClose: () => void;
}

interface Editing {
  record: SheetRecord;
  url: string;
  /** ảnh vừa tải lên: url do modal này tạo nên cũng phải tự thu hồi */
  isNew: boolean;
}

/** Quản lý "Giấy của tôi": tải ảnh lên, căn ô, chọn, xoá. Chỉ mount khi mở. */
export default function SheetsModal({ sheets, activeId, alignFirst, onSave, onRemove, onUse, onClose }: SheetsModalProps) {
  const [editing, setEditing] = useState<Editing | null>(alignFirst ? { record: alignFirst, url: alignFirst.url, isNew: false } : null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => closeRef.current?.focus(), []);

  useEffect(() => {
    if (!editing?.isNew) return;
    return () => URL.revokeObjectURL(editing.url);
  }, [editing]);

  // đang căn ô thì Esc chỉ quay lại danh sách
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (editing) setEditing(null);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, onClose]);

  const addFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const image = await prepareImage(file);
      const id = crypto.randomUUID?.() ?? String(Date.now());
      const name = file.name.replace(/\.[^.]+$/, "").slice(0, 60);
      setEditing({ record: { id, name, createdAt: Date.now(), ...image, grid: DEFAULT_GRID }, url: URL.createObjectURL(image.image), isNew: true });
    } catch {
      setError("Không đọc được tệp này. Hãy dùng ảnh PNG, JPG hoặc WebP; nếu là PDF thì chụp màn hình trang đó.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (editing) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (!file) return;
      e.preventDefault();
      void addFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [editing, addFile]);

  const save = async (name: string, grid: SheetGrid) => {
    if (!editing) return;
    setError("");
    setBusy(true);
    try {
      await onSave({ ...editing.record, name, grid });
      onUse(editing.record.id);
    } catch {
      setError("Không lưu được giấy vì trình duyệt hết chỗ hoặc đang chặn lưu trữ.");
      setBusy(false);
    }
  };

  const remove = async (sheet: Sheet) => {
    setError("");
    try {
      await onRemove(sheet);
    } catch {
      setError("Không xoá được giấy này. Hãy thử lại.");
    }
  };

  return (
    <div
      className="no-print wg-modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !editing) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="wg-sheets-title" className={`wg-modal-dialog ${editing ? "wide" : ""}`}>
        <div className="wg-modal-head">
          <h2 id="wg-sheets-title">{editing ? "Căn ô cho khớp ảnh" : "Giấy của tôi"}</h2>
          <button ref={closeRef} className="wg-btn quiet icon" onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        <div className={`wg-modal-body ${editing ? "wg-sheet-body" : ""}`}>
          {error && (
            <p className="wg-hint bad" role="alert">
              {error}
            </p>
          )}
          {editing ? (
            <SheetEditor
              key={editing.record.id}
              url={editing.url}
              width={editing.record.width}
              height={editing.record.height}
              initialName={editing.record.name}
              initialGrid={editing.record.grid}
              saving={busy}
              onSave={(name, grid) => void save(name, grid)}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <>
              <p className="wg-hint">
                Tải lên ảnh tờ giấy có ô, căn ô một lần, rồi viết thẳng lên đó. Ảnh nên phẳng và thẳng: bản scan hoặc ảnh chụp màn hình là tốt nhất. Ảnh chỉ lưu trên trình duyệt này.
              </p>
              <button
                type="button"
                className={`wg-drop ${dragOver ? "over" : ""}`}
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void addFile(e.dataTransfer.files[0]);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
              >
                <Icon name="image" />
                <span>{busy ? "Đang đọc ảnh…" : "Thêm ảnh giấy"}</span>
                <small>Chọn tệp, kéo thả, hoặc dán bằng Ctrl/Cmd+V</small>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  void addFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <ul className="wg-sheets">
                {sheets.map((s) => (
                  <li key={s.id}>
                    <img src={s.url} alt="" />
                    <div>
                      <strong>{s.name}</strong>
                      <small>
                        {s.grid.cols} cột, {s.grid.rows} dòng, {cellsPerSheet(s.grid)} ô
                      </small>
                      <div className="wg-actions">
                        <button className="wg-btn small on" onClick={() => onUse(s.id)}>
                          {s.id === activeId ? "Đang dùng" : "Dùng giấy này"}
                        </button>
                        <button className="wg-btn small" onClick={() => setEditing({ record: s, url: s.url, isNew: false })}>
                          Căn lại ô
                        </button>
                        {deleting === s.id ? (
                          <button className="wg-btn small danger solid" onClick={() => void remove(s)}>
                            Xoá hẳn
                          </button>
                        ) : (
                          <button className="wg-btn small danger" onClick={() => setDeleting(s.id)}>
                            Xoá
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
