export const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL", "UNICA"];

interface SizeSelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
}

export default function SizeSelect({
  name,
  value,
  defaultValue,
  onChange,
  className = "",
  disabled = false,
  required = false,
  id,
}: SizeSelectProps) {
  return (
    <select
      id={id || name}
      name={name}
      value={value}
      defaultValue={defaultValue}
      onChange={(e) => onChange?.(e.target.value)}
      disabled={disabled}
      required={required}
      className={`block w-full rounded-xl border border-card-border bg-card py-2 px-3 text-foreground shadow-sm focus:ring-2 focus:ring-foreground sm:text-sm transition-all ${className}`}
    >
      <option value="">— Ninguna —</option>
      {PRODUCT_SIZES.map((size) => (
        <option key={size} value={size}>
          {size}
        </option>
      ))}
    </select>
  );
}
