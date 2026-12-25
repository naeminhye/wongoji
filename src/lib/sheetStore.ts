/* ────────────────────────────────────────────────────────────────────────────
   Kho "Giấy của tôi" trong IndexedDB. Không dùng localStorage như phần còn lại
   vì ảnh sẽ chiếm hết ~5MB và đẩy mất chỗ lưu bài viết. Ảnh ở lại trên máy
   người dùng, không gửi đi đâu.
   ──────────────────────────────────────────────────────────────────────────── */
import { parseGrid, type SheetGrid } from "./sheetGrid";

export interface SheetRecord {
  id: string;
  name: string;
  createdAt: number;
  image: Blob;
  /** cỡ ảnh (px) — cần để biết tỉ lệ trang trước khi ảnh tải xong */
  width: number;
  height: number;
  grid: SheetGrid;
  /** in kèm đề bài khi dùng tờ này; bỏ trống = không, vì ảnh thường đã có sẵn đề */
  printPrompt?: boolean;
}

const DB = "wg-sheets";
const STORE = "sheets";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Chạy một thao tác và đợi cả giao dịch ghi xong (hết dung lượng chỉ báo ở bước này). */
async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = op(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error ?? req.error);
    });
  } finally {
    db.close();
  }
}

export async function listSheets(): Promise<SheetRecord[]> {
  const all = await run<unknown[]>("readonly", (s) => s.getAll());
  return all
    .flatMap((v): SheetRecord[] => {
      const r = v as SheetRecord;
      const grid = parseGrid(r.grid);
      if (!grid || !(r.image instanceof Blob) || !(r.width > 0) || !(r.height > 0)) return [];
      return [{ ...r, grid }];
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

export const putSheet = (record: SheetRecord) => run("readwrite", (s) => s.put(record));
export const deleteSheet = (id: string) => run("readwrite", (s) => s.delete(id));

/** đủ nét để in A4 (~210 dpi) mà không giữ nguyên ảnh chụp 12MP */
const MAX_SIDE = 2400;

/** Đọc tệp ảnh, thu nhỏ nếu quá lớn. Ném lỗi khi tệp không phải ảnh đọc được. */
export async function prepareImage(file: Blob): Promise<Pick<SheetRecord, "image" | "width" | "height">> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error("image has no size");
    const scale = MAX_SIDE / Math.max(w, h);
    if (scale >= 1) return { image: file, width: w, height: h };
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d canvas");
    ctx.fillStyle = "#fff"; // JPEG không có nền trong suốt
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const image = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.9),
    );
    return { image, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
