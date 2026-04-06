export function formatVariantLabel(name: string, color?: string | null, size?: string | null) {
  const colorPart = color ? `(${color})` : "";
  const sizePart = size ? `[${size}]` : "";
  return `${name} ${colorPart} ${sizePart}`.replace(/\s+/g, " ").trim();
}

export const STYLES = {
  BG_FOREGROUND: "bg-foreground",
  BG_NEUTRAL_INPUT: "bg-neutral-50 dark:bg-neutral-900",
  TEXT_MUTED_CAPS: "text-[10px] font-bold uppercase tracking-widest text-muted",
  UI_FONT_HEAD: "font-black uppercase tracking-widest",
  ROUNDED_CARD_BORDER: "rounded-xl border border-card-border",
  TOGGLE_BG_OFF: "bg-neutral-200 dark:bg-neutral-800",
  TOGGLE_CIRCLE_ON: "bg-background translate-x-6",
  TOGGLE_CIRCLE_OFF: "bg-white dark:bg-neutral-400 translate-x-0",
  ALERT_DANGER: "bg-red-500 text-white",
  ALERT_NEUTRAL: "bg-neutral-100 dark:bg-neutral-800 text-foreground",
  TEXT_AMBER_HEAD: "text-amber-700 dark:text-amber-400",
  INPUT_FIELD:
    "bg-neutral-50 dark:bg-neutral-900 w-full rounded-xl border border-card-border py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all",
  INPUT_FIELD_SMALL:
    "bg-neutral-50 dark:bg-neutral-900 w-full rounded-lg border border-card-border py-1 px-2 text-center text-sm font-bold focus:ring-2 focus:ring-foreground",
  LABEL_CAPS: "text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1 block",
  MODAL_OVERLAY:
    "fixed inset-0 z-50 flex items-start justify-center p-4 pt-10 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto",
  MODAL_CONTAINER:
    "bg-card w-full rounded-3xl border border-card-border shadow-2xl p-8 animate-in slide-in-from-bottom-4 duration-300",
};

export interface OrderLine {
  variantId: string;
  label: string;
  sku: string;
  costEur: number;
  quantityOrdered: number;
}

export interface ReceiveItem {
  itemId: string;
  variantLabel: string;
  quantityOrdered: number;
  quantityReceived: number;
}

export interface ImportConfig {
  supplier: string;
  orderDate: string;
  exchangeRate: string;
  shippingEur: string;
  notes: string;
}
