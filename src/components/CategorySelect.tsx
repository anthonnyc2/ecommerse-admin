import { PRODUCT_CATEGORIES } from "@/lib/catalog-constants";

interface CategorySelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
}

export default function CategorySelect({
  name,
  value,
  defaultValue,
  onChange,
  required = false
}: CategorySelectProps) {
  return (
    <select
      name={name}
      id={name}
      value={value}
      defaultValue={defaultValue}
      onChange={(e) => onChange?.(e.target.value)}
      required={required}
      className="block w-full rounded-xl border border-card-border bg-card py-2 px-3 text-foreground shadow-sm focus:ring-2 focus:ring-foreground sm:text-sm transition-all"
    >
      <option value="">Selecciona una categoría</option>
      {PRODUCT_CATEGORIES.map((cat) => (
        <option key={cat} value={cat}>
          {cat}
        </option>
      ))}
    </select>
  );
}
