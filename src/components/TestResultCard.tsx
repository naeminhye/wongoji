import { fmtClock } from "../lib/time";

export interface TestResultCardProps {
  counted: number;
  min: number;
  max: number;
  timeUsedSecs: number;
}

/** Kết quả sau khi nộp bài Thi thử — phần lỗi cụ thể nằm ngay dưới, trong ReviewPanel. */
export default function TestResultCard({ counted, min, max, timeUsedSecs }: TestResultCardProps) {
  const inRange = counted >= min && counted <= max;
  return (
    <dl className="wg-result">
      <div>
        <dt>Độ dài</dt>
        <dd className={inRange ? "ok" : "bad"}>
          {counted}자 <small>{inRange ? "đạt" : `cần ${min}~${max}`}</small>
        </dd>
      </div>
      <div>
        <dt>Thời gian dùng</dt>
        <dd>{fmtClock(timeUsedSecs)}</dd>
      </div>
    </dl>
  );
}
