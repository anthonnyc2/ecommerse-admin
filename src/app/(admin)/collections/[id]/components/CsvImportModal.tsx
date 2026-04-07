"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon, PlusIcon, ArrowUpTrayIcon } from "@heroicons/react/20/solid";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { formatNumber } from "@/lib/utils/currency";
import { importCsvAction } from "../actions";
import { CsvImportRow } from "@/core/use-cases/ImportPurchaseOrderCsv";
import { STYLES, ImportConfig } from "../utils";
import { MESSAGES } from "@/lib/messages";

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
    orderDate: new Date().toISOString().split("T")[0],
    exchangeRate: "",
    shippingEur: "",
    notes: "",
  });
  const [importRegisterFinance, setImportRegisterFinance] = useState(false);
  const [importAccountId, setImportAccountId] = useState<string>("none");
  const [importCustomRate, setImportCustomRate] = useState<string>("");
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

    startTransition(async () => {
      const result = await importCsvAction({
        collectionId,
        supplier: importConfig.supplier,
        orderDate: importConfig.orderDate,
        exchangeRate,
        shippingEur: importConfig.shippingEur ? parseFloat(importConfig.shippingEur) : null,
        notes: importConfig.notes,
        rows: parsedRows,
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

  const importFinancialPreview = useMemo(() => {
    if (!importRegisterFinance || importAccountId === "none" || !parsedRows.length) return null;
    const account = allAccounts.find((a) => a.id === importAccountId);
    if (!account) return null;

    const itemsTotalEur = parsedRows.reduce((sum, r) => sum + r.quantity * (r.costEur || 0), 0);
    const exRate = importCustomRate
      ? parseFloat(importCustomRate)
      : parseFloat(importConfig.exchangeRate) || 1;
    const amountInAccCurrency = account.currency === "EUR" ? itemsTotalEur : itemsTotalEur * exRate;
    const isInsufficient = amountInAccCurrency > (account.balance || 0);

    return {
      totalEur: itemsTotalEur,
      totalAcc: amountInAccCurrency,
      currency: account.currency,
      balance: account.balance || 0,
      isInsufficient,
    };
  }, [
    importRegisterFinance,
    importAccountId,
    importCustomRate,
    parsedRows,
    importConfig.exchangeRate,
    allAccounts,
  ]);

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
          <button onClick={onClose} className="text-muted hover:text-foreground transition-colors">
            <XMarkIcon className="h-6 w-6" />
          </button>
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
                <div>
                  <label className={STYLES.LABEL_CAPS}>Proveedor</label>
                  <input
                    type="text"
                    value={importConfig.supplier}
                    onChange={(e) => setImportConfig((c) => ({ ...c, supplier: e.target.value }))}
                    placeholder="Ej: AliExpress..."
                    className={STYLES.INPUT_FIELD}
                  />
                </div>
                <div>
                  <label className={STYLES.LABEL_CAPS}>Fecha del Pedido *</label>
                  <input
                    type="date"
                    value={importConfig.orderDate}
                    onChange={(e) => setImportConfig((c) => ({ ...c, orderDate: e.target.value }))}
                    className={STYLES.INPUT_FIELD}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={STYLES.LABEL_CAPS}>Tasa EUR→Bs. *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={importConfig.exchangeRate}
                    onChange={(e) =>
                      setImportConfig((c) => ({ ...c, exchangeRate: e.target.value }))
                    }
                    placeholder="42.50"
                    className={STYLES.INPUT_FIELD}
                  />
                </div>
                <div>
                  <label className={STYLES.LABEL_CAPS}>Costo Envío (EUR)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={importConfig.shippingEur}
                    onChange={(e) =>
                      setImportConfig((c) => ({ ...c, shippingEur: e.target.value }))
                    }
                    placeholder="0.00"
                    className={STYLES.INPUT_FIELD}
                  />
                </div>
              </div>
              <div>
                <label className={STYLES.LABEL_CAPS}>Notas (Opcional)</label>
                <textarea
                  rows={2}
                  value={importConfig.notes}
                  onChange={(e) => setImportConfig((c) => ({ ...c, notes: e.target.value }))}
                  placeholder="Completarios sobre este lote."
                  className={STYLES.INPUT_FIELD}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => setImportStep(2)}
                  disabled={!importConfig.orderDate || !importConfig.exchangeRate}
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95 font-bold"
                >
                  Continuar
                </button>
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
                  <button
                    onClick={() => downloadTemplate()}
                    className="px-4 py-2 rounded-xl border border-card-border text-[10px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all font-bold"
                  >
                    Descargar Plantilla
                  </button>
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
                <button
                  type="button"
                  onClick={() => setImportStep(1)}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all font-bold"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={handleParseCsv}
                  disabled={!csvText}
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95 font-bold"
                >
                  Validar Datos
                </button>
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
                    onClick={() => setImportRegisterFinance(!importRegisterFinance)}
                    className={`w-12 h-6 rounded-full p-1 transition-colors ${importRegisterFinance ? STYLES.BG_FOREGROUND : STYLES.TOGGLE_BG_OFF}`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full transition-all shadow-sm ${importRegisterFinance ? STYLES.TOGGLE_CIRCLE_ON : STYLES.TOGGLE_CIRCLE_OFF}`}
                    />
                  </button>
                </div>

                {importRegisterFinance && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <select
                      value={importAccountId}
                      onChange={(e) => setImportAccountId(e.target.value)}
                      className={STYLES.INPUT_FIELD + " font-bold opacity-80"}
                    >
                      <option value="none">Seleccionar cuenta...</option>
                      {allAccounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.currency}) - Saldo: {formatNumber(a.balance)}
                        </option>
                      ))}
                    </select>

                    {importAccountId !== "none" &&
                      allAccounts.find((a) => a.id === importAccountId)?.currency !== "EUR" && (
                        <input
                          type="number"
                          step="0.001"
                          value={importCustomRate}
                          onChange={(e) => setImportCustomRate(e.target.value)}
                          placeholder={`Tasa de recepción (Opcional, defecto: ${importConfig.exchangeRate || 1})`}
                          className={STYLES.INPUT_FIELD + " font-bold"}
                        />
                      )}

                    {importFinancialPreview && (
                      <div
                        className={`p-4 rounded-2xl shadow-xl transition-colors ${importFinancialPreview.isInsufficient ? STYLES.ALERT_DANGER : STYLES.ALERT_NEUTRAL}`}
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-[9px] font-black uppercase opacity-60">
                              Pago Productos (CSV)
                            </p>
                            <p className="text-lg font-black">
                              {importFinancialPreview.currency === "BOB"
                                ? "Bs."
                                : importFinancialPreview.currency}{" "}
                              {formatNumber(importFinancialPreview.totalAcc)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-black uppercase opacity-60">
                              Saldo Disp.
                            </p>
                            <p className="text-xs font-bold">
                              {formatNumber(importFinancialPreview.balance)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-8">
                <button
                  type="button"
                  onClick={() => setImportStep(2)}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all font-bold"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={
                    isPending ||
                    (importRegisterFinance &&
                      (importAccountId === "none" || importFinancialPreview?.isInsufficient))
                  }
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95 font-bold"
                >
                  {isPending ? "Importando..." : "Confirmar e Importar"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
