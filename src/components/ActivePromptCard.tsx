import { DEFAULT_PROMPT_TITLE, type WongojiPrompt } from "../data/prompts";

export interface ActivePromptCardProps {
  prompt: WongojiPrompt;
  /** có → bấm vào ảnh để xem lớn; bản in không truyền nên ảnh là ảnh thường */
  onZoom?: (index: number) => void;
}

/**
 * Nội dung đề đang dùng. Hiện ở hai nơi: tab Đề bài cạnh trang giấy, và phía
 * trên bài khi in (đề dạng ảnh cần nhìn lại được ngay trên bản in).
 */
export default function ActivePromptCard({ prompt, onZoom }: ActivePromptCardProps) {
  const images = prompt.imageDataUrls ?? [];
  // tiêu đề tự đặt ("Đề tự nhập") không nói thêm gì khi đã có ảnh đề ngay bên dưới
  const title = images.length > 0 && prompt.title === DEFAULT_PROMPT_TITLE ? "" : prompt.title;
  return (
    <article className="wg-prompt">
      {title && <h2 lang="ko">{title}</h2>}

      {/* Văn bản luôn đứng trước, ảnh đứng sau — đề có thể có cả hai cùng lúc */}
      {prompt.body && <pre lang="ko">{prompt.body}</pre>}
      {images.map((src, i) => {
        const img = <img key={i} src={src} alt={`${prompt.title || "Đề bài"}, ảnh ${i + 1}/${images.length}`} />;
        return onZoom ? (
          <button key={i} className="wg-prompt-image" title="Bấm để xem lớn" onClick={() => onZoom(i)}>
            {img}
          </button>
        ) : (
          img
        );
      })}
      {prompt.vn && <p>{prompt.vn}</p>}
    </article>
  );
}
