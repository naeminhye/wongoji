/**
 * Font cho nội dung trang giấy 원고지. Gowun Batang đi kèm app (nạp ở
 * main.tsx), các font còn lại lấy từ Google Fonts (index.html). Gowun Batang là mặc định (nét bút thư pháp nhẹ, dễ đọc khi
 * luyện thi); các font còn lại người dùng có thể tự đổi qua dropdown trên
 * header, gồm cả vài font kiểu viết tay để luyện cho vui.
 */
export interface FontOption {
  id: string;
  label: string;
  /** family CSS đầy đủ kèm fallback */
  family: string;
  /** bù cỡ chữ: cùng một font-size, chữ viết tay vẽ ra chỉ to bằng 50–70% chữ
   * có chân. Số này đưa các font về gần cùng cỡ nhìn thấy mà âm tiết cao nhất
   * vẫn nằm trong ô (đo bằng canvas trên các âm tiết thường gặp). */
  scale: number;
}

export const FONT_OPTIONS: FontOption[] = [
  { id: "gowun-batang", label: "Gowun Batang", family: "'Gowun Batang', 'Nanum Myeongjo', serif", scale: 1 },
  { id: "noto-serif-kr", label: "Noto Serif KR", family: "'Noto Serif KR', serif", scale: 1 },
  { id: "gothic-a1", label: "Gothic A1", family: "'Gothic A1', 'Apple SD Gothic Neo', sans-serif", scale: 1 },
  { id: "nanum-pen-script", label: "Nanum Pen Script", family: "'Nanum Pen Script', cursive", scale: 1.38 },
  { id: "dongle", label: "Dongle", family: "'Dongle', sans-serif", scale: 1.55 },
  { id: "gamja-flower", label: "Gamja Flower", family: "'Gamja Flower', cursive", scale: 1.22 },
  { id: "hi-melody", label: "Hi Melody", family: "'Hi Melody', cursive", scale: 1.28 },
  { id: "cute-font", label: "Cute Font", family: "'Cute Font', cursive", scale: 1.45 },
];

export const DEFAULT_FONT_ID = "gowun-batang";

export function resolveFont(id: string): FontOption {
  return FONT_OPTIONS.find((f) => f.id === id) ?? FONT_OPTIONS[0];
}
