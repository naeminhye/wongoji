import type { PracticeMode } from "../lib/storage";

export interface PracticeModeToggleProps {
  value: PracticeMode;
  onChange: (v: PracticeMode) => void;
}

/** Luyện tập (có nháp, cụm từ, rà soát) hay Thi thử (một mốc giờ, không trợ giúp). Chỉ có ở câu 53/54. */
export default function PracticeModeToggle({ value, onChange }: PracticeModeToggleProps) {
  return (
    <div className="wg-segment" role="group" aria-label="Chọn luyện tập hoặc thi thử">
      <button aria-pressed={value === "training"} title="Có nháp, cụm từ gợi ý và rà soát trong lúc viết" onClick={() => onChange("training")}>
        Luyện tập
      </button>
      <button aria-pressed={value === "test"} title="Một mốc giờ, không tạm dừng, không trợ giúp cho tới khi nộp bài" onClick={() => onChange("test")}>
        Thi thử
      </button>
    </div>
  );
}
