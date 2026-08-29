import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/utils/date";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const saleRepo = new SupabaseSaleRepository(supabase);
  const sale = await saleRepo.getSaleById(id).catch(() => null);

  const displayId = sale ? sale.id.split("-")[0].toUpperCase() : "";

  return {
    title: sale ? `Recibo #${displayId}` : "Venta no encontrada",
  };
}
import CancelSaleButton from "./CancelSaleButton";
import RegisterPaymentForm from "./RegisterPaymentForm";
import EditCustomerButton from "./EditCustomerButton";
import Breadcrumbs from "@/components/Breadcrumbs";

export default async function SaleReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;

  const supabase = await createClient();
  const saleRepo = new SupabaseSaleRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);
  const role = await getCurrentRole(supabase);
  const showCost = isAdmin(role);

  const [sale, payments] = await Promise.all([
    saleRepo.getSaleById(resolvedParams.id).catch(() => null),
    saleRepo.getPaymentsBySaleId(resolvedParams.id).catch(() => []),
  ]);

  if (sale) {
    sale.payments = payments;
  }

  if (!sale) {
    notFound();
  }

  const variantIds = sale.items.map((i) => i.variantId);
  const variants = await productRepo.getVariantsByIds(variantIds).catch(() => []);

  const variantLookup: Record<
    string,
    { name: string; sku: string; size: string | null; color: string | null }
  > = {};

  variants.forEach((v) => {
    variantLookup[v.id] = {
      name: v.productName,
      sku: v.sku,
      size: v.size,
      color: v.color,
    };
  });

  const displayId = sale.id.split("-")[0].toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Breadcrumbs
        items={[
          { label: "Historial de Ventas", href: "/sales" },
          { label: `Recibo #${displayId}` },
        ]}
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="rounded-xl px-4 py-2.5 uppercase tracking-widest"
            leftIcon={
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                />
              </svg>
            }
          >
            Imprimir Recibo
          </Button>

          {/* Show cancel button only if sale is not already cancelled, and only to admin */}
          {sale.status !== "CANCELLED" && isAdmin(role) && <CancelSaleButton saleId={sale.id} />}
        </div>
      </div>

      <div className="bg-card px-4 py-5 shadow sm:rounded-2xl sm:p-8 border border-card-border print:shadow-none print:border-none">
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
        <div className="text-center border-b border-card-border pb-8 mb-8">
          <h1 className="text-4xl font-black tracking-tighter text-foreground uppercase">
            Raquel Boutique
          </h1>
          <p className="mt-2 text-xs text-muted font-mono uppercase tracking-widest">
            RECIBO #{displayId}
          </p>
          <p className="text-xs text-muted mt-1 uppercase tracking-tighter">
            {formatDate(sale.createdAt)}
          </p>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div>
            <div className="flex items-center">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 mb-2">
                Cliente
              </h3>
              <EditCustomerButton
                saleId={sale.id}
                currentCustomerId={sale.customerId}
                saleStatus={sale.status}
              />
            </div>
            {sale.customer ? (
              <div className="text-sm">
                <p className="font-bold text-foreground">{sale.customer.name}</p>
                {sale.customer.email && <p className="text-muted">{sale.customer.email}</p>}
                {sale.customer.phone && <p className="text-muted">{sale.customer.phone}</p>}
              </div>
            ) : (
              <p className="text-sm italic text-neutral-400">Consumidor Final (Anónimo)</p>
            )}
          </div>

          {/* Internal Information (Tags & Notes) */}
          <div className="print:hidden border-l border-card-border/50 pl-8">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted mb-4">
              Información Interna
            </h3>
            <div className="space-y-4">
              {/* Tags */}
              {sale.tags && sale.tags.length > 0 && (
                <div>
                  <p className="text-[10px] text-muted uppercase font-black mb-2 tracking-widest">
                    Categorías
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {sale.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-lg bg-neutral-100 dark:bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-muted border border-card-border"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                  Método de Pago
                </p>
                <p className="text-sm font-bold text-foreground">
                  {sale.paymentMethod || "No especificado"}
                </p>
              </div>

              {/* Note */}
              {sale.note && (
                <div>
                  <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                    Notas
                  </p>
                  <p className="text-xs text-foreground whitespace-pre-wrap bg-neutral-50 dark:bg-neutral-900 p-3 rounded-xl border border-card-border italic">
                    &ldquo;{sale.note}&rdquo;
                  </p>
                </div>
              )}

              {/* Payment Summary & Balance */}
              <div className="pt-6 border-t border-card-border/50">
                <p className="text-[10px] text-muted uppercase font-black mb-3 tracking-widest">
                  Resumen de Pago
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-neutral-50 dark:bg-neutral-900 p-3 rounded-xl border border-card-border">
                    <p className="text-[10px] text-muted uppercase font-bold mb-1">Pagado</p>
                    <p className="text-sm font-black text-green-600 dark:text-green-400">
                      {formatCurrency(Number(sale.amountPaid))}
                    </p>
                  </div>
                  <div
                    className={`p-3 rounded-xl border ${Number(sale.total) - Number(sale.amountPaid) > 0 ? "bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/50" : "bg-green-50 dark:bg-green-950/20 border-green-100 dark:border-green-900/50"}`}
                  >
                    <p className="text-[10px] text-muted uppercase font-bold mb-1">Saldo</p>
                    <p
                      className={`text-sm font-black ${Number(sale.total) - Number(sale.amountPaid) > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}
                    >
                      {formatCurrency(Number(sale.total) - Number(sale.amountPaid))}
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
                <div className="pt-6 border-t border-card-border/50">
                  <p className="text-[10px] text-muted uppercase font-black mb-3 tracking-widest">
                    Historial de Abonos
                  </p>
                  <ul className="space-y-2">
                    {sale.payments.map((p) => (
                      <li
                        key={p.id}
                        className="text-xs flex justify-between items-start bg-neutral-50 dark:bg-neutral-900 p-3 rounded-xl border border-card-border"
                      >
                        <div>
                          <p className="font-bold text-foreground">
                            {formatCurrency(Number(p.amount))}
                          </p>
                          <p className="text-[10px] text-muted uppercase tracking-tighter">
                            {formatDate(p.date)}
                          </p>
                          {p.note && (
                            <p className="text-[10px] text-muted italic mt-1">
                              &ldquo;{p.note}&rdquo;
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[10px] font-bold text-muted border border-card-border uppercase tracking-widest">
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
        <div className="my-8 overflow-hidden rounded-2xl border border-card-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-900/50 text-[10px] font-black uppercase tracking-widest text-muted">
                <th className="px-6 py-4">Cant.</th>
                <th className="px-6 py-4">Descripción</th>
                <th className="px-6 py-4 text-right">Precio Unit.</th>
                <th className="px-6 py-4 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/50">
              {sale.items.map((item) => {
                const details = variantLookup[item.variantId];
                let desc = "Producto Eliminado / Desconocido";
                if (details) {
                  const parts = [details.name];
                  if (details.color) parts.push(`(${details.color})`);
                  if (details.size) parts.push(`[${details.size}]`);
                  desc = parts.join(" ");
                }
                const sku = details?.sku || item.variantId.split("-")[0];

                return (
                  <tr
                    key={item.id}
                    className="text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900/30 transition-colors"
                  >
                    <td className="px-6 py-4 align-top font-bold">{item.quantity}</td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-foreground">{desc}</p>
                      <p className="text-[10px] text-muted font-mono uppercase tracking-tighter">
                        SKU: {sku}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right align-top text-muted">
                      {formatCurrency(Number(item.price))}
                    </td>
                    <td className="px-6 py-4 text-right align-top font-black text-foreground">
                      {formatCurrency(item.quantity * item.price)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals & Profit Analysis */}
        <div className="border-t border-card-border pt-8 flex flex-col items-end">
          <div className="w-full sm:w-1/2 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted font-bold uppercase tracking-widest text-[10px]">
                Subtotal
              </span>
              <span className="font-black text-foreground">
                {formatCurrency(
                  sale.items.reduce((acc, item) => acc + item.quantity * item.price, 0),
                )}
              </span>
            </div>

            {Number(sale.discount) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted font-bold uppercase tracking-widest text-[10px]">
                  Descuento
                </span>
                <span className="font-black text-red-600 dark:text-red-400">
                  -{formatCurrency(Number(sale.discount))}
                </span>
              </div>
            )}

            {Number(sale.shipping) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted font-bold uppercase tracking-widest text-[10px]">
                  Costo de Envío
                </span>
                <span className="font-black text-foreground">
                  {formatCurrency(Number(sale.shipping))}
                </span>
              </div>
            )}

            <div className="flex justify-between border-t border-card-border pt-4">
              <span className="text-xl font-black text-foreground uppercase tracking-tighter">
                Total
              </span>
              <span className="text-3xl font-black text-foreground">
                {formatCurrency(Number(sale.total))}
              </span>
            </div>

            {/* Profit Analysis - Internal Only, admin-only */}
            {showCost && (
              <div className="mt-8 pt-6 border-t border-dashed border-card-border print:hidden">
                <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-2xl p-5 space-y-3">
                  <p className="text-[10px] font-black uppercase text-muted tracking-widest mb-2 flex items-center gap-2">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                      />
                    </svg>
                    Análisis de Rentabilidad
                  </p>

                  {(() => {
                    const saleSubtotal = sale.items.reduce(
                      (acc, item) => acc + item.price * item.quantity,
                      0,
                    );
                    const saleCost = sale.items.reduce(
                      (acc, item) => acc + Number(item.costPrice || 0) * item.quantity,
                      0,
                    );
                    const saleProfit = saleSubtotal - Number(sale.discount || 0) - saleCost;
                    const margin =
                      saleSubtotal > 0
                        ? (saleProfit / (saleSubtotal - Number(sale.discount || 0))) * 100
                        : 0;

                    return (
                      <>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted font-medium">Costo Total de Mercadería</span>
                          <span className="font-bold text-foreground opacity-60">
                            {formatCurrency(saleCost)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-bold text-foreground">Utilidad Bruta</span>
                          <div className="text-right">
                            <p className="text-lg font-black text-green-600 dark:text-green-400">
                              {formatCurrency(saleProfit)}
                            </p>
                            <p className="text-[10px] font-black text-green-700 dark:text-green-500 uppercase tracking-tighter bg-green-100 dark:bg-green-900/30 px-2 py-0.5 rounded-lg inline-block mt-1">
                              {margin.toFixed(1)}% Margen
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
                <p className="mt-3 text-[9px] text-muted italic text-center px-4">
                  * Cálculos internos basados en los costos históricos capturados al momento de la
                  venta.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-16 text-center border-t border-card-border/50 pt-8">
          <p className="text-sm italic text-muted font-medium">
            ¡Gracias por su compra en Raquel Boutique!
          </p>
        </div>
      </div>
    </div>
  );
}
