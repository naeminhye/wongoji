import { useState } from "react";
import { fmtClock, nowMs, secsLeft } from "../lib/time";
import { useSecsLeft } from "../lib/useSecsLeft";
import Icon from "./Icon";

export interface TimerPanelProps {
  totalSecs: number;
}

/** Đồng hồ đếm ngược của Viết tự do — bắt đầu / tạm dừng / đặt lại. */
export default function TimerPanel({ totalSecs }: TimerPanelProps) {
  const [left, setLeft] = useState(totalSecs);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const ticking = useSecsLeft(endsAt, () => {
    setEndsAt(null);
    setLeft(0);
  });
  const secs = Math.min(ticking ?? left, left);

  const toggle = () => {
    if (endsAt !== null) {
      setLeft(secsLeft(endsAt, nowMs()));
      setEndsAt(null);
    } else {
      setEndsAt(nowMs() + left * 1000);
    }
  };

  return (
    <div className="wg-timer">
      <span className={`wg-clock ${secs === 0 ? "low" : ""}`}>{fmtClock(secs)}</span>
      <button className="wg-btn" onClick={toggle} disabled={secs === 0}>
        <Icon name={endsAt !== null ? "pause" : "play"} />
        {endsAt !== null ? "Tạm dừng" : "Bấm giờ"}
      </button>
      <button
        className="wg-btn quiet icon"
        aria-label="Đặt lại"
        title="Đặt lại"
        onClick={() => {
          setEndsAt(null);
          setLeft(totalSecs);
        }}
      >
        <Icon name="reset" />
      </button>
    </div>
  );
}
