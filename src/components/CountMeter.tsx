export interface CountMeterProps {
  /** luôn lấy từ `countWongoji()`, không phải `.counted` của lưới đang vẽ —
   * số cột trên màn hình đổi thì số 자 vẫn phải đứng yên */
  counted: number;
  min: number;
  max: number;
  rowsUsed: number;
}

/**
 * Bộ đếm 자 duy nhất, vẽ thành một dải ô 원고지 được tô dần: mỗi ô là 10자 (câu
 * 53) hoặc 20자 (câu 54), phần ô viền đậm là khoảng độ dài được chấp nhận.
 */
export default function CountMeter({ counted, min, max, rowsUsed }: CountMeterProps) {
  if (max === 0) {
    return (
      <div className="wg-count">
        <strong>{counted}</strong>
        <span className="wg-count-unit">자</span>
        <span className="wg-count-note">{rowsUsed} dòng</span>
      </div>
    );
  }

  const step = max <= 300 ? 10 : 20;
  const over = counted > max;
  const ok = counted >= min && !over;
  const note = over ? `Vượt ${counted - max}자` : ok ? "Đủ độ dài" : `Còn thiếu ${min - counted}자`;

  return (
    <div className={`wg-count ${over ? "over" : ok ? "ok" : ""}`}>
      <strong>{counted}</strong>
      <span className="wg-count-unit">
        / {min}~{max}자
      </span>
      <span className="wg-count-note">{note}</span>
      <div className="wg-meter" aria-hidden="true">
        {Array.from({ length: max / step }, (_, i) => {
          const fill = Math.max(0, Math.min(1, (counted - i * step) / step));
          return (
            <span key={i} className={i * step >= min ? "goal" : ""}>
              <i style={{ width: `${fill * 100}%` }} />
            </span>
          );
        })}
      </div>
    </div>
  );
}
