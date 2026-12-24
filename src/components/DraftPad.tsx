import { DRAFT_PLACEHOLDER } from "../data/draftTemplates";

export interface DraftPadProps {
  mode: "q53" | "q54" | "free";
  value: string;
  onChange: (value: string) => void;
}

/**
 * Nháp & dàn ý — tách hẳn khỏi trang giấy: không đếm 자, không tự chảy vào bài
 * (người học đọc rồi viết lại, để rèn phản xạ viết thật). Một ô tự do duy nhất;
 * cấu trúc gợi ý chỉ nằm trong placeholder vì đề nào cũng có thể khác khung.
 */
export default function DraftPad({ mode, value, onChange }: DraftPadProps) {
  return (
    <div>
      <textarea className="wg-input wg-draft" value={value} onChange={(e) => onChange(e.target.value)} placeholder={DRAFT_PLACEHOLDER[mode]} aria-label="Nháp và dàn ý" />
      <p className="wg-hint">Nháp không tính 자 và không tự chép sang bài viết.</p>
    </div>
  );
}
