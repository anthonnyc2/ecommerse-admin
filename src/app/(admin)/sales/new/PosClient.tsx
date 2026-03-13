"use client";

import { useState, useActionState, useMemo } from "react";
import { processSaleAction } from "./actions";
import Link from "next/link";
import { SALE_TAGS, PAYMENT_METHODS } from "@/lib/sales-constants";
import Breadcrumbs from "@/components/Breadcrumbs";

interface PosClientProps {
  customers: { id: string; name: string }[];
  availableVariants: {
    variantId: string;
    productId: string;
    name: string;
    sku: string;
    price: number;
    compareAtPrice: number | null;
    size: string | null;
    color: string | null;
    stock: number;
  }[];
}

interface CartItem {
  variantId: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  maxStock: number;
}

export default function PosClient({
  customers,
  availableVariants,
}: PosClientProps) {
  const [state, formAction, pending] = useActionState(
    processSaleAction,
    null as { error?: string } | null,
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [discount, setDiscount] = useState<number>(0);
  const [shipping, setShipping] = useState<number>(0);
  const [tags, setTags] = useState<string[]>([SALE_TAGS[0]]); // Default tag ('En Tienda')
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]); // Default ('Efectivo')
  const [isCredit, setIsCredit] = useState(false);
  const [amountPaid, setAmountPaid] = useState<number>(0);

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleAddToCart = () => {
    if (!selectedVariantId) return;

    const variant = availableVariants.find(
      (v) => v.variantId === selectedVariantId,
    );
    if (!variant) return;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.variantId === variant.variantId,
      );
      if (existing) {
        if (existing.quantity >= variant.stock) return prev; // Cannot add more than stock
        return prev.map((item) =>
          item.variantId === variant.variantId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          variantId: variant.variantId,
          name: `${variant.name} ${variant.color ? `(${variant.color})` : ""} ${variant.size ? `[${variant.size}]` : ""}`.trim(),
          sku: variant.sku,
          price: variant.price,
          quantity: 1,
          maxStock: variant.stock,
        },
      ];
    });

    // Reset selection after adding
    setSelectedVariantId("");
  };

  const updateQuantity = (variantId: string, diff: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.variantId === variantId) {
          const newQuantity = Math.max(
            1,
            Math.min(item.quantity + diff, item.maxStock),
          );
          return { ...item, quantity: newQuantity };
        }
        return item;
      }),
    );
  };

  const removeItem = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  };

  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [cart]);

  const total = useMemo(() => {
    return subtotal - discount + shipping;
  }, [subtotal, discount, shipping]);

  // Transform cart to submit format
  const cartForSubmit = cart.map((item) => ({
    variantId: item.variantId,
    quantity: item.quantity,
    price: item.price,
  }));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Ventas", href: "/sales" },
          { label: "Punto de Venta" },
        ]}
      />
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Punto de Venta (POS)
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Registra una nueva venta seleccionando los productos y asignando un
            cliente opcional.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Side: Product Selection & Cart */}
        <div className="md:col-span-8 bg-white shadow sm:rounded-lg border border-neutral-200 flex flex-col h-[calc(100vh-200px)] min-h-[500px]">
          {/* Add Product Section */}
          <div className="p-4 border-b border-neutral-200 bg-neutral-50 flex gap-4">
            <div className="flex-1">
              <label htmlFor="variant-select" className="sr-only">
                Buscar producto
              </label>
              <select
                id="variant-select"
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                className="block w-full rounded-md border-0 py-2 pl-3 pr-10 text-neutral-900 ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-black sm:text-sm sm:leading-6 bg-white"
              >
                <option value="">Buscar por producto o SKU...</option>
                {availableVariants.map((v) => (
                  <option key={v.variantId} value={v.variantId}>
                    {v.sku} - {v.name} {v.color ? `(${v.color})` : ""}{" "}
                    {v.size ? `[${v.size}]` : ""} - Bs. {v.price.toFixed(2)}
                    {v.compareAtPrice
                      ? ` (antes Bs. ${v.compareAtPrice.toFixed(2)})`
                      : ""}{" "}
                    | (Disp: {v.stock})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!selectedVariantId}
              className="rounded-md bg-black px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50"
            >
              Agregar
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-neutral-400">
                <svg
                  className="w-12 h-12 mb-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                <p>El carrito está vacío</p>
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200">
                {cart.map((item) => (
                  <li
                    key={item.variantId}
                    className="py-4 flex items-center justify-between"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-neutral-900">
                        {item.name}
                      </span>
                      <span className="text-xs text-neutral-500">
                        SKU: {item.sku} | Unitario: Bs. {item.price.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2 border border-neutral-300 rounded-md p-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, -1)}
                          className="w-6 h-6 flex items-center justify-center text-neutral-500 hover:text-black hover:bg-neutral-100 rounded"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, 1)}
                          className="w-6 h-6 flex items-center justify-center text-neutral-500 hover:text-black hover:bg-neutral-100 rounded"
                        >
                          +
                        </button>
                      </div>

                      <div className="w-20 text-right font-medium text-neutral-900">
                        Bs. {(item.price * item.quantity).toFixed(2)}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right Side: Summary & Checkout */}
        <div className="md:col-span-4 bg-white shadow sm:rounded-lg border border-neutral-200 p-6 flex flex-col h-fit">
          <h2 className="text-lg font-medium text-neutral-900 mb-6">
            Resumen de Venta
          </h2>

          <form action={formAction} className="flex flex-col flex-1">
            {/* Hidden field to pass cart data to server action */}
            <input
              type="hidden"
              name="items"
              value={JSON.stringify(cartForSubmit)}
            />

            {/* Hidden field for tags */}
            <input type="hidden" name="tags" value={JSON.stringify(tags)} />

            {/* Hidden field for payment method */}
            <input type="hidden" name="paymentMethod" value={paymentMethod} />

            {/* Hidden fields for credit */}
            <input type="hidden" name="isCredit" value={String(isCredit)} />
            {isCredit && (
              <input
                type="hidden"
                name="amountPaid"
                value={amountPaid.toString()}
              />
            )}

            <div className="space-y-6">
              {state?.error && (
                <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                  {state.error}
                </div>
              )}

              <div>
                <label
                  htmlFor="customerId"
                  className="block text-sm font-medium leading-6 text-neutral-900"
                >
                  Cliente (Opcional)
                </label>
                <div className="mt-2">
                  <select
                    id="customerId"
                    name="customerId"
                    className="block w-full rounded-md border-0 py-2 pl-3 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white"
                  >
                    <option value="">Consumidor Final (Anónimo)</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-sm font-medium leading-6 text-neutral-900 mb-2">
                  Método de Pago <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        paymentMethod === method
                          ? "bg-black text-white border-black"
                          : "bg-white text-neutral-600 border-neutral-300 hover:border-black"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Credit Toggle */}
              <div className="border-t border-neutral-100 pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <label className="text-sm font-semibold text-neutral-900">
                      ¿Es Venta a Crédito?
                    </label>
                    <p className="text-xs text-neutral-500">
                      Permite registrar un abono parcial y cobrar el resto luego.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCredit(!isCredit);
                      if (!isCredit) setAmountPaid(0);
                    }}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 ${
                      isCredit ? "bg-black" : "bg-neutral-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        isCredit ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {isCredit && (
                  <div className="mt-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200 animate-in fade-in slide-in-from-top-1">
                    <label
                      htmlFor="amountPaid"
                      className="block text-xs font-bold uppercase text-neutral-500 mb-2"
                    >
                      Abono Inicial (Bs.)
                    </label>
                    <input
                      type="number"
                      id="amountPaid"
                      min="0"
                      max={total}
                      step="0.01"
                      value={amountPaid || ""}
                      onChange={(e) =>
                        setAmountPaid(
                          Math.min(total, parseFloat(e.target.value) || 0),
                        )
                      }
                      className="block w-full rounded-md border-0 py-2.5 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm text-center font-bold"
                      placeholder="0.00"
                    />
                    <p className="mt-2 text-[10px] text-neutral-500 text-center">
                      Saldo restante:{" "}
                      <span className="font-bold">
                        Bs. {(total - amountPaid).toFixed(2)}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* Tag Selector */}
              <div>
                <label className="block text-sm font-medium leading-6 text-neutral-900 mb-2">
                  Categorización / Canal *
                </label>
                <div className="flex flex-wrap gap-2">
                  {SALE_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        tags.includes(tag)
                          ? "bg-black text-white border-black"
                          : "bg-white text-neutral-600 border-neutral-300 hover:border-black"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                {tags.length === 0 && (
                  <p className="mt-1 text-[10px] text-red-500">
                    Debes seleccionar al menos una categoría para la
                    estadística.
                  </p>
                )}
              </div>

              {/* Internal Notes */}
              <div>
                <label
                  htmlFor="note"
                  className="block text-sm font-medium leading-6 text-neutral-900"
                >
                  Notas de la Venta (Opcional)
                </label>
                <div className="mt-2">
                  <textarea
                    id="note"
                    name="note"
                    rows={2}
                    className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                    placeholder="Ej. Entregar en portería, cliente habitual..."
                  />
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-4 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-500">Subtotal</span>
                  <span className="font-medium text-neutral-900">
                    Bs. {subtotal.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="discount" className="text-neutral-500">
                    Descuento (Bs.)
                  </label>
                  <div className="flex flex-col items-end gap-1">
                    <input
                      type="number"
                      id="discount"
                      name="discount"
                      min="0"
                      value={discount || ""}
                      onChange={(e) =>
                        setDiscount(parseFloat(e.target.value) || 0)
                      }
                      className={`w-24 rounded-md border-0 py-1 px-2 text-right shadow-sm ring-1 ring-inset focus:ring-2 sm:text-sm ${
                        discount > subtotal
                          ? "text-red-900 ring-red-300 focus:ring-red-500 bg-red-50"
                          : "text-neutral-900 ring-neutral-300 focus:ring-black"
                      }`}
                      placeholder="0.00"
                    />
                    {discount > subtotal && (
                      <span className="text-xs text-red-500">
                        Excede el subtotal
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="shipping" className="text-neutral-500">
                    Costo de Envío (Bs.)
                  </label>
                  <input
                    type="number"
                    id="shipping"
                    name="shipping"
                    min="0"
                    value={shipping || ""}
                    onChange={(e) =>
                      setShipping(parseFloat(e.target.value) || 0)
                    }
                    className="w-24 rounded-md border-0 py-1 px-2 text-right text-neutral-900 ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-black sm:text-sm"
                    placeholder="0.00"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
                  <span className="text-base font-semibold text-neutral-900">
                    Total
                  </span>
                  <span className="text-2xl font-bold text-neutral-900">
                    Bs. {total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-neutral-200">
              <button
                type="submit"
                disabled={
                  pending ||
                  cart.length === 0 ||
                  discount > subtotal ||
                  tags.length === 0
                }
                className="w-full rounded-md bg-black px-3 py-3 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {pending ? "Procesando..." : "Cobrar e Imprimir"}
              </button>
              <div className="mt-4 text-center">
                <Link
                  href="/sales"
                  className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
                >
                  Cancelar
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
