export interface SwitchProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Công tắc bật/tắt: chữ bên trái, nút gạt bên phải, bấm vào đâu trên dòng cũng được. */
export default function Switch({ label, hint, checked, onChange }: SwitchProps) {
  return (
    <label className="wg-switch">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
