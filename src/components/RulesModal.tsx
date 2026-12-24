import { useEffect, useRef, useState } from "react";
import { PROOF_RULES, RULE_SECTIONS } from "../data/rules";
import Icon from "./Icon";
import ProofMark from "./ProofMark";
import RuleStrip from "./RuleStrip";

export interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const PROOF_ID = "proof";
const TABS = [...RULE_SECTIONS.map((s) => ({ id: s.id, label: s.label })), { id: PROOF_ID, label: "Ký hiệu sửa bài" }];

/**
 * Bảng "Quy tắc 원고지": mỗi quy tắc đi kèm ví dụ vẽ trên ô giấy. Đóng bằng nút
 * đóng, bấm ra ngoài, hoặc Esc. Chỉ mở khi người dùng bấm nút trên header, và
 * nhớ mục đang xem trong lúc viết để mở lại là tra tiếp được ngay.
 */
export default function RulesModal({ open, onClose }: RulesModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState(TABS[0].id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeBtnRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const section = RULE_SECTIONS.find((s) => s.id === tab);

  return (
    <div
      className="no-print wg-modal-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="wg-rules-title" className="wg-modal-dialog wide">
        <div className="wg-modal-head">
          <h2 id="wg-rules-title">Quy tắc 원고지</h2>
          <button ref={closeBtnRef} className="wg-btn quiet icon" onClick={onClose} aria-label="Đóng">
            <Icon name="close" />
          </button>
        </div>
        <div className="wg-rules-tabs">
          <div className="wg-segment" role="group" aria-label="Nhóm quy tắc">
            {TABS.map((t) => (
              <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* key: đổi mục thì cuộn về đầu */}
        <div className="wg-modal-body" key={tab} tabIndex={0} role="region" aria-label={TABS.find((t) => t.id === tab)?.label}>
          {section ? (
            <>
              <p className="wg-hint">Ô tô xanh là chỗ quy tắc đang nói tới, ô tô đỏ là chỗ viết sai.</p>
              {section.rules.map((r) => (
                <section key={r.ko} className="wg-rule">
                  <div>
                    <h3>{r.title}</h3>
                    <p className="ko" lang="ko">
                      {r.ko}
                    </p>
                    <p>{r.detail}</p>
                    {r.note && <p className="note">{r.note}</p>}
                  </div>
                  <div className="wg-rule-examples">
                    {r.examples.map((ex, i) => (
                      <RuleStrip key={i} example={ex} />
                    ))}
                  </div>
                </section>
              ))}
            </>
          ) : (
            <>
              <p className="wg-hint">Các ký hiệu 교정부호 dùng để sửa bài viết tay. Hình đầu là bài kèm ký hiệu, hình sau là kết quả.</p>
              {PROOF_RULES.map((r) => (
                <section key={r.ko} className="wg-rule proof">
                  <div>
                    <h3>{r.title}</h3>
                    <p className="ko" lang="ko">
                      {r.ko}
                    </p>
                  </div>
                  <ProofMark rows={r.before} ink={r.ink} insert={r.insert} label={`Trước khi sửa: ${r.before.join(" / ").replaceAll("||", " ").replaceAll("|", "")}`} />
                  <ProofMark rows={r.after} label={`Sau khi sửa: ${r.after.join(" / ").replaceAll("||", " ").replaceAll("|", "")}`} />
                </section>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
