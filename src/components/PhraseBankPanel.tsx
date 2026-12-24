import { PHRASE_BANK } from "../data/phraseBank";
import Icon from "./Icon";

export interface PhraseBankPanelProps {
  mode: "q53" | "q54";
  onInsert: (phraseKr: string) => void;
}

/**
 * Cụm từ theo dạng đề — câu 53 (mô tả số liệu) và 54 (nghị luận) có bộ riêng.
 * "Thêm vào nháp" nối cụm từ vào cuối ô Nháp, không chèn thẳng vào bài, để
 * người học tự viết lại.
 */
export default function PhraseBankPanel({ mode, onInsert }: PhraseBankPanelProps) {
  return (
    <div>
      {PHRASE_BANK[mode].map((cat) => (
        <section key={cat.id} className="wg-phrases">
          <h3>{cat.label}</h3>
          <ul>
            {cat.phrases.map((p) => (
              <li key={p.kr}>
                <div>
                  <span lang="ko">{p.kr}</span>
                  <small>{p.vn}</small>
                </div>
                <button className="wg-btn quiet icon" title="Thêm vào nháp" onClick={() => onInsert(p.kr)} aria-label={`Thêm vào nháp: ${p.kr}`}>
                  <Icon name="plus" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
