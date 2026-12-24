import type { ReactNode } from "react";
import type { EssayIssue, EssaySpot } from "../lib/essayCheck";

export interface ReviewPanelProps {
  issues: EssayIssue[];
  /** các chỗ layout engine đã tự chỉnh theo quy tắc 원고지 */
  fixes: Record<string, number>;
  empty: boolean;
  onJump: (spot: EssaySpot) => void;
  header?: ReactNode;
}

/**
 * Bảng Rà soát: các lỗi hình thức bắt được bằng quy tắc (lib/essayCheck.ts).
 * Bấm vào một chỗ để bôi chọn đúng đoạn đó trên trang giấy.
 */
export default function ReviewPanel({ issues, fixes, empty, onJump, header }: ReviewPanelProps) {
  const fixEntries = Object.entries(fixes);
  return (
    <div>
      {header}
      {empty ? (
        <p className="wg-hint">Viết vài câu trên giấy rồi quay lại đây. Bảng này tìm đuôi câu văn nói, từ khẩu ngữ, lỗi cách chữ và các lỗi độ dài, bố cục.</p>
      ) : issues.length === 0 ? (
        <p className="wg-review-clean">Không tìm thấy lỗi hình thức nào.</p>
      ) : (
        <ul className="wg-issues">
          {issues.map((issue) => (
            <li key={issue.id} className={issue.level}>
              <h3>
                {issue.title}
                {issue.level === "note" && <small>nên xem lại</small>}
              </h3>
              <p>{issue.hint}</p>
              {issue.spots.length > 0 && (
                <div className="wg-spots">
                  {issue.spots.map((s) => (
                    <button key={s.from} onClick={() => onJump(s)} title="Tới chỗ này trên giấy">
                      {s.text.trim() || "dòng trống"}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {fixEntries.length > 0 && (
        <div className="wg-autofix">
          <h3>Quy tắc 원고지 đã tự chỉnh</h3>
          <ul>
            {fixEntries.map(([k, n]) => (
              <li key={k}>
                {k}, {n} lần
              </li>
            ))}
          </ul>
        </div>
      )}

      {!empty && <p className="wg-hint">Bảng này chỉ dò theo quy tắc có sẵn, không chấm ngữ pháp, từ vựng hay nội dung.</p>}
    </div>
  );
}
