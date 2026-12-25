import { useCallback, useEffect, useState } from "react";
import { deleteSheet, listSheets, putSheet, type SheetRecord } from "./sheetStore";

/** Tờ giấy kèm địa chỉ tạm để đưa vào <img>. */
export interface Sheet extends SheetRecord {
  url: string;
}

/** url chỉ sống trong phiên này, không cất */
function withoutUrl(record: SheetRecord): SheetRecord {
  const { url: _url, ...stored } = record as Sheet;
  return stored;
}

/** Danh sách "Giấy của tôi". `save`/`remove` ném lỗi khi trình duyệt không cho ghi. */
export function useSheets() {
  const [sheets, setSheets] = useState<Sheet[]>([]);

  useEffect(() => {
    let alive = true;
    listSheets()
      .then((list) => {
        if (alive) setSheets(list.map((s) => ({ ...s, url: URL.createObjectURL(s.image) })));
      })
      .catch(() => {
        /* trình duyệt chặn IndexedDB: coi như chưa có tờ nào, lúc lưu sẽ báo */
      });
    return () => {
      alive = false;
    };
  }, []);

  const save = useCallback(async (record: SheetRecord) => {
    await putSheet(withoutUrl(record));
    setSheets((prev) => {
      const old = prev.find((s) => s.id === record.id);
      // sửa lưới không đổi ảnh → giữ nguyên url để ảnh không nháy
      if (old) return prev.map((s) => (s === old ? { ...record, url: old.url } : s));
      return [{ ...record, url: URL.createObjectURL(record.image) }, ...prev];
    });
  }, []);

  /** Đổi có hiệu lực ngay rồi mới ghi: bật công tắc xong bấm in liền phải ra đúng bản vừa chọn. */
  const setPrintPrompt = useCallback(async (sheet: Sheet, printPrompt: boolean) => {
    const next = { ...sheet, printPrompt };
    setSheets((prev) => prev.map((s) => (s.id === sheet.id ? next : s)));
    await putSheet(withoutUrl(next));
  }, []);

  const remove = useCallback(async (sheet: Sheet) => {
    await deleteSheet(sheet.id);
    setSheets((prev) => prev.filter((s) => s.id !== sheet.id));
    URL.revokeObjectURL(sheet.url);
  }, []);

  return { sheets, save, setPrintPrompt, remove };
}
