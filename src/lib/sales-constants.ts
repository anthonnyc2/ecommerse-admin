/**
 * Constants related to sales and the POS system.
 */

export const SALE_TAGS = [
  "En Tienda",
  "Santa Cruz",
  "Santa Cruz - Provincias",
  "La Paz",
  "Cochabamba",
  "Oruro",
  "Potosi",
  "Tarija",
  "Beni",
  "Pando",
  "Chuquisaca",
  "Delivery",
  "Catalogo Online",
] as const;

export type SaleTag = (typeof SALE_TAGS)[number];

export const PAYMENT_METHODS = [
  "Efectivo",
  "QR",
  "Transferencia",
  "Tarjeta",
  "Otro",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
