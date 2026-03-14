import { PRODUCT_COLORS } from "@/lib/catalog-constants";

interface ColorSelectProps {
  name?: string;
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (value: string) => void;
  className?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  required?: boolean;
}

/**
 * A reusable select for product colors.
 */
export default function ColorSelect({
  name,
  defaultValue,
  value,
  onChange,
  className = "",
  size = "md",
  disabled = false,
  required = false,
}: ColorSelectProps) {
  const solidColors = Object.entries(PRODUCT_COLORS).filter(
    ([, hex]) => hex !== "animal-print",
  );
  const printEntry = Object.entries(PRODUCT_COLORS).find(
    ([, hex]) => hex === "animal-print",
  );

  const padding = size === "sm" ? "py-1 px-2" : "py-2 px-3";
  const baseClass = `block w-full rounded-xl border border-card-border ${padding} text-foreground shadow-sm focus:ring-2 focus:ring-foreground sm:text-sm transition-all`;

  return (
    <select
      name={name}
      defaultValue={defaultValue ? defaultValue.toUpperCase() : undefined}
      value={value ? value.toUpperCase() : undefined}
      onChange={(e) => onChange?.(e.target.value)}
      disabled={disabled}
      required={required}
      className={`${baseClass} ${className} ${disabled ? "opacity-60 cursor-not-allowed bg-neutral-100/50 dark:bg-neutral-900/50" : "bg-card"}`}
    >
      <option value="">{required ? "— Seleccionar color * —" : "— Sin color —"}</option>
      {solidColors.map(([key]) => (
        <option key={key} value={key.toUpperCase()}>
          {key}
        </option>
      ))}
      {printEntry && (
        <option key={printEntry[0]} value={printEntry[0].toUpperCase()}>
          Print / Animal print
        </option>
      )}
    </select>
  );
}
