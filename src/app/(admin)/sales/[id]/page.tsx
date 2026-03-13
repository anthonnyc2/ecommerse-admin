import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { notFound } from "next/navigation";
import Link from "next/link";
import CancelSaleButton from "./CancelSaleButton";
import RegisterPaymentForm from "./RegisterPaymentForm";

export default async function SaleReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const saleRepo = new SupabaseSaleRepository();
  const productRepo = new SupabaseProductRepository();

  const [sale, products, payments] = await Promise.all([
    saleRepo.getSaleById(resolvedParams.id).catch(() => null),
    productRepo.getAllProducts().catch(() => []),
    saleRepo.getPaymentsBySaleId(resolvedParams.id).catch(() => []),
  ]);

  if (sale) {
    sale.payments = payments;
  }

  if (!sale) {
    notFound();
  }

  // Create a lookup dictionary for variants to easily find their SKU and Name
  const variantLookup: Record<
    string,
    { name: string; sku: string; size: string | null; color: string | null }
  > = {};

  products.forEach((p) => {
    p.variants.forEach((v) => {
      variantLookup[v.id] = {
        name: p.name,
        sku: v.sku,
        size: v.size,
        color: v.color,
      };
    });
  });

  const displayId = sale.id.split("-")[0].toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/sales"
          className="text-sm font-medium text-neutral-500 hover:text-neutral-900 flex items-center gap-1"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Volver a Ventas
        </Link>
        <div className="flex items-center gap-3">
          <button className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 hover:bg-neutral-50">
            <span className="flex items-center gap-2">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                />
              </svg>
              Imprimir Recibo
            </span>
          </button>

          {/* Show cancel button only if sale is not already cancelled */}
          {sale.status !== "CANCELLED" && <CancelSaleButton saleId={sale.id} />}
        </div>
      </div>

      <div className="bg-white px-4 py-5 shadow sm:rounded-lg sm:p-6 border border-neutral-200 print:shadow-none print:border-none">
        {/* Cancelled Banner */}
        {sale.status === "CANCELLED" && (
          <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-4 py-3 flex items-center gap-3">
            <svg
              className="w-5 h-5 text-red-500 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            <p className="text-sm font-semibold text-red-700">
              VENTA CANCELADA — El inventario ha sido restaurado.
            </p>
          </div>
        )}

        {/* Receipt Header */}
        <div className="text-center border-b border-neutral-200 pb-6 mb-6">
          <h1 className="text-3xl font-black tracking-tighter text-black uppercase">
            Raquel Boutique
          </h1>
          <p className="mt-1 text-sm text-neutral-500 font-mono">
            RECIBO #{displayId}
          </p>
          <p className="text-sm text-neutral-500 mt-1">
            {new Date(sale.createdAt!).toLocaleString()}
          </p>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-2">
              Cliente
            </h3>
            {sale.customer ? (
              <div className="text-sm">
                <p className="font-medium text-neutral-900">
                  {sale.customer.name}
                </p>
                {sale.customer.email && (
                  <p className="text-neutral-500">{sale.customer.email}</p>
                )}
                {sale.customer.phone && (
                  <p className="text-neutral-500">{sale.customer.phone}</p>
                )}
              </div>
            ) : (
              <p className="text-sm italic text-neutral-400">
                Consumidor Final (Anónimo)
              </p>
            )}
          </div>

          {/* Internal Information (Tags & Notes) */}
          <div className="print:hidden border-l border-neutral-100 pl-8">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-2">
              Información Interna
            </h3>
            <div className="space-y-4">
              {/* Tags */}
              {sale.tags && sale.tags.length > 0 && (
                <div>
                  <p className="text-[10px] text-neutral-400 uppercase font-bold mb-1">
                    Categorías
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {sale.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <p className="text-[10px] text-neutral-400 uppercase font-bold mb-1">
                  Método de Pago
                </p>
                <p className="text-sm font-medium text-neutral-900">
                  {sale.paymentMethod || "No especificado"}
                </p>
              </div>

              {/* Note */}
              {sale.note && (
                <div>
                  <p className="text-[10px] text-neutral-400 uppercase font-bold mb-1">
                    Notas
                  </p>
                  <p className="text-sm text-neutral-700 whitespace-pre-wrap bg-neutral-50 p-2 rounded border border-neutral-100 italic">
                    &ldquo;{sale.note}&rdquo;
                  </p>
                </div>
              )}

              {/* Payment Summary & Balance */}
              <div className="pt-4 border-t border-neutral-100">
                <p className="text-[10px] text-neutral-400 uppercase font-bold mb-2">
                  Resumen de Pago
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-neutral-50 p-2 rounded border border-neutral-100">
                    <p className="text-[10px] text-neutral-500 uppercase">
                      Pagado
                    </p>
                    <p className="text-sm font-bold text-green-600">
                      Bs. {Number(sale.amountPaid).toFixed(2)}
                    </p>
                  </div>
                  <div
                    className={`p-2 rounded border ${Number(sale.total) - Number(sale.amountPaid) > 0 ? "bg-red-50 border-red-100" : "bg-green-50 border-green-100"}`}
                  >
                    <p className="text-[10px] text-neutral-500 uppercase">
                      Saldo
                    </p>
                    <p
                      className={`text-sm font-bold ${Number(sale.total) - Number(sale.amountPaid) > 0 ? "text-red-600" : "text-green-600"}`}
                    >
                      Bs.{" "}
                      {(Number(sale.total) - Number(sale.amountPaid)).toFixed(
                        2,
                      )}
                    </p>
                  </div>
                </div>

                {Number(sale.total) - Number(sale.amountPaid) > 0 && (
                  <div className="mt-4">
                    <RegisterPaymentForm
                      saleId={sale.id}
                      maxAmount={Number(sale.total) - Number(sale.amountPaid)}
                    />
                  </div>
                )}
              </div>

              {/* Payment History List */}
              {sale.payments && sale.payments.length > 0 && (
                <div className="pt-4 border-t border-neutral-100">
                  <p className="text-[10px] text-neutral-400 uppercase font-bold mb-2">
                    Historial de Abonos
                  </p>
                  <ul className="space-y-2">
                    {sale.payments.map((p) => (
                      <li
                        key={p.id}
                        className="text-xs flex justify-between items-start bg-neutral-50 p-2 rounded border border-neutral-100"
                      >
                        <div>
                          <p className="font-medium text-neutral-900">
                            Bs. {Number(p.amount).toFixed(2)}
                          </p>
                          <p className="text-[10px] text-neutral-500">
                            {new Date(p.date).toLocaleDateString()}
                          </p>
                          {p.note && (
                            <p className="text-[10px] text-neutral-500">
                              {p.note}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 ring-1 ring-inset ring-neutral-200">
                          {p.method}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(!sale.tags || sale.tags.length === 0) && !sale.note && (
                <p className="text-xs italic text-neutral-400 italic">
                  Sin etiquetas ni notas adicionales.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <table className="w-full text-left text-sm mb-6">
          <thead>
            <tr className="border-b border-neutral-200">
              <th className="py-2 font-semibold text-neutral-900">Cant.</th>
              <th className="py-2 font-semibold text-neutral-900">
                Descripción
              </th>
              <th className="py-2 font-semibold text-neutral-900 text-right">
                Precio Unit.
              </th>
              <th className="py-2 font-semibold text-neutral-900 text-right">
                Subtotal
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {sale.items.map((item) => {
              const details = variantLookup[item.variantId];
              const desc = details
                ? `${details.name} ${details.color ? `(${details.color})` : ""} ${details.size ? `[${details.size}]` : ""}`.trim()
                : "Producto Eliminado / Desconocido";
              const sku = details?.sku || item.variantId.split("-")[0];

              return (
                <tr key={item.id} className="text-neutral-700">
                  <td className="py-3 align-top">{item.quantity}</td>
                  <td className="py-3">
                    <p className="font-medium text-neutral-900">{desc}</p>
                    <p className="text-xs text-neutral-500 font-mono">
                      SKU: {sku}
                    </p>
                  </td>
                  <td className="py-3 text-right align-top">
                    Bs. {Number(item.price).toFixed(2)}
                  </td>
                  <td className="py-3 text-right align-top font-medium text-neutral-900">
                    Bs. {(item.quantity * item.price).toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Totals */}
        <div className="border-t border-neutral-200 pt-4 flex flex-col items-end">
          <div className="w-full sm:w-1/2 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Subtotal</span>
              <span className="font-medium text-neutral-900">
                Bs.{" "}
                {sale.items
                  .reduce((acc, item) => acc + item.quantity * item.price, 0)
                  .toFixed(2)}
              </span>
            </div>

            {Number(sale.discount) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">Descuento</span>
                <span className="font-medium text-red-600">
                  -Bs. {Number(sale.discount).toFixed(2)}
                </span>
              </div>
            )}

            {Number(sale.shipping) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">Costo de Envío</span>
                <span className="font-medium text-neutral-900">
                  Bs. {Number(sale.shipping).toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex justify-between border-t border-neutral-200 pt-3">
              <span className="text-lg font-bold text-neutral-900">Total</span>
              <span className="text-xl font-bold text-neutral-900">
                Bs. {Number(sale.total).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center border-t border-neutral-200 pt-6">
          <p className="text-sm italic text-neutral-500">
            ¡Gracias por su compra en Raquel Boutique!
          </p>
        </div>
      </div>
    </div>
  );
}
