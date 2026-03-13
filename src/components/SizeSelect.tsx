import { PRODUCT_SIZES } from "@/lib/catalog-constants";

interface SizeSelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

export default function SizeSelect({
  name,
  value,
  defaultValue,
  onChange,
  className = "",
  disabled = false,
  required = false
}: SizeSelectProps) {
  return (
    <select
      name={name}
      value={value}
      defaultValue={defaultValue}
      onChange={(e) => onChange?.(e.target.value)}
      disabled={disabled}
      required={required}
      className={`block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white ${className}`}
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
