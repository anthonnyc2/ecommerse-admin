import { PRODUCT_COLORS } from "@/lib/colors";

interface ColorSelectProps {
  name: string;
  defaultValue?: string | null;
  className?: string;
}

/**
 * A reusable select for product colors.
 * Renders a small color swatch circle + label for each option,
 * using a custom optgroup for the special "Print" pattern.
 */
export default function ColorSelect({
  name,
  defaultValue,
  className = "",
}: ColorSelectProps) {
  const solidColors = Object.entries(PRODUCT_COLORS).filter(
    ([, hex]) => hex !== "animal-print",
  );
  const printEntry = Object.entries(PRODUCT_COLORS).find(
    ([, hex]) => hex === "animal-print",
  );

  const baseClass =
    "block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white";

  return (
    <select
      name={name}
      defaultValue={defaultValue?.toUpperCase() ?? ""}
      className={`${baseClass} ${className}`}
    >
      <option value="">— Sin color —</option>
      {solidColors.map(([key]) => (
        <option key={key} value={key}>
          {key}
        </option>
      ))}
      {printEntry && (
        <option key={printEntry[0]} value={printEntry[0]}>
          Print / Animal print
        </option>
      )}
    </select>
  );
}
