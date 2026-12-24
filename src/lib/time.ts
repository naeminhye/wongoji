/** mm:ss */
export function fmtClock(s: number): string {
  const v = Math.max(s, 0);
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
}

/** Mốc hiện tại — chỉ gọi trong trình xử lý sự kiện, không gọi lúc render. */
export const nowMs = () => Date.now();

/**
 * Số giây còn lại tính theo MỐC kết thúc, không phải đếm số lần setInterval
 * chạy: trình duyệt bóp interval của tab nền xuống còn 1 lần/phút, nên kiểu
 * "mỗi tick trừ 1" sẽ chạy chậm hơn giờ thật khi người dùng chuyển tab.
 */
export function secsLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}
