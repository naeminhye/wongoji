import { CELL_STYLE_OPTIONS, type CellStyle } from "../data/cellStyle";
import { FONT_OPTIONS, resolveFont } from "../data/fonts";
import { COLOR_OPTIONS, type ColorId, resolveColor } from "../data/inkColors";
import type { Sheet } from "../lib/useSheets";
import Switch from "./Switch";

export type Theme = "light" | "dark";

export interface Look {
  fontId: string;
  cellStyle: CellStyle;
  /** tờ đang chọn trong "Giấy của tôi" */
  sheetId: string;
  /** vẽ viền ô đè lên ảnh giấy để kiểm tra đã khớp chưa */
  sheetGuides: boolean;
  /** in kèm đề bài trên giấy chuẩn; "Giấy của tôi" nhớ riêng theo từng tờ */
  printPrompt: boolean;
  lineColorId: ColorId;
  inkColorId: ColorId;
  showRaw: boolean;
}

export interface LookSettingsProps {
  look: Look;
  theme: Theme;
  sheets: Sheet[];
  onManageSheets: () => void;
  onAlignSheet: (sheet: Sheet) => void;
  onLook: (patch: Partial<Look>) => void;
  onTheme: (theme: Theme) => void;
}

function Swatches({ label, value, onChange }: { label: string; value: ColorId; onChange: (id: ColorId) => void }) {
  return (
    <div className="wg-set-row" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="wg-swatches">
        {COLOR_OPTIONS.map((c) => (
          <button key={c.id} style={{ background: c.bold }} aria-label={c.label} title={c.label} aria-pressed={value === c.id} onClick={() => onChange(c.id)} />
        ))}
      </div>
    </div>
  );
}

/** Hình thu nhỏ của từng kiểu ô, vẽ bằng đúng màu đường kẻ đang chọn. */
function StyleThumb({ id, line, soft, sheet }: { id: CellStyle; line: string; soft: string; sheet?: Sheet }) {
  if (id === "sheet" && sheet) return <img src={sheet.url} alt="" />;
  return (
    <svg viewBox="0 0 80 52" aria-hidden="true" fill="none">
      {id === "topik" && (
        <>
          <path d="M8 18h64M8 34h64M24 2v48M56 2v48" stroke={soft} />
          <path d="M8 2h64v48H8zM40 2v48" stroke={line} strokeWidth="1.5" />
        </>
      )}
      {id === "plain" && <path d="M8 3h64v12H8zM8 20h64v12H8zM8 37h64v12H8zM24 3v12M40 3v12M56 3v12M24 20v12M40 20v12M56 20v12M24 37v12M40 37v12M56 37v12" stroke={line} />}
      {id === "sheet" && (
        <>
          <rect x="20" y="3" width="40" height="46" rx="3" stroke={line} strokeWidth="1.5" strokeDasharray="4 3" />
          <path d="M40 32V19M34 25l6-6 6 6" stroke={line} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** Mọi tuỳ chọn hiển thị gom vào một chỗ — đặt một lần rồi thôi, không cần nằm sẵn trên header. */
export default function LookSettings({ look, theme, sheets, onManageSheets, onAlignSheet, onLook, onTheme }: LookSettingsProps) {
  const sheet = sheets.find((s) => s.id === look.sheetId);
  const onSheet = look.cellStyle === "sheet";
  const line = resolveColor(look.lineColorId);
  const font = resolveFont(look.fontId);

  const pickStyle = (cellStyle: CellStyle) => {
    if (cellStyle !== "sheet" || sheet) onLook({ cellStyle });
    else if (sheets.length > 0) onLook({ cellStyle, sheetId: sheets[0].id });
    else onManageSheets(); // chưa có tờ nào: tải lên trước, lưu xong mới đổi kiểu ô
  };

  return (
    <div className="wg-settings">
      <section>
        <h3>Trang giấy</h3>
        <div className="wg-style-cards" role="group" aria-label="Kiểu ô">
          {CELL_STYLE_OPTIONS.map((o) => (
            <button key={o.id} aria-pressed={look.cellStyle === o.id} onClick={() => pickStyle(o.id)}>
              <span className="wg-style-thumb">
                <StyleThumb id={o.id} line={line.bold} soft={line.soft} sheet={sheet ?? sheets[0]} />
              </span>
              {o.label}
            </button>
          ))}
        </div>
        <p className="wg-set-note">{CELL_STYLE_OPTIONS.find((o) => o.id === look.cellStyle)?.desc}</p>
        {onSheet && (
          <div className="wg-set-sheet">
            {sheets.length > 0 && (
              <select className="wg-select" aria-label="Chọn giấy" value={look.sheetId} onChange={(e) => onLook({ sheetId: e.target.value })}>
                {sheets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
            {sheet && (
              <Switch
                label="Hiện khung ô"
                hint="Vẽ viền ô lên ảnh để xem đã khớp chưa. Không in ra."
                checked={look.sheetGuides}
                onChange={(sheetGuides) => onLook({ sheetGuides })}
              />
            )}
            <div className="wg-actions">
              {sheet && (
                <button className="wg-btn small" onClick={() => onAlignSheet(sheet)}>
                  Căn lại ô
                </button>
              )}
              <button className="wg-btn small" onClick={onManageSheets}>
                Thêm hoặc xoá giấy
              </button>
            </div>
          </div>
        )}
      </section>

      <section>
        <h3>Chữ và màu</h3>
        <label className="wg-set-row">
          <span>Kiểu chữ</span>
          <select className="wg-select" value={look.fontId} onChange={(e) => onLook({ fontId: e.target.value })}>
            {FONT_OPTIONS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <p className="wg-set-sample" lang="ko" style={{ fontFamily: font.family, fontSize: 22 * font.scale, color: resolveColor(look.inkColorId).bold }}>
          지구 평균 기온
        </p>
        <Swatches label="Màu chữ" value={look.inkColorId} onChange={(inkColorId) => onLook({ inkColorId })} />
        {/* giấy tải lên đã có sẵn đường kẻ trong ảnh, màu này không có tác dụng */}
        {!onSheet && <Swatches label="Màu đường kẻ" value={look.lineColorId} onChange={(lineColorId) => onLook({ lineColorId })} />}
      </section>

      <section>
        <h3>Ứng dụng</h3>
        <div className="wg-set-row" role="group" aria-label="Giao diện">
          <span>Giao diện</span>
          <div className="wg-segment">
            <button aria-pressed={theme === "light"} onClick={() => onTheme("light")}>
              Sáng
            </button>
            <button aria-pressed={theme === "dark"} onClick={() => onTheme("dark")}>
              Tối
            </button>
          </div>
        </div>
        <Switch label="Ô nhập văn bản thường" hint="Hiện thêm một ô gõ chữ ở dưới trang giấy." checked={look.showRaw} onChange={(showRaw) => onLook({ showRaw })} />
      </section>
    </div>
  );
}
