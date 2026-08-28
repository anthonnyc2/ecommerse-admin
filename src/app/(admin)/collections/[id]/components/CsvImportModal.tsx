"use client";

import { useState, useMemo, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon, PlusIcon, ArrowUpTrayIcon } from "@heroicons/react/20/solid";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { formatNumber } from "@/lib/utils/currency";
import { importCsvAction } from "../actions";
import { CsvImportRow } from "@/core/use-cases/ImportPurchaseOrderCsv";
import type { PaymentInput } from "@/core/use-cases/RegisterPurchaseOrder";
import { STYLES, ImportConfig } from "../utils";
import { MESSAGES } from "@/lib/messages";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { getCurrentZonedDate } from "@/lib/utils/date";
import { useExchangeRatePrefill } from "@/lib/hooks/useExchangeRatePrefill";
import { RATE_DECIMALS } from "@/lib/exchange-rate-constants";

interface PaymentRow {
  accountId: string;
  amount: string;
  amountEur: string;
}

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionId: string;
  allAccounts: AccountWithBalance[];
}

const CSV_COLUMNS = [
  "product_name",
  "category",
  "brand",
  "color",
  "size",
  "sku",
  "price",
  "compare_at_price",
  "cost_eur",
  "quantity",
] as const;

const CSV_TEMPLATE =
  CSV_COLUMNS.join(",") +
  "\nConjunto Deportivo,Conjuntos,Nike,NEGRO,M,,150.00,,20.00,10\nVestido Floral,Vestidos,,ROSA,S,,380.00,420.00,35.00,5";

function parseCsv(text: string): { rows: CsvImportRow[]; errors: string[] } {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2)
    return { rows: [], errors: ["El CSV debe tener al menos una fila de datos."] };

  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ";" : ",";

  const header = firstLine.split(delimiter).map((h) => h.trim().toLowerCase());
  const errors: string[] = [];
  const rows: CsvImportRow[] = [];

  const parseNumeric = (val: string) => {
    if (!val) return NaN;
    const clean = val.replace(/[^0-9,.-]/g, "").replace(",", ".");
    return parseFloat(clean);
  };

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(delimiter).map((v) => v.trim());
    const get = (col: string) => values[header.indexOf(col)] ?? "";

    const productName = get("product_name");
    const price = parseNumeric(get("price"));
    const costEur = parseNumeric(get("cost_eur"));
    const quantity = parseInt(get("quantity").replace(/\D/g, "")) || 0;

    if (!productName) {
      errors.push(`Fila ${i + 1}: falta product_name`);
      continue;
    }
    if (isNaN(price)) {
      errors.push(`Fila ${i + 1}: precio inválido ("${get("price")}")`);
      continue;
    }
    if (isNaN(costEur)) {
      errors.push(`Fila ${i + 1}: costo EUR inválido ("${get("cost_eur")}")`);
      continue;
    }

    rows.push({
      productName,
      category: get("category"),
      brand: get("brand"),
      color: get("color"),
      size: get("size"),
      sku: get("sku"),
      price,
      compareAtPrice: get("compare_at_price") ? parseNumeric(get("compare_at_price")) : null,
      costEur,
      quantity,
    });
  }

  return { rows, errors };
}

function downloadTemplate() {
  const blob = new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "plantilla_importacion.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function CsvImportModal({
  isOpen,
  onClose,
  collectionId,
  allAccounts,
}: CsvImportModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [importStep, setImportStep] = useState<1 | 2 | 3>(1);
  const [importConfig, setImportConfig] = useState<ImportConfig>({
    supplier: "",
    orderDate: getCurrentZonedDate(),
    exchangeRate: "",
    shippingEur: "",
    notes: "",
  });
  const [importRegisterFinance, setImportRegisterFinance] = useState(false);
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);

  const { suggestedRate, isLoading: isLoadingRate } = useExchangeRatePrefill("EUR");
  const suggestedRateFormatted =
    suggestedRate !== null ? suggestedRate.toFixed(RATE_DECIMALS) : null;

  useEffect(() => {
    if (suggestedRateFormatted !== null && !importConfig.exchangeRate) {
      // Prefilling from a suggestion fetched from an external API, not derived from render state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setImportConfig((c) => ({ ...c, exchangeRate: suggestedRateFormatted }));
    }
    // Only meant to prefill once when a suggestion arrives for the still-empty field.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestedRateFormatted]);

  const addPaymentRow = () =>
    setPaymentRows((prev) => [...prev, { accountId: "none", amount: "", amountEur: "" }]);
  const removePaymentRow = (i: number) =>
    setPaymentRows((prev) => prev.filter((_, idx) => idx !== i));
  const updatePaymentRow = (i: number, field: keyof PaymentRow, value: string) =>
    setPaymentRows((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)),
    );
  const [csvText, setCsvText] = useState("");
  const [parsedRows, setParsedRows] = useState<CsvImportRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const arrayBuffer = ev.target?.result as ArrayBuffer;
      try {
        const decoder = new TextDecoder("utf-8", { fatal: true });
        const text = decoder.decode(arrayBuffer);
        setCsvText(text);
      } catch {
        const fallbackDecoder = new TextDecoder("windows-1252");
        const text = fallbackDecoder.decode(arrayBuffer);
        setCsvText(text);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleParseCsv = () => {
    const { rows, errors } = parseCsv(csvText);
    setParsedRows(rows);
    setParseErrors(errors);
    if (rows.length > 0) setImportStep(3);
  };

  const handleConfirmImport = () => {
    const exchangeRate = parseFloat(importConfig.exchangeRate);
    if (isNaN(exchangeRate) || exchangeRate <= 0) {
      alert(MESSAGES.VALIDATIONS.RATE_REQUIRED);
      return;
    }

    let payments: PaymentInput[] | undefined;
    if (importRegisterFinance && paymentRows.length > 0) {
      const validRows = paymentRows.filter(
        (row) => row.accountId !== "none" && parseFloat(row.amount) > 0,
      );
      if (validRows.length > 0) {
        payments = validRows.map((row) => {
          const account = allAccounts.find((a) => a.id === row.accountId)!;
          const amount = parseFloat(row.amount);
          const amountEur = parseFloat(row.amountEur);
          return {
            accountId: row.accountId,
            amount,
            currency: account.currency,
            exchangeRate:
              account.currency !== "EUR" && amount > 0 && amountEur > 0
                ? parseFloat((amount / amountEur).toFixed(6))
                : undefined,
          };
        });
      }
    }

    startTransition(async () => {
      const result = await importCsvAction({
        collectionId,
        supplier: importConfig.supplier,
        orderDate: importConfig.orderDate,
        exchangeRate,
        shippingEur: importConfig.shippingEur ? parseFloat(importConfig.shippingEur) : null,
        notes: importConfig.notes,
        rows: parsedRows,
        payments,
      });

      if (result?.success) {
        onClose();
        router.refresh();
      } else if (result?.validationErrors) {
        const errorMsg = [
          "No se puede importar el archivo debido a los siguientes errores:",
          ...result.validationErrors.map((err) => `- ${err}`),
          "\nPor favor corrija el archivo CSV y vuelva a intentarlo.",
        ].join("\n");
        alert(errorMsg);
      } else {
        alert(result?.error || "Error al importar.");
      }
    });
  };

  const orderTotalEur = useMemo(
    () => parsedRows.reduce((sum, r) => sum + r.quantity * r.costEur, 0),
    [parsedRows],
  );

  const importFinancialPreview = useMemo(() => {
    if (!importRegisterFinance || paymentRows.length === 0) return null;

    const rowPreviews = paymentRows.map((row) => {
      const account = allAccounts.find((a) => a.id === row.accountId);
      const amount = parseFloat(row.amount) || 0;
      const amountEur = account?.currency === "EUR" ? amount : parseFloat(row.amountEur) || 0;
      return { account, amount, amountEur };
    });

    const totalEur = rowPreviews.reduce((sum, r) => sum + r.amountEur, 0);
    const hasInsufficientFunds = rowPreviews.some(
      ({ account, amount }) => account && amount > 0 && amount > account.balance,
    );
    const isValid = !hasInsufficientFunds && Math.abs(totalEur - orderTotalEur) < 0.01;

    return { totalEur, orderTotalEur, rowPreviews, hasInsufficientFunds, isValid };
  }, [importRegisterFinance, paymentRows, allAccounts, orderTotalEur]);

  if (!isOpen) return null;

  return (
    <div className={STYLES.MODAL_OVERLAY}>
      <div className={`${STYLES.MODAL_CONTAINER} max-w-2xl`}>
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center">
              <ArrowUpTrayIcon className="w-5 h-5 text-foreground" />
            </div>
            <div>
              <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                Importar CSV
              </h3>
              <p className="text-[10px] font-bold text-muted uppercase tracking-widest mt-0.5">
                Paso {importStep} de 3 · {importStep === 1 && "Configurar lote"}
                {importStep === 2 && "Subir CSV"}
                {importStep === 3 && "Confirmar"}
              </p>
            </div>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="text-muted hover:text-foreground"
          >
            <XMarkIcon className="h-6 w-6" />
          </Button>
        </div>

        {/* Stepper Header */}
        <div className="flex items-center justify-start gap-2 mb-10">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-[10px] transition-all border-2 ${
                  importStep >= s
                    ? "bg-foreground border-foreground text-background shadow-sm"
                    : "bg-card border-card-border text-muted"
                }`}
              >
                {s}
              </div>
              {s < 3 && (
                <div
                  className={`w-12 h-0.5 mx-1 transition-colors ${
                    importStep > s ? STYLES.BG_FOREGROUND : "bg-card-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        <div className="space-y-6">
          {/* STEP 1: Config Initial */}
          {importStep === 1 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Proveedor"
                  type="text"
                  value={importConfig.supplier}
                  onChange={(e) => setImportConfig((c) => ({ ...c, supplier: e.target.value }))}
                  placeholder="Ej: AliExpress..."
                />
                <Input
                  label="Fecha del Pedido *"
                  type="date"
                  value={importConfig.orderDate}
                  onChange={(e) => setImportConfig((c) => ({ ...c, orderDate: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Tasa EUR→Bs. *"
                    type="number"
                    step="0.01"
                    value={importConfig.exchangeRate}
                    onChange={(e) =>
                      setImportConfig((c) => ({ ...c, exchangeRate: e.target.value }))
                    }
                    placeholder="42.50"
                  />
                  {isLoadingRate && (
                    <p className="mt-1.5 ml-1 text-[10px] text-muted">
                      Obteniendo tasa de cambio sugerida...
                    </p>
                  )}
                  {!isLoadingRate &&
                    suggestedRateFormatted !== null &&
                    importConfig.exchangeRate !== suggestedRateFormatted && (
                      <p className="mt-1.5 ml-1 text-[10px] text-muted">
                        Sugerida: {suggestedRateFormatted}{" "}
                        <button
                          type="button"
                          onClick={() =>
                            setImportConfig((c) => ({
                              ...c,
                              exchangeRate: suggestedRateFormatted,
                            }))
                          }
                          className="underline font-bold text-foreground"
                        >
                          Usar sugerida
                        </button>
                      </p>
                    )}
                </div>
                <Input
                  label="Costo Envío (EUR)"
                  type="number"
                  step="0.01"
                  value={importConfig.shippingEur}
                  onChange={(e) => setImportConfig((c) => ({ ...c, shippingEur: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
              <TextArea
                label="Notas (Opcional)"
                rows={2}
                value={importConfig.notes}
                onChange={(e) => setImportConfig((c) => ({ ...c, notes: e.target.value }))}
                placeholder="Completarios sobre este lote."
              />

              <div className="flex gap-3 pt-4">
                <Button type="button" variant="light" onClick={onClose} className="flex-1">
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setImportStep(2)}
                  disabled={!importConfig.orderDate || !importConfig.exchangeRate}
                  className="flex-1"
                >
                  Continuar
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: CSV Upload */}
          {importStep === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-card-border rounded-3xl bg-neutral-50/50 dark:bg-neutral-900/30">
                <div className="w-16 h-16 bg-neutral-100 dark:bg-neutral-800 rounded-2xl flex items-center justify-center mb-4">
                  <ArrowUpTrayIcon className="w-8 h-8 text-foreground/40" />
                </div>
                <p className="text-sm font-bold text-foreground mb-1">Subir archivo CSV</p>
                <p className="text-xs text-muted mb-6">
                  Arrastra tu archivo o haz clic para buscar
                </p>

                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csv-upload-input"
                />
                <div className="flex gap-3">
                  <Button onClick={() => downloadTemplate()} variant="light" size="sm">
                    Descargar Plantilla
                  </Button>
                  <label
                    htmlFor="csv-upload-input"
                    className="px-6 py-2 rounded-xl bg-foreground text-background text-[10px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 transition-all cursor-pointer active:scale-95 font-bold"
                  >
                    Seleccionar Archivo
                  </label>
                </div>
              </div>

              {csvText && (
                <div className="p-4 rounded-xl border border-card-border bg-neutral-50/50 dark:bg-neutral-900/50">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <p className="text-[11px] font-black uppercase tracking-widest">
                      Archivo cargado correctamente
                    </p>
                  </div>
                  <pre className="text-[10px] font-mono text-muted overflow-x-auto p-2 bg-neutral-100 dark:bg-neutral-800 rounded-lg max-h-32">
                    {csvText.substring(0, 500)}...
                  </pre>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="light"
                  onClick={() => setImportStep(1)}
                  className="flex-1"
                >
                  Volver
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleParseCsv}
                  disabled={!csvText}
                  className="flex-1"
                >
                  Validar Datos
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Confirm & Financial */}
          {importStep === 3 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="p-5 rounded-2xl bg-green-500/5 dark:bg-green-500/[0.08] border border-green-500/20 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                    <PlusIcon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-sm font-bold text-green-700 dark:text-green-400">
                    Se importarán {parsedRows.length} registros (Total:{" "}
                    {parsedRows.reduce((a, b) => a + b.quantity, 0)} unidades).
                  </p>
                </div>
              </div>

              {parsedRows.length > 0 && (
                <div className="border border-card-border rounded-xl overflow-hidden max-h-[30vh] overflow-y-auto custom-scrollbar mb-4">
                  <table className="w-full text-[10px]">
                    <thead className="bg-neutral-50 dark:bg-neutral-900/50 sticky top-0 z-10">
                      <tr className="font-black uppercase tracking-widest text-muted border-b border-card-border">
                        <th className="py-2 px-3 text-left">Producto</th>
                        <th className="py-2 px-3 text-center">Color/Talla</th>
                        <th className="py-2 px-3 text-center w-16">Cant.</th>
                        <th className="py-2 px-3 text-right">Costo (€)</th>
                        <th className="py-2 px-3 text-right">Costo (Bs.)</th>
                        <th className="py-2 px-3 text-right">Venta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-card-border/30">
                      {parsedRows.map((row, idx) => (
                        <tr
                          key={idx}
                          className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors"
                        >
                          <td className="py-2 px-3">
                            <div className="font-bold text-foreground truncate max-w-[120px]">
                              {row.productName}
                            </div>
                            {row.sku && (
                              <div className="font-mono text-[8px] opacity-40">{row.sku}</div>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center text-muted font-bold capitalize">
                            {row.color || "-"} / {row.size || "-"}
                          </td>
                          <td className="py-2 px-3 text-center font-black">{row.quantity}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            {row.costEur.toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                            {(row.costEur * (parseFloat(importConfig.exchangeRate) || 0)).toFixed(
                              2,
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-green-600 dark:text-green-400">
                            {row.price.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="text-[9px] text-muted italic mt-[-8px] mb-4">
                * Costo Bs. estimado (sin envío). El costo real se ajusta al marcar el pedido como
                recibido.
              </p>

              {parseErrors.length > 0 && (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-600 dark:text-red-400 max-h-32 overflow-y-auto">
                  <p className="font-bold uppercase tracking-widest mb-1">
                    Advertencias detectadas:
                  </p>
                  <ul className="space-y-1">
                    {parseErrors.map((err, idx) => (
                      <li key={idx}>- {err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-4 border-t border-card-border space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-black uppercase tracking-widest text-foreground">
                    Registrar Pago de Productos
                  </span>
                  <button
                    onClick={() => {
                      setImportRegisterFinance(!importRegisterFinance);
                      if (importRegisterFinance) setPaymentRows([]);
                    }}
                    className={`w-12 h-6 rounded-full p-1 transition-colors ${importRegisterFinance ? STYLES.BG_FOREGROUND : STYLES.TOGGLE_BG_OFF}`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full transition-all shadow-sm ${importRegisterFinance ? STYLES.TOGGLE_CIRCLE_ON : STYLES.TOGGLE_CIRCLE_OFF}`}
                    />
                  </button>
                </div>

                {importRegisterFinance && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    {paymentRows.map((row, i) => {
                      const account = allAccounts.find((a) => a.id === row.accountId);
                      const selectedInOtherRows = new Set(
                        paymentRows.filter((_, idx) => idx !== i).map((r) => r.accountId),
                      );
                      const availableAccounts = allAccounts.filter(
                        (a) => !selectedInOtherRows.has(a.id),
                      );
                      const parsedAmount = parseFloat(row.amount);
                      let amountError: string | undefined;
                      if (account) {
                        if (parsedAmount <= 0 || isNaN(parsedAmount)) {
                          amountError = "Requerido";
                        } else if (parsedAmount > account.balance) {
                          amountError = "Saldo insuficiente";
                        }
                      }
                      return (
                        <div key={i} className="flex gap-2 items-start">
                          <select
                            value={row.accountId}
                            onChange={(e) => updatePaymentRow(i, "accountId", e.target.value)}
                            className={STYLES.INPUT_FIELD + " flex-1 min-w-0 font-bold"}
                          >
                            <option value="none">Seleccionar cuenta...</option>
                            {availableAccounts.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name} ({a.currency}) — {formatNumber(a.balance)}
                              </option>
                            ))}
                          </select>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={row.amount}
                            onChange={(e) => updatePaymentRow(i, "amount", e.target.value)}
                            placeholder="Monto"
                            className="w-24 font-bold"
                            containerClassName="w-24 shrink-0"
                            error={row.amount !== "" ? amountError : undefined}
                          />
                          {account && account.currency !== "EUR" && (
                            <Input
                              type="number"
                              step="0.01"
                              min="0"
                              value={row.amountEur}
                              onChange={(e) => updatePaymentRow(i, "amountEur", e.target.value)}
                              placeholder="≈ EUR"
                              className="w-24 font-bold"
                              containerClassName="w-24 shrink-0"
                            />
                          )}
                          <Button
                            onClick={() => removePaymentRow(i)}
                            variant="ghost-danger"
                            size="icon"
                            className="p-1 shrink-0"
                          >
                            <XMarkIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={addPaymentRow}
                      className="text-xs font-bold text-muted hover:text-foreground underline underline-offset-2 transition-colors"
                    >
                      + Agregar método de pago
                    </button>

                    {importFinancialPreview && importFinancialPreview.totalEur > 0 && (
                      <div
                        className={`p-4 rounded-2xl shadow-xl transition-colors ${importFinancialPreview.isValid ? STYLES.ALERT_NEUTRAL : STYLES.ALERT_DANGER}`}
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-[9px] font-black uppercase opacity-60">
                              Total Pagado
                            </p>
                            <p className="text-lg font-black">
                              €{formatNumber(importFinancialPreview.totalEur)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-black uppercase opacity-60">
                              Total Pedido
                            </p>
                            <p className="text-lg font-black">
                              €{formatNumber(importFinancialPreview.orderTotalEur)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-8">
                <Button
                  type="button"
                  variant="light"
                  onClick={() => setImportStep(2)}
                  className="flex-1"
                >
                  Volver
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleConfirmImport}
                  isLoading={isPending}
                  disabled={
                    importRegisterFinance &&
                    paymentRows.length > 0 &&
                    importFinancialPreview?.isValid !== true
                  }
                  className="flex-1"
                >
                  Confirmar e Importar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
