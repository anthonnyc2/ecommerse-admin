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
      className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white"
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
