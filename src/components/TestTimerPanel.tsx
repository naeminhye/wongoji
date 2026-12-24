import type { TestState } from "../lib/storage";
import { fmtClock } from "../lib/time";
import { useSecsLeft } from "../lib/useSecsLeft";

export interface TestTimerPanelProps {
  test: TestState;
  totalSecs: number;
  canStart: boolean;
  onStart: () => void;
  onSubmit: () => void;
  onTimeUp: () => void;
  onRetry: () => void;
}

/**
 * Đồng hồ Thi thử: một mốc giờ duy nhất, KHÔNG tạm dừng được sau khi bắt đầu.
 * Giờ tính theo mốc kết thúc đã lưu nên chuyển tab hay tải lại trang vẫn chạy
 * tiếp đúng như phòng thi.
 */
export default function TestTimerPanel({ test, totalSecs, canStart, onStart, onSubmit, onTimeUp, onRetry }: TestTimerPanelProps) {
  const ticking = useSecsLeft(test.status === "running" ? test.endsAt : null, onTimeUp);
  const secs = test.status === "done" ? test.left : Math.min(ticking ?? totalSecs, totalSecs);
  const warning = test.status !== "running" ? "" : secs <= 60 ? "Còn dưới 1 phút" : secs <= 300 ? "Còn dưới 5 phút" : "";

  return (
    <div className="wg-timer">
      <span className="wg-timer-note" role="status">
        {test.status === "done" ? "Đã nộp bài" : warning}
      </span>
      <span className={`wg-clock ${warning ? "low" : ""}`}>{fmtClock(secs)}</span>
      {test.status === "idle" && (
        <button className="wg-btn on" onClick={onStart} disabled={!canStart}>
          Bắt đầu làm bài
        </button>
      )}
      {test.status === "running" && (
        <button className="wg-btn on" onClick={onSubmit}>
          Nộp bài
        </button>
      )}
      {test.status === "done" && (
        <button className="wg-btn" onClick={onRetry}>
          Làm lại
        </button>
      )}
    </div>
  );
}
