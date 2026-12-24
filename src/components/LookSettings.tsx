import { CELL_STYLE_OPTIONS, type CellStyle } from "../data/cellStyle";
import { FONT_OPTIONS } from "../data/fonts";
import { COLOR_OPTIONS, type ColorId } from "../data/inkColors";

export type Theme = "light" | "dark";

export interface Look {
  fontId: string;
  cellStyle: CellStyle;
  lineColorId: ColorId;
  inkColorId: ColorId;
  showRaw: boolean;
}

export interface LookSettingsProps {
  look: Look;
  theme: Theme;
  onLook: (patch: Partial<Look>) => void;
  onTheme: (theme: Theme) => void;
}

function Swatches({ label, value, onChange }: { label: string; value: ColorId; onChange: (id: ColorId) => void }) {
  return (
    <fieldset className="wg-field">
      <legend>{label}</legend>
      <div className="wg-swatches">
        {COLOR_OPTIONS.map((c) => (
          <button key={c.id} style={{ background: c.bold }} aria-label={c.label} title={c.label} aria-pressed={value === c.id} onClick={() => onChange(c.id)} />
        ))}
      </div>
    </fieldset>
  );
}

/** Mọi tuỳ chọn hiển thị gom vào một chỗ — đặt một lần rồi thôi, không cần nằm sẵn trên header. */
export default function LookSettings({ look, theme, onLook, onTheme }: LookSettingsProps) {
  return (
    <>
      <label className="wg-field">
        <span>Kiểu chữ trên giấy</span>
        <select className="wg-select" value={look.fontId} onChange={(e) => onLook({ fontId: e.target.value })}>
          {FONT_OPTIONS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      <label className="wg-field">
        <span>Kiểu ô</span>
        <select className="wg-select" value={look.cellStyle} onChange={(e) => onLook({ cellStyle: e.target.value as CellStyle })}>
          {CELL_STYLE_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <small>{CELL_STYLE_OPTIONS.find((o) => o.id === look.cellStyle)?.desc}</small>
      </label>
      <Swatches label="Màu đường kẻ" value={look.lineColorId} onChange={(lineColorId) => onLook({ lineColorId })} />
      <Swatches label="Màu chữ" value={look.inkColorId} onChange={(inkColorId) => onLook({ inkColorId })} />
      <fieldset className="wg-field">
        <legend>Giao diện</legend>
        <div className="wg-segment">
          <button aria-pressed={theme === "light"} onClick={() => onTheme("light")}>
            Sáng
          </button>
          <button aria-pressed={theme === "dark"} onClick={() => onTheme("dark")}>
            Tối
          </button>
        </div>
      </fieldset>
      <label className="wg-check">
        <input type="checkbox" checked={look.showRaw} onChange={(e) => onLook({ showRaw: e.target.checked })} />
        Hiện thêm ô nhập văn bản thường dưới trang giấy
      </label>
    </>
  );
}
