import { useRef, useState, type ClipboardEvent } from "react";
import { DEFAULT_PROMPT_TITLE, SAMPLES_ENABLED, type WongojiPrompt } from "../data/prompts";
import Icon from "./Icon";

export interface PromptPanelProps {
  samples: WongojiPrompt[];
  active: WongojiPrompt | null;
  /** id các đề đã có bài cất — đánh dấu trong danh sách */
  writtenIds: Set<string>;
  onActivate: (prompt: WongojiPrompt) => void;
  onRandom: () => void;
  /** có đề đang dùng → cho quay lại mà không đổi */
  onCancel?: () => void;
}

type Tab = "sample" | "input";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** so khớp không phân biệt hoa thường và dấu tiếng Việt ("that bai" → "thất bại") */
const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

const isCustom = (p: WongojiPrompt | null) => p !== null && p.id.startsWith("custom-");

/**
 * Chọn đề. "Đề mẫu" (chỉ khi SAMPLES_ENABLED) là mặc định: bấm một đề là dùng ngay. "Đề của bạn" nhận cả
 * chữ lẫn nhiều ảnh cùng lúc (chọn tệp, kéo-thả, dán); nếu đang dùng đề tự nhập
 * thì form mở sẵn nội dung đó để sửa, và sửa đề không đụng tới bài đang viết.
 */
export default function PromptPanel({ samples, active, writtenIds, onActivate, onRandom, onCancel }: PromptPanelProps) {
  const editing = isCustom(active) ? active : null;
  const [tab, setTab] = useState<Tab>(editing || !SAMPLES_ENABLED ? "input" : "sample");
  const [query, setQuery] = useState("");

  const [title, setTitle] = useState(editing && editing.title !== DEFAULT_PROMPT_TITLE ? editing.title : "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [vn, setVn] = useState(editing?.vn ?? "");
  const [images, setImages] = useState<string[]>(editing?.imageDataUrls ?? []);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const q = fold(query.trim());
  const shown = q === "" ? samples : samples.filter((s) => fold(`${s.title} ${s.body} ${s.vn}`).includes(q));

  const addImages = async (files: File[]) => {
    const urls = await Promise.all(files.filter((f) => f.type.startsWith("image/")).map(readFileAsDataUrl));
    setImages((prev) => [...prev, ...urls]);
  };

  const onPaste = (e: ClipboardEvent) => {
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return; // dán chữ: để ô nhập tự xử lý
    e.preventDefault();
    void addImages(files);
  };

  const submit = () => {
    const hasText = body.trim().length > 0;
    const hasImages = images.length > 0;
    onActivate({
      id: editing?.id ?? `custom-${Date.now()}`,
      source: hasText && hasImages ? "mixed" : hasImages ? "image" : "text",
      title: title.trim() || DEFAULT_PROMPT_TITLE,
      body: body.trim(),
      vn: vn.trim(),
      imageDataUrls: hasImages ? images : undefined,
    });
  };

  return (
    <div>
      <div className="wg-picker-head">
        {SAMPLES_ENABLED ? (
          <div className="wg-segment" role="group" aria-label="Nguồn đề">
            <button aria-pressed={tab === "sample"} onClick={() => setTab("sample")}>
              Đề mẫu
            </button>
            <button aria-pressed={tab === "input"} onClick={() => setTab("input")}>
              Đề của bạn
            </button>
          </div>
        ) : (
          <h2>{editing ? "Sửa đề" : "Nhập đề của bạn"}</h2>
        )}
        {onCancel && (
          <button className="wg-btn small quiet" onClick={onCancel}>
            Giữ đề cũ
          </button>
        )}
      </div>

      {tab === "sample" ? (
        <>
          <div className="wg-picker-search">
            <input className="wg-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Tìm trong ${samples.length} đề`} aria-label="Tìm đề mẫu" />
            <button className="wg-btn" onClick={onRandom}>
              <Icon name="shuffle" />
              Đề ngẫu nhiên
            </button>
          </div>
          {shown.length === 0 ? (
            <p className="wg-hint">Không có đề nào khớp “{query.trim()}”. Thử từ khoá khác, hoặc nhập đề ở mục Đề của bạn.</p>
          ) : (
            <ul className="wg-picker-list">
              {shown.map((s) => (
                <li key={s.id}>
                  <button className={active?.id === s.id ? "current" : ""} onClick={() => onActivate(s)}>
                    <span lang="ko">{s.title}</span>
                    {active?.id === s.id ? <em>Đang dùng</em> : writtenIds.has(s.id) && <em>Đã viết</em>}
                    <small>{s.vn}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div className="wg-custom" onPaste={onPaste}>
          <input className="wg-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tiêu đề (không bắt buộc)" aria-label="Tiêu đề" />
          <textarea id="wg-prompt-body" className="wg-input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Dán hoặc gõ đề tiếng Hàn. Có thể bỏ trống nếu dùng ảnh." aria-label="Nội dung đề" rows={6} />

          {images.length > 0 && (
            <div className="wg-thumbs">
              {images.map((src, i) => (
                <div key={i}>
                  <img src={src} alt={`Ảnh đề ${i + 1}`} />
                  <button type="button" aria-label={`Xoá ảnh ${i + 1}`} onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}>
                    <Icon name="close" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            className={`wg-drop ${dragOver ? "over" : ""}`}
            onClick={() => fileRef.current?.click()}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void addImages(Array.from(e.dataTransfer.files));
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
          >
            <Icon name="image" />
            <span>{images.length > 0 ? "Thêm ảnh khác" : "Thêm ảnh đề"}</span>
            <small>Chọn tệp, kéo thả, hoặc dán bằng Ctrl/Cmd+V</small>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              void addImages(Array.from(e.target.files ?? []));
              e.target.value = ""; // cho phép chọn lại đúng tệp vừa xoá
            }}
          />

          <textarea className="wg-input" value={vn} onChange={(e) => setVn(e.target.value)} placeholder="Ghi chú hoặc bản dịch của bạn (không bắt buộc)" aria-label="Ghi chú" rows={2} />
          <button className="wg-btn on" disabled={body.trim() === "" && images.length === 0} onClick={submit}>
            {editing ? "Lưu đề" : "Dùng đề này"}
          </button>
        </div>
      )}
    </div>
  );
}
