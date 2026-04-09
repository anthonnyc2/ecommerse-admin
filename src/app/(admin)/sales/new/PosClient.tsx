"use client";

import { useState, useActionState, useCallback } from "react";
import { processSaleAction } from "./actions";
import Link from "next/link";
import Image from "next/image";
import { SALE_TAGS, PAYMENT_METHODS } from "@/lib/sales-constants";
import { formatCurrency } from "@/lib/utils/currency";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductSearch, { Variant as ProductVariantSearch } from "@/components/ProductSearch";
import CustomerSearch from "@/components/CustomerSearch";
import CreateCustomerModal from "@/components/CreateCustomerModal";
import { PlusIcon } from "@heroicons/react/20/solid";

interface PosClientProps {
  customers: { id: string; name: string; phone: string | null }[];
  availableVariants: ProductVariantSearch[];
}

interface CartItem {
  variantId: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  maxStock: number;
  imageUrl: string | null;
}

export default function PosClient({
  customers,
  availableVariants,
  action = processSaleAction,
}: PosClientProps & {
  action?: (
    prevState: { error?: string } | null | undefined,
    formData: FormData,
  ) => Promise<{ error?: string } | null | undefined>;
}) {
  const [state, formAction, pending] = useActionState(action, null as { error?: string } | null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [discount, setDiscount] = useState<number>(0);
  const [shipping, setShipping] = useState<number>(0);
  const [tags, setTags] = useState<string[]>([SALE_TAGS[0]]); // Default tag ('En Tienda')
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]); // Default ('Efectivo')
  const [isCreditManual, setIsCreditManual] = useState(false);
  const [payments, setPayments] = useState<{ method: string; amount: number }[]>([]);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [localCustomers, setLocalCustomers] = useState(customers);

  // Obtenemos la fecha local exacta (evita cambios de día por usar ISO UTC directamente)
  const [localISODate] = useState(() => {
    const tzOffset = new Date().getTimezoneOffset() * 60000;
    return new Date(Date.now() - tzOffset).toISOString().split("T")[0];
  });
  const [createdAt, setCreatedAt] = useState(localISODate);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleCustomerCreated = useCallback(
    (newCustomer: { id: string; name: string; phone: string | null }) => {
      setLocalCustomers((prev) => [newCustomer, ...prev]);
      setSelectedCustomerId(newCustomer.id);
    },
    [],
  );

  const handleCloseCustomerModal = useCallback(() => {
    setIsCustomerModalOpen(false);
  }, []);

  const addPaymentMethod = (method: string) => {
    setPayments((prev) => {
      // If method already exists, don't add
      if (prev.find((p) => p.method === method)) return prev;

      const remaining = total - prev.reduce((acc, p) => acc + p.amount, 0);
      return [...prev, { method, amount: Math.max(0, remaining) }];
    });
  };

  const removePaymentMethod = (index: number) => {
    setPayments((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePaymentAmount = (index: number, amount: number) => {
    setPayments((prev) => prev.map((p, i) => (i === index ? { ...p, amount } : p)));
  };

  const handleAddToCart = (variant: ProductVariantSearch) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.variantId === variant.variantId);
      if (existing) {
        if (existing.quantity >= variant.stock) return prev; // Cannot add more than stock
        return prev.map((item) =>
          item.variantId === variant.variantId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      // Build name without nested template literals
      const nameParts = [variant.name];
      if (variant.color) nameParts.push(`(${variant.color})`);
      if (variant.size) nameParts.push(`[${variant.size}]`);

      return [
        ...prev,
        {
          variantId: variant.variantId,
          name: nameParts.join(" "),
          sku: variant.sku,
          price: variant.price,
          quantity: 1,
          maxStock: variant.stock,
          imageUrl: variant.imageUrl,
        },
      ];
    });
  };

  const updateQuantity = (variantId: string, diff: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.variantId === variantId) {
          const newQuantity = Math.max(1, Math.min(item.quantity + diff, item.maxStock));
          return { ...item, quantity: newQuantity };
        }
        return item;
      }),
    );
  };

  const removeItem = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  };

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const total = subtotal - discount + shipping;

  const totalPaid = payments.reduce((acc, p) => acc + p.amount, 0);

  // Derived credit state: only credit if manual toggle is on AND there's a remaining balance
  const isCredit = isCreditManual && totalPaid < total;

  // Transform cart to submit format
  const cartForSubmit = cart.map((item) => ({
    variantId: item.variantId,
    quantity: item.quantity,
    price: item.price,
  }));

  // Style logic for payment status
  let totalPaidStatusClass = "text-red-600 dark:text-red-400"; // Default: Insufficient
  if (Math.abs(totalPaid - total) < 0.01) {
    totalPaidStatusClass = "text-green-600 dark:text-green-400"; // Fully paid
  } else if (isCredit) {
    totalPaidStatusClass = "text-foreground"; // Credit sale
  }

  const handlePaymentMethodToggle = (method: string, isActive: boolean) => {
    if (isActive) {
      setPayments((prev) => prev.filter((p) => p.method !== method));
    } else {
      addPaymentMethod(method);
    }
    setPaymentMethod(method);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Historial de Ventas", href: "/sales" },
          { label: "Terminal de Punto de Venta" },
        ]}
      />
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Terminal de Punto de Venta
          </h1>
          <p className="mt-2 text-sm text-muted">
            Registra una nueva venta seleccionando los productos y asignando un cliente opcional.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Side: Product Selection & Cart */}
        <div className="md:col-span-8 bg-card shadow-sm sm:rounded-lg border border-card-border flex flex-col h-[calc(100vh-200px)] min-h-[500px]">
          {/* Add Product Section */}
          <div className="p-4 border-b border-card-border bg-neutral-50 dark:bg-neutral-900/50">
            <ProductSearch
              id="pos-product-search"
              variants={availableVariants}
              onSelect={handleAddToCart}
            />
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-4 bg-card">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted">
                <svg
                  className="w-12 h-12 mb-2 opacity-20"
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
                <p className="text-sm font-medium">El carrito está vacío</p>
              </div>
            ) : (
              <ul className="divide-y divide-card-border/50">
                {cart.map((item) => (
                  <li
                    key={item.variantId}
                    className="py-4 flex items-center justify-between group/item"
                  >
                    <div className="flex items-center gap-4">
                      {item.imageUrl ? (
                        <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-md border border-card-border">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            width={48}
                            height={48}
                            className="h-full w-full object-cover object-center"
                          />
                        </div>
                      ) : (
                        <div className="h-12 w-12 flex-shrink-0 flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 rounded-md border border-card-border">
                          <svg
                            className="h-6 w-6 text-muted"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{item.name}</span>
                        <span className="text-xs text-muted">
                          SKU: {item.sku} | Unitario: {formatCurrency(item.price)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2 border border-card-border rounded-lg p-1 bg-neutral-50 dark:bg-neutral-900">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, -1)}
                          className="w-6 h-6 flex items-center justify-center text-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-foreground">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, 1)}
                          className="w-6 h-6 flex items-center justify-center text-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-md transition-colors"
                        >
                          +
                        </button>
                      </div>

                      <div className="w-20 text-right font-bold text-foreground">
                        {formatCurrency(item.price * item.quantity)}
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
        <div className="md:col-span-4 bg-card shadow-sm sm:rounded-lg border border-red-200 dark:border-red-950/20 p-6 flex flex-col h-fit relative overflow-hidden">
          {/* Subtle accent line for the POS panel */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-foreground opacity-10"></div>

          <h2 className="text-lg font-bold text-foreground mb-6">Resumen de Venta</h2>

          <form action={formAction} className="flex flex-col flex-1" aria-label="pos-form">
            {/* Hidden field to pass cart data to server action */}
            <input type="hidden" name="items" value={JSON.stringify(cartForSubmit)} />

            {/* Hidden field for tags */}
            <input type="hidden" name="tags" value={JSON.stringify(tags)} />

            {/* Hidden field for payment method */}
            <input type="hidden" name="paymentMethod" value={paymentMethod} />

            {/* Hidden fields for credit */}
            <input type="hidden" name="isCredit" value={String(isCredit)} />
            {isCredit && <input type="hidden" name="amountPaid" value={totalPaid.toString()} />}

            <div className="space-y-6">
              {state?.error && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-4 text-xs font-bold text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/30">
                  {state.error}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1.5 ml-1">
                  Cliente (Opcional)
                </label>
                <div className="mt-1">
                  <input type="hidden" name="customerId" value={selectedCustomerId} />
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <CustomerSearch
                        id="pos-customer-search"
                        customers={localCustomers}
                        selectedId={selectedCustomerId}
                        onSelect={setSelectedCustomerId}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCustomerModalOpen(true)}
                      className="inline-flex items-center justify-center rounded-xl border border-card-border bg-card p-2.5 text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all shadow-sm"
                      title="Nuevo Cliente"
                    >
                      <PlusIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>

              <CreateCustomerModal
                isOpen={isCustomerModalOpen}
                onClose={handleCloseCustomerModal}
                onSuccess={handleCustomerCreated}
              />

              {/* Tag Selector */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-2.5 ml-1">
                  Categorización / Canal *
                </label>
                <div className="flex flex-wrap gap-2">
                  {SALE_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        tags.includes(tag)
                          ? "bg-foreground text-background border-foreground shadow-sm"
                          : "bg-neutral-50 dark:bg-neutral-900 text-muted border-card-border hover:border-muted"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                {tags.length === 0 && (
                  <p className="mt-1 text-[10px] text-red-500">
                    Debes seleccionar al menos una categoría para la estadística.
                  </p>
                )}
              </div>

              {/* Date Selector */}
              <div>
                <label
                  htmlFor="createdAt"
                  className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1.5 ml-1"
                >
                  Fecha de la Venta (Opcional)
                </label>
                <div className="mt-1">
                  <input
                    type="date"
                    id="createdAt"
                    value={createdAt}
                    onChange={(e) => setCreatedAt(e.target.value)}
                    max={localISODate}
                    className="block w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-2 px-3 text-foreground focus:ring-2 focus:ring-foreground sm:text-sm transition-all font-bold"
                  />
                  {createdAt !== localISODate && (
                    <input type="hidden" name="createdAt" value={createdAt} />
                  )}
                  <p className="mt-1 text-[9px] text-muted italic ml-1">
                    Cambiar solo si estás registrando una venta de un día anterior.
                  </p>
                </div>
              </div>

              {/* Internal Notes */}
              <div>
                <label
                  htmlFor="note"
                  className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1.5 ml-1"
                >
                  Notas de la Venta (Opcional)
                </label>
                <div className="mt-1">
                  <textarea
                    id="note"
                    name="note"
                    rows={2}
                    className="block w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-2 px-3 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm transition-all"
                    placeholder="Ej. Entregar en portería, cliente habitual..."
                  />
                </div>
              </div>

              <div className="border-t border-card-border/50 pt-4 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted font-medium">Subtotal</span>
                  <span className="font-bold text-foreground" aria-label="subtotal-value">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="discount" className="text-muted font-medium">
                    Descuento (Bs.)
                  </label>
                  <div className="flex flex-col items-end gap-1">
                    <input
                      type="number"
                      id="discount"
                      name="discount"
                      min="0"
                      value={discount === 0 ? "" : discount}
                      onChange={(e) =>
                        setDiscount(e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)
                      }
                      className={`w-28 rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-1 px-3 text-right shadow-sm focus:ring-2 sm:text-sm font-bold transition-all ${
                        discount > subtotal
                          ? "text-red-900 dark:text-red-400 ring-2 ring-red-500"
                          : "text-foreground focus:ring-foreground"
                      }`}
                      placeholder="0.00"
                      aria-label="discount-input"
                    />
                    {discount > subtotal && (
                      <span className="text-xs text-red-500">Excede el subtotal</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="shipping" className="text-muted font-medium">
                    Costo de Envío (Bs.)
                  </label>
                  <input
                    type="number"
                    id="shipping"
                    name="shipping"
                    min="0"
                    value={shipping === 0 ? "" : shipping}
                    onChange={(e) =>
                      setShipping(e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)
                    }
                    className="w-28 rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-1 px-3 text-right text-foreground focus:ring-2 focus:ring-foreground sm:text-sm font-bold transition-all"
                    placeholder="0.00"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-card-border pt-4">
                  <span className="text-base font-black text-foreground uppercase tracking-tight">
                    Total
                  </span>
                  <span className="text-2xl font-black text-foreground" aria-label="total-value">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>
              {/* Payment Method Selector */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-2.5 ml-1">
                    Métodos de Pago <span className="text-red-500">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENT_METHODS.map((method) => {
                      const isActive = payments.some((p) => p.method === method);
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => handlePaymentMethodToggle(method, isActive)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                            isActive
                              ? "bg-foreground text-background border-foreground shadow-sm"
                              : "bg-neutral-50 dark:bg-neutral-900 text-muted border-card-border hover:border-muted"
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Split Payment Desglose */}
                {payments.length > 0 && (
                  <div className="bg-neutral-50 dark:bg-neutral-900/50 p-4 rounded-xl border border-card-border space-y-3">
                    <p className="text-[10px] font-black uppercase text-muted tracking-widest mb-1">
                      Desglose de Pagos
                    </p>
                    {payments.map((p, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <span className="flex-1 text-sm font-bold text-foreground">{p.method}</span>
                        <div className="relative w-32">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted text-[10px]">
                            Bs.
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={p.amount === 0 ? "" : p.amount}
                            onChange={(e) =>
                              updatePaymentAmount(
                                index,
                                e.target.value === "" ? 0 : parseFloat(e.target.value) || 0,
                              )
                            }
                            className="w-full rounded-lg border-card-border bg-card py-1.5 pl-8 pr-3 text-right text-sm font-black text-foreground focus:ring-2 focus:ring-foreground"
                            placeholder="0.00"
                            aria-label={`amount-${p.method}`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removePaymentMethod(index)}
                          className="p-1.5 text-muted hover:text-red-500 transition-colors"
                        >
                          <PlusIcon className="h-4 w-4 rotate-45" />
                        </button>
                      </div>
                    ))}

                    <div className="pt-2 border-t border-card-border/50 flex justify-between items-center">
                      <span className="text-[10px] font-bold text-muted uppercase">
                        Total Pagado
                      </span>
                      <span className={`text-sm font-black ${totalPaidStatusClass}`}>
                        {formatCurrency(totalPaid)}
                      </span>
                    </div>

                    {!isCredit && Math.abs(totalPaid - total) > 0.01 && (
                      <p className="text-[10px] text-red-500 font-bold text-center">
                        ⚠️ El total debe ser {formatCurrency(total)} para ventas al contado.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Credit Toggle */}
              <div className="border-t border-card-border/50 pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <label
                      className={`text-sm font-bold ${totalPaid >= total ? "text-muted opacity-50" : "text-foreground"}`}
                    >
                      ¿Es Venta a Crédito?
                    </label>
                    <p className="text-[11px] text-muted">
                      {totalPaid >= total
                        ? "Bloqueado: Pago total cubierto."
                        : "Permite registrar un abono parcial y cobrar el resto luego."}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={totalPaid >= total}
                    onClick={() => setIsCreditManual(!isCreditManual)}
                    aria-label="credit-toggle"
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-foreground focus:ring-offset-2 ${
                      isCredit
                        ? "bg-green-600 dark:bg-green-500"
                        : "bg-neutral-200 dark:bg-neutral-800"
                    } ${totalPaid >= total ? "opacity-30 cursor-not-allowed" : ""}`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        isCredit ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {isCredit && (
                  <div className="mt-4 p-4 bg-neutral-50 dark:bg-neutral-900 rounded-xl border border-card-border animate-in fade-in slide-in-from-top-1">
                    <label
                      htmlFor="amountPaid"
                      className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-2.5"
                    >
                      Abono Inicial (Bs.)
                    </label>
                    <input
                      type="number"
                      id="amountPaid"
                      min="0"
                      max={total}
                      step="0.01"
                      value={totalPaid.toFixed(2)}
                      disabled
                      className="block w-full rounded-xl border-card-border bg-neutral-100 dark:bg-neutral-800 py-2.5 text-muted shadow-sm sm:text-sm text-center font-black"
                    />
                    <p className="mt-2 text-[10px] text-muted text-center tracking-tight">
                      Saldo restante:{" "}
                      <span className="font-bold text-red-600 dark:text-red-400">
                        {formatCurrency(total - totalPaid)}
                      </span>
                    </p>
                    <p className="mt-1 text-[9px] text-center text-muted italic">
                      Modifica los montos en el desglose superior.
                    </p>
                  </div>
                )}
              </div>

              <input type="hidden" name="discount" value={discount} />
              <input type="hidden" name="shipping" value={shipping} />
              <input type="hidden" name="customerId" value={selectedCustomerId} />
              <input type="hidden" name="tags" value={JSON.stringify(tags)} />
              <input type="hidden" name="items" value={JSON.stringify(cart)} />
              <input type="hidden" name="isCredit" value={String(isCredit)} />
              <input type="hidden" name="paymentMethod" value={paymentMethod} />
              <input type="hidden" name="payments" value={JSON.stringify(payments)} />
              <input type="hidden" name="amountPaid" value={totalPaid} />

              <button
                type="submit"
                disabled={
                  pending ||
                  cart.length === 0 ||
                  discount > subtotal ||
                  tags.length === 0 ||
                  (!isCredit && Math.abs(totalPaid - total) > 0.01) ||
                  payments.length === 0
                }
                className="w-full rounded-xl bg-foreground text-background px-3 py-4 text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
              >
                {pending ? "Procesando..." : "Finalizar"}
              </button>
              <div className="mt-4 text-center">
                <Link
                  href="/sales"
                  className="text-xs font-bold text-muted hover:text-foreground uppercase tracking-widest transition-colors"
                >
                  Cancelar Venta
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
