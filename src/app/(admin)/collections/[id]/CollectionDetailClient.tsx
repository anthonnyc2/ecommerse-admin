"use client";

import { useState, useTransition, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PlusIcon,
  CheckIcon,
  XMarkIcon,
  ArchiveBoxIcon,
  ArrowUpTrayIcon,
  PencilSquareIcon,
} from "@heroicons/react/20/solid";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductSearch, { Variant } from "@/components/ProductSearch";
import { CollectionWithStats, PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { FinancialTransaction } from "@/core/domain/entities/Transaction";

interface ImportConfig {
  supplier: string;
  orderDate: string;
  exchangeRate: string;
  shippingEur: string;
  notes: string;
}
import {
  createPurchaseOrderAction,
  receivePurchaseOrderAction,
  cancelPurchaseOrderAction,
  updatePurchaseOrderAction,
  importCsvAction,
  CsvImportRow,
  getPurchaseOrderTransactionAction,
} from "./actions";
import { formatCurrency, formatNumber } from "@/lib/utils/currency";

// ─── CSV helpers ────────────────────────────────────────────────────────────────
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

  // 1. Detección automática de delimitador (, o ;)
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ";" : ",";

  const header = firstLine.split(delimiter).map((h) => h.trim().toLowerCase());
  const errors: string[] = [];
  const rows: CsvImportRow[] = [];

  // Función para procesar números con coma decimal o puntos
  const parseNumeric = (val: string) => {
    if (!val) return NaN;
    // Reemplaza coma por punto y quita caracteres no numéricos (excepto punto/menos)
    const clean = val.replace(/[^0-9,.-]/g, "").replace(",", ".");
    return parseFloat(clean);
  };

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(delimiter).map((v) => v.trim());
    const get = (col: string) => values[header.indexOf(col)] ?? "";

    const productName = get("product_name");
    const price = parseNumeric(get("price"));
    const costEur = parseNumeric(get("cost_eur"));
    const quantity = parseInt(get("quantity").replace(/[^0-9]/g, "")) || 0;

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

// ─── ROI Bar ───────────────────────────────────────────────────────────────────
function RoiBar({ percent }: { percent: number }) {
  const clamped = Math.min(percent, 100);
  const color = clamped >= 100 ? "bg-green-500" : clamped >= 60 ? "bg-amber-400" : "bg-red-500";
  return (
    <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-3 overflow-hidden">
      <div
        className={`h-3 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

// ─── Status Badge ───────────────────────────────────────────────────────────────
function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING:
      "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
    PARTIAL:
      "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50",
    RECEIVED:
      "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50",
    CANCELLED: "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border",
  };
  const labels: Record<string, string> = {
    PENDING: "Pendiente",
    PARTIAL: "Parcial",
    RECEIVED: "Recibido",
    CANCELLED: "Cancelado",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${map[status] ?? ""}`}
    >
      {labels[status] ?? status}
    </span>
  );
}

// ─── Interfaces ──────────────────────────────────────────────────────────────────
interface ReceiveItem {
  itemId: string;
  variantLabel: string;
  quantityOrdered: number;
  quantityReceived: number;
}

interface OrderLine {
  variantId: string;
  label: string;
  sku: string;
  costEur: number;
  quantityOrdered: number;
}

// ─── Main ───────────────────────────────────────────────────────────────────────
export default function CollectionDetailClient({
  collection,
  allVariants,
  allAccounts = [],
}: {
  collection: CollectionWithStats;
  allVariants: Variant[];
  allAccounts: AccountWithBalance[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New order modal
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderLines, setOrderLines] = useState<OrderLine[]>([]);
  const [orderForm, setOrderForm] = useState({
    supplier: "",
    orderDate: new Date().toISOString().split("T")[0],
    exchangeRate: "",
    shippingEur: "",
    notes: "",
  });
  const [orderRegisterFinance, setOrderRegisterFinance] = useState(false);
  const [orderAccountId, setOrderAccountId] = useState<string>("none");
  const [orderCustomRate, setOrderCustomRate] = useState<string>("");

  // Edit order
  const [editingOrder, setEditingOrder] = useState<PurchaseOrderWithItems | null>(null);
  const [existingTransaction, setExistingTransaction] = useState<FinancialTransaction | null>(null);

  // Receive modal
  const [receivingOrder, setReceivingOrder] = useState<PurchaseOrderWithItems | null>(null);
  const [receiveItems, setReceiveItems] = useState<ReceiveItem[]>([]);
  const [receiveShipping, setReceiveShipping] = useState("");
  const [receiveRegisterFinance, setReceiveRegisterFinance] = useState(false);
  const [receiveAccountId, setReceiveAccountId] = useState<string>("none");
  const [receiveCustomRate, setReceiveCustomRate] = useState<string>("");

  // CSV Import modal (3 steps)
  const [importStep, setImportStep] = useState<0 | 1 | 2 | 3>(0); // 0=closed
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

  const openImport = () => {
    setImportStep(1);
  };
  const closeImport = () => {
    setImportStep(0);
    setCsvText("");
    setParsedRows([]);
    setParseErrors([]);
    setImportRegisterFinance(false);
    setImportAccountId("none");
    setImportCustomRate("");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const arrayBuffer = ev.target?.result as ArrayBuffer;
      // Intentar decodificar como UTF-8 de forma estricta
      try {
        const decoder = new TextDecoder("utf-8", { fatal: true });
        const text = decoder.decode(arrayBuffer);
        setCsvText(text);
      } catch {
        // Si falla, probar con Windows-1252 (estándar de Excel en español/latinoamérica)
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
      alert("La tasa de cambio es requerida.");
      return;
    }

    startTransition(async () => {
      const result = await importCsvAction({
        collectionId: collection.id,
        supplier: importConfig.supplier,
        orderDate: importConfig.orderDate,
        exchangeRate,
        shippingEur: importConfig.shippingEur ? parseFloat(importConfig.shippingEur) : null,
        notes: importConfig.notes,
        rows: parsedRows,
      });

      if (result?.success) {
        setOrderLines([]);
        setOrderRegisterFinance(false);
        setOrderAccountId("none");
        closeImport();
        router.refresh();
      } else if (result?.validationErrors) {
        const errorMsg = [
          "No se puede importar el archivo debido a los siguientes errores:",
          ...result.validationErrors.map((err) => `- ${err}`),
          "\nPor favor corrija el archivo CSV y vuelva a intentarlo."
        ].join("\n");
        alert(errorMsg);
      } else {
        alert(result?.error || "Error al importar.");
      }
    });
  };

  // ── Order handlers ──────────────────────────────────────────────────────────
  const handleAddToOrder = (variant: Variant) => {
    setOrderLines((prev) => {
      if (prev.find((l) => l.variantId === variant.variantId)) return prev;
      return [
        ...prev,
        {
          variantId: variant.variantId,
          label: `${variant.name} ${variant.color ? `(${variant.color})` : ""} ${variant.size ? `[${variant.size}]` : ""}`.trim(),
          sku: variant.sku,
          costEur: variant.price / (parseFloat(orderForm.exchangeRate) || 1), // Sugerir un costo basado en precio y tasa
          quantityOrdered: 1,
        },
      ];
    });
  };

  const updateLine = (variantId: string, field: "costEur" | "quantityOrdered", value: number) => {
    setOrderLines((prev) =>
      prev.map((l) => (l.variantId === variantId ? { ...l, [field]: value } : l)),
    );
  };

  const removeLine = (variantId: string) => {
    setOrderLines((prev) => prev.filter((l) => l.variantId !== variantId));
  };

  const openEditOrder = async (order: PurchaseOrderWithItems) => {
    setEditingOrder(order);
    setOrderForm({
      supplier: order.supplier ?? "",
      orderDate: order.orderDate,
      exchangeRate: order.exchangeRate.toString(),
      shippingEur: order.shippingEur?.toString() ?? "",
      notes: order.notes ?? "",
    });
    setOrderLines(
      order.items.map((item) => ({
        variantId: item.variantId,
        label:
          `${item.productName ?? ""} ${item.variantColor ? `(${item.variantColor})` : ""} ${item.variantSize ? `[${item.variantSize}]` : ""}`.trim(),
        sku: item.variantSku ?? "",
        costEur: item.costEur,
        quantityOrdered: item.quantityOrdered,
      })),
    );
    setIsOrderModalOpen(true);
    
    // Buscar si ya tiene un pago asociado
    const tx = await getPurchaseOrderTransactionAction(order.id);
    setExistingTransaction(tx);
  };

  const handleSubmitOrder = () => {
    if (orderLines.length === 0) {
      alert("Debes agregar al menos un producto al pedido.");
      return;
    }

    const exRate = parseFloat(orderForm.exchangeRate);
    if (isNaN(exRate) || exRate <= 0) {
      alert("La tasa de cambio es obligatoria y debe ser mayor a 0.");
      return;
    }

    const invalidLines = orderLines.filter((l) => l.costEur <= 0);
    if (invalidLines.length > 0) {
      alert("Todos los productos deben tener un costo en euros mayor a 0.");
      return;
    }

    const formData = new FormData();
    formData.set("supplier", orderForm.supplier);
    formData.set("orderDate", orderForm.orderDate);
    formData.set("exchangeRate", orderForm.exchangeRate);
    formData.set("shippingEur", orderForm.shippingEur);
    formData.set("notes", orderForm.notes);

    if (orderRegisterFinance && orderAccountId !== "none") {
      formData.set("registrarPago", "true");
      formData.set("accountId", orderAccountId);
      const acc = allAccounts.find((a) => a.id === orderAccountId);
      if (acc) formData.set("accountCurrency", acc.currency);
      if (orderCustomRate) formData.set("customRate", orderCustomRate);
    }
    formData.set(
      "items",
      JSON.stringify(
        orderLines.map((l) => ({
          variantId: l.variantId,
          quantityOrdered: l.quantityOrdered,
          costEur: l.costEur,
        })),
      ),
    );

    startTransition(async () => {
      const result = editingOrder
        ? await updatePurchaseOrderAction(editingOrder.id, collection.id, formData)
        : await createPurchaseOrderAction(collection.id, formData);

      if (result?.success) {
        setIsOrderModalOpen(false);
        setEditingOrder(null);
        setOrderLines([]);
        setOrderRegisterFinance(false);
        setOrderAccountId("none");
        setOrderCustomRate("");
        setExistingTransaction(null);
        setOrderForm({
          supplier: "",
          orderDate: new Date().toISOString().split("T")[0],
          exchangeRate: "",
          shippingEur: "",
          notes: "",
        });
        router.refresh();
      } else {
        alert(result?.error || "Error al procesar el pedido.");
      }
    });
  };

  // ── Receive handlers ────────────────────────────────────────────────────────
  const openReceiveModal = (order: PurchaseOrderWithItems) => {
    setReceivingOrder(order);
    setReceiveShipping(order.shippingEur?.toString() ?? "");
    setReceiveRegisterFinance(false);
    setReceiveAccountId("none");
    setReceiveCustomRate("");
    setReceiveItems(
      order.items.map((item) => ({
        itemId: item.id,
        variantLabel:
          `${item.productName ?? ""} ${item.variantColor ? `(${item.variantColor})` : ""} ${item.variantSize ? `[${item.variantSize}]` : ""}`.trim(),
        quantityOrdered: item.quantityOrdered,
        quantityReceived: item.quantityOrdered,
      })),
    );
  };

  const updateReceiveQty = (itemId: string, qty: number) => {
    setReceiveItems((prev) =>
      prev.map((ri) => (ri.itemId === itemId ? { ...ri, quantityReceived: qty } : ri)),
    );
  };

  const handleSubmitReceive = () => {
    if (!receivingOrder) return;
    const formData = new FormData();
    formData.set("shippingEur", receiveShipping || "0");
    formData.set(
      "receivedItems",
      JSON.stringify(
        receiveItems.map((ri) => ({ itemId: ri.itemId, quantityReceived: ri.quantityReceived })),
      ),
    );

    if (receiveRegisterFinance && receiveAccountId !== "none") {
      formData.set("registrarEnvio", "true");
      formData.set("accountId", receiveAccountId);
      const acc = allAccounts.find((a) => a.id === receiveAccountId);
      if (acc) formData.set("accountCurrency", acc.currency);
      if (receiveCustomRate) formData.set("customRate", receiveCustomRate);
    }

    startTransition(async () => {
      const result = await receivePurchaseOrderAction(receivingOrder.id, collection.id, formData);
      if (result?.success) {
        setReceivingOrder(null);
        setReceiveRegisterFinance(false);
        setReceiveAccountId("none");
        router.refresh();
      } else alert(result?.error || "Error al recibir el pedido.");
    });
  };

  const handleCancelOrder = (orderId: string) => {
    if (!confirm("¿Cancelar este pedido? Esta acción no actualiza el inventario.")) return;
    startTransition(async () => {
      const result = await cancelPurchaseOrderAction(orderId, collection.id);
      if (result?.error) alert(result.error);
      else router.refresh();
    });
  };

  // ─── Financial Previews ───────────────────────────────────────────────────
  const orderFinancialPreview = useMemo(() => {
    if (!orderRegisterFinance || orderAccountId === "none" || !orderLines.length) return null;
    const account = allAccounts.find((a) => a.id === orderAccountId);
    if (!account) return null;

    const itemsTotalEur = orderLines.reduce((sum, l) => sum + l.quantityOrdered * (Number(l.costEur) || 0), 0);
    const exRate = orderCustomRate ? parseFloat(orderCustomRate) : (parseFloat(orderForm.exchangeRate) || 1);
    const amountInAccCurrency = account.currency === "EUR" ? itemsTotalEur : itemsTotalEur * exRate;
    const isInsufficient = amountInAccCurrency > (account.balance || 0);

    return { totalEur: itemsTotalEur, totalAcc: amountInAccCurrency, currency: account.currency, balance: account.balance || 0, isInsufficient };
  }, [orderRegisterFinance, orderAccountId, orderCustomRate, orderLines, orderForm.exchangeRate, allAccounts]);

  const receiveFinancialPreview = useMemo(() => {
    if (!receiveRegisterFinance || receiveAccountId === "none") return null;
    const account = allAccounts.find((a) => a.id === receiveAccountId);
    if (!account) return null;

    const shippingEur = parseFloat(receiveShipping) || 0;
    const rateToUse = receiveCustomRate ? parseFloat(receiveCustomRate) : (receivingOrder?.exchangeRate || 1);
    const amountInAccCurrency = account.currency === "EUR" ? shippingEur : shippingEur * rateToUse;
    const isInsufficient = amountInAccCurrency > (account.balance || 0);

    return { totalEur: shippingEur, totalAcc: amountInAccCurrency, currency: account.currency, balance: account.balance || 0, isInsufficient };
  }, [receiveRegisterFinance, receiveAccountId, receiveShipping, receiveCustomRate, receivingOrder, allAccounts]);

  const importFinancialPreview = useMemo(() => {
    if (!importRegisterFinance || importAccountId === "none" || !parsedRows.length) return null;
    const account = allAccounts.find((a) => a.id === importAccountId);
    if (!account) return null;

    const itemsTotalEur = parsedRows.reduce((sum, r) => sum + r.quantity * (r.costEur || 0), 0);
    const exRate = importCustomRate ? parseFloat(importCustomRate) : (parseFloat(importConfig.exchangeRate) || 1);
    const amountInAccCurrency = account.currency === "EUR" ? itemsTotalEur : itemsTotalEur * exRate;
    const isInsufficient = amountInAccCurrency > (account.balance || 0);

    return { totalEur: itemsTotalEur, totalAcc: amountInAccCurrency, currency: account.currency, balance: account.balance || 0, isInsufficient };
  }, [importRegisterFinance, importAccountId, importCustomRate, parsedRows, importConfig.exchangeRate, allAccounts]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Colecciones", href: "/collections" },
          { label: collection.name },
        ]}
      />

      {/* Header */}
      <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link
                href="/collections"
                className="text-muted hover:text-foreground transition-colors"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </Link>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {collection.name}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${
                  collection.status === "OPEN"
                    ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50"
                    : "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border"
                }`}
              >
                {collection.status === "OPEN" ? "Activa" : "Cerrada"}
              </span>
            </div>
            {collection.season && <p className="text-sm text-muted ml-8">{collection.season}</p>}
          </div>

          {collection.status === "OPEN" && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={openImport}
                className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 py-2.5 text-sm font-black uppercase tracking-widest text-foreground shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all active:scale-95"
              >
                <ArrowUpTrayIcon className="h-4 w-4" />
                Importar CSV
              </button>
              <button
                onClick={() => {
                  setEditingOrder(null);
                  setOrderForm({
                    supplier: "",
                    orderDate: new Date().toISOString().split("T")[0],
                    exchangeRate: "",
                    shippingEur: "",
                    notes: "",
                  });
                  setOrderLines([]);
                  setIsOrderModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-black uppercase tracking-widest text-background shadow-lg hover:opacity-90 transition-all active:scale-95"
              >
                <PlusIcon className="h-5 w-5" />
                Nuevo Pedido
              </button>
            </div>
          )}
        </div>

        {/* ROI Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
              Invertido
            </p>
            <p className="text-xl font-black text-foreground">
              {formatCurrency(collection.totalInvestedBs)}
            </p>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
              Recuperado
            </p>
            <p className="text-xl font-black text-green-600 dark:text-green-400">
              {formatCurrency(collection.totalRecoveredBs)}
            </p>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">ROI</p>
            <p
              className={`text-xl font-black ${
                collection.roiPercent >= 100
                  ? "text-green-600 dark:text-green-400"
                  : collection.roiPercent >= 60
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-red-600 dark:text-red-400"
              }`}
            >
              {collection.roiPercent.toFixed(1)}%
            </p>
          </div>
        </div>
        <RoiBar percent={collection.roiPercent} />
        <p className="text-xs text-muted text-right">
          {formatCurrency(collection.totalInvestedBs - collection.totalRecoveredBs)} restante por
          recuperar
        </p>
      </div>

      {/* Purchase Orders List */}
      <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-card-border bg-neutral-50 dark:bg-neutral-900/50">
          <h2 className="text-[11px] font-black uppercase tracking-widest text-muted">
            Órdenes de Compra ({collection.orders?.length ?? 0})
          </h2>
        </div>

        {!collection.orders || collection.orders.length === 0 ? (
          <div className="p-12 text-center">
            <ArchiveBoxIcon className="mx-auto h-10 w-10 text-muted opacity-30 mb-3" />
            <p className="text-sm text-muted">No hay pedidos en esta colección.</p>
            {collection.status === "OPEN" && (
              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  onClick={() => setIsOrderModalOpen(true)}
                  className="text-sm font-bold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity"
                >
                  Crear el primer pedido →
                </button>
                <span className="text-muted">o</span>
                <button
                  onClick={openImport}
                  className="text-sm font-bold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity"
                >
                  Importar CSV →
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-card-border/50">
            {collection.orders.map((order) => {
              const subtotalEur = order.items.reduce(
                (sum, item) => sum + item.quantityOrdered * item.costEur,
                0,
              );
              const totalEur = subtotalEur + (order.shippingEur || 0);
              const totalInvertidoBs =
                order.status === "PENDING" || order.status === "CANCELLED"
                  ? totalEur * order.exchangeRate
                  : order.items.reduce(
                      (sum, item) => sum + item.quantityReceived * item.costPriceBs,
                      0,
                    );

              return (
                <div key={order.id} className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <OrderStatusBadge status={order.status} />
                        <span className="text-sm font-bold text-foreground">
                          {order.supplier ?? "Proveedor sin nombre"}
                        </span>
                        <span className="text-xs text-muted">{order.orderDate}</span>
                      </div>
                      <div className="flex items-center gap-4 mb-3 text-xs font-medium text-muted uppercase tracking-wider">
                        <span className="flex items-center gap-1.5">
                          <ArchiveBoxIcon className="h-3.5 w-3.5 opacity-50" />
                          {order.items.reduce((sum, item) => sum + item.quantityOrdered, 0)} piezas en total
                        </span>
                        {order.status !== 'PENDING' && (
                          <span className="text-green-600 dark:text-green-400">
                            ✓ {order.items.reduce((sum, item) => sum + item.quantityReceived, 0)} recibidas
                          </span>
                        )}
                      </div>
                      {order.notes && (
                        <p
                          className="text-[11px] text-muted italic bg-neutral-50 dark:bg-neutral-900/50 p-2 rounded-lg border border-card-border/50 mb-3 line-clamp-2"
                          title={order.notes}
                        >
                          &quot;{order.notes}&quot;
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-3">
                        {order.items.map((item) => (
                          <span
                            key={item.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-card-border px-2.5 py-1 text-[11px] font-bold text-foreground"
                          >
                            {item.productName}
                            {item.variantColor && (
                              <span className="text-muted">({item.variantColor})</span>
                            )}
                            {item.variantSize && (
                              <span className="text-muted">[{item.variantSize}]</span>
                            )}
                            <span className="text-muted">×{item.quantityOrdered}</span>
                            {order.status !== "PENDING" && (
                              <span
                                className={
                                  item.quantityReceived < item.quantityOrdered
                                    ? "text-amber-600"
                                    : "text-green-600"
                                }
                              >
                                ✓{item.quantityReceived}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-muted mt-2 border-t border-card-border/50 pt-2">
                        <span>Tasa: {order.exchangeRate}</span>
                        {order.shippingEur != null && (
                          <span>Envío: €{formatNumber(order.shippingEur)}</span>
                        )}
                        <span>Subtotal: €{formatNumber(subtotalEur)}</span>
                        <span className="font-bold text-foreground">
                          Total: €{formatNumber(totalEur)}
                        </span>
                        <span className="font-bold text-foreground">
                          Total Invertido: {formatCurrency(totalInvertidoBs)}
                        </span>
                        {order.receivedDate && <span>Recibido: {order.receivedDate}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {order.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => openEditOrder(order)}
                            disabled={isPending}
                            className="p-2 rounded-xl border border-card-border text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                            title="Editar pedido"
                          >
                            <PencilSquareIcon className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => openReceiveModal(order)}
                            disabled={isPending}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900/50 text-green-700 dark:text-green-400 text-[11px] font-black uppercase tracking-widest hover:bg-green-100 transition-all"
                          >
                            <CheckIcon className="h-4 w-4" />
                            Recibir
                          </button>
                          <button
                            onClick={() => handleCancelOrder(order.id)}
                            disabled={isPending}
                            className="p-2 rounded-xl border border-card-border text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                            title="Cancelar pedido"
                          >
                            <XMarkIcon className="h-5 w-5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════
          MODAL: NUEVO PEDIDO
      ═══════════════════════════════════════════════ */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-10 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-card w-full max-w-2xl rounded-3xl border border-card-border shadow-2xl p-8 animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center">
                  {editingOrder ? (
                    <PencilSquareIcon className="w-5 h-5 text-foreground" />
                  ) : (
                    <ArchiveBoxIcon className="w-5 h-5 text-foreground" />
                  )}
                </div>
                <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                  {editingOrder ? "Editar Pedido" : "Nuevo Pedido de Compra"}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsOrderModalOpen(false);
                  setEditingOrder(null);
                  setOrderLines([]);
                  setExistingTransaction(null);
                  setOrderRegisterFinance(false);
                }}
                className="text-muted hover:text-foreground transition-colors"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Proveedor
                  </label>
                  <input
                    type="text"
                    value={orderForm.supplier}
                    onChange={(e) => setOrderForm((f) => ({ ...f, supplier: e.target.value }))}
                    placeholder="Ej: AliExpress..."
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Fecha *
                  </label>
                  <input
                    type="date"
                    required
                    value={orderForm.orderDate}
                    onChange={(e) => setOrderForm((f) => ({ ...f, orderDate: e.target.value }))}
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Tasa EUR→Bs. *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    value={orderForm.exchangeRate}
                    onChange={(e) => setOrderForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                    placeholder="42.50"
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Envío estimado (EUR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={orderForm.shippingEur}
                    onChange={(e) => setOrderForm((f) => ({ ...f, shippingEur: e.target.value }))}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Buscar y Agregar Productos
                </label>
                <ProductSearch variants={allVariants} onSelect={handleAddToOrder} />
              </div>
              {orderLines.length > 0 && (
                <div className="border border-card-border rounded-xl overflow-hidden max-h-[35vh] overflow-y-auto custom-scrollbar">
                  <table className="w-full text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-900/50">
                      <tr className="text-[10px] font-black uppercase tracking-widest text-muted">
                        <th className="py-3 px-4 text-left">Producto</th>
                        <th className="py-3 px-4 text-center w-24">Cant.</th>
                        <th className="py-3 px-4 text-center w-32">Costo (€)</th>
                        <th className="py-3 px-4 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-card-border/50">
                      {orderLines.map((line) => (
                        <tr key={line.variantId}>
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-foreground text-xs">{line.label}</div>
                            <div className="font-mono text-[10px] text-muted opacity-50">
                              {line.sku}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="number"
                              min="1"
                              value={line.quantityOrdered}
                              onChange={(e) =>
                                updateLine(
                                  line.variantId,
                                  "quantityOrdered",
                                  parseInt(e.target.value) || 1,
                                )
                              }
                              className="w-full rounded-lg border border-card-border bg-neutral-50 dark:bg-neutral-900 py-1 px-2 text-center text-sm font-bold focus:ring-2 focus:ring-foreground"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.costEur || ""}
                              onChange={(e) =>
                                updateLine(
                                  line.variantId,
                                  "costEur",
                                  parseFloat(e.target.value) || 0,
                                )
                              }
                              placeholder="0.00"
                              className="w-full rounded-lg border border-card-border bg-neutral-50 dark:bg-neutral-900 py-1 px-2 text-center text-sm font-bold focus:ring-2 focus:ring-foreground"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            <button
                              onClick={() => removeLine(line.variantId)}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <XMarkIcon className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Notas (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Comentarios..."
                  className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div className="pt-4 border-t border-card-border flex justify-between items-center">
                <span className="text-[11px] font-black uppercase tracking-widest">Registrar Pago de Productos</span>
                <button 
                  onClick={() => setOrderRegisterFinance(!orderRegisterFinance)} 
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${orderRegisterFinance ? "bg-foreground" : "bg-neutral-200 dark:bg-neutral-800"}`}
                >
                  <div className={`w-4 h-4 rounded-full transition-all shadow-sm ${orderRegisterFinance ? "bg-background translate-x-6" : "bg-white dark:bg-neutral-400 translate-x-0"}`} />
                </button>
              </div>

              {orderRegisterFinance && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                  <select 
                    value={orderAccountId} 
                    onChange={(e) => setOrderAccountId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900/50 p-2.5 text-sm font-bold"
                  >
                    <option value="none">Seleccionar cuenta...</option>
                    {allAccounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.currency}) - Saldo: {formatNumber(a.balance)}</option>
                    ))}
                  </select>

                  {orderAccountId !== "none" && allAccounts.find(a => a.id === orderAccountId)?.currency !== "EUR" && (
                    <input 
                      type="number" 
                      step="0.01" 
                      value={orderCustomRate} 
                      onChange={(e) => setOrderCustomRate(e.target.value)}
                      placeholder={`Tasa EUR a ${allAccounts.find(a => a.id === orderAccountId)?.currency} (Opcional)`}
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2 px-4 text-xs font-bold"
                    />
                  )}

                  {existingTransaction && (
                    <div className="mt-4 p-5 rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/[0.08] flex items-start gap-4 animate-in fade-in slide-in-from-top-4">
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-amber-500/20 dark:bg-amber-500/30 flex items-center justify-center">
                        <ArchiveBoxIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">Pago Detectado</p>
                        <p className="text-xs text-foreground mt-1 leading-relaxed">
                          Este pedido ya tiene un pago registrado de <span className="font-bold underline decoration-amber-500/40">{existingTransaction.currency === 'BOB' ? 'Bs.' : existingTransaction.currency} {formatNumber(existingTransaction.amount)}</span>. 
                          Si editas los montos y marcas <span className="font-bold text-amber-700 dark:text-amber-400 italic">&quot;Registrar Pago&quot;</span>, el registro anterior será reemplazado automáticamente.
                        </p>
                      </div>
                    </div>
                  )}

                  {orderFinancialPreview && (
                    <div className={`p-4 rounded-2xl shadow-lg transition-colors ${orderFinancialPreview.isInsufficient ? "bg-red-500 text-white" : "bg-neutral-100 dark:bg-neutral-800 text-foreground"}`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-[9px] font-black uppercase opacity-60">Pago Productos</p>
                          <p className="text-lg font-black">{orderFinancialPreview.currency === "BOB" ? "Bs." : orderFinancialPreview.currency} {formatNumber(orderFinancialPreview.totalAcc)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] font-black uppercase opacity-60">Saldo Disp.</p>
                          <p className="text-xs font-bold">{formatNumber(orderFinancialPreview.balance)}</p>
                        </div>
                      </div>
                      <p className="mt-2 text-[10px] font-bold opacity-70 border-t border-current/10 pt-2">
                        Total en moneda original: €{formatNumber(orderFinancialPreview.totalEur)}
                      </p>
                      {orderFinancialPreview.isInsufficient && (
                        <p className="mt-2 text-[9px] font-black uppercase bg-white text-red-600 px-2 py-1 rounded inline-block">Saldo Insuficiente</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsOrderModalOpen(false);
                    setEditingOrder(null);
                    setOrderLines([]);
                  }}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSubmitOrder}
                  disabled={isPending || orderLines.length === 0 || (orderRegisterFinance && (orderAccountId === "none" || orderFinancialPreview?.isInsufficient))}
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95"
                >
                  {isPending
                    ? "Procesando..."
                    : editingOrder
                      ? "Guardar Cambios"
                      : "Registrar Pedido"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════
          MODAL: RECIBIR PEDIDO
      ═══════════════════════════════════════════════ */}
      {receivingOrder && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-10 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-card w-full max-w-lg rounded-3xl border border-card-border shadow-2xl p-8 animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-50 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                  <CheckIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                  Confirmar Recepción
                </h3>
              </div>
              <button
                onClick={() => setReceivingOrder(null)}
                className="text-muted hover:text-foreground transition-colors"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <p className="text-xs text-muted mb-5">
              Ingresa cuántas unidades <strong>llegaron realmente</strong> de cada ítem. El stock se
              actualizará automáticamente.
            </p>
            <div className="space-y-3 mb-5 max-h-[50vh] overflow-y-auto custom-scrollbar pr-2">
              {receiveItems.map((ri) => (
                <div
                  key={ri.itemId}
                  className="flex items-center gap-4 p-3 rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900/50"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{ri.variantLabel}</p>
                    <p className="text-xs text-muted">Pedido: {ri.quantityOrdered} uds.</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold uppercase text-muted">Recibido:</span>
                    <input
                      type="number"
                      min="0"
                      max={ri.quantityOrdered}
                      value={ri.quantityReceived}
                      onChange={(e) => updateReceiveQty(ri.itemId, parseInt(e.target.value) || 0)}
                      className="w-16 rounded-lg border border-card-border bg-card py-1.5 px-2 text-center text-sm font-black text-foreground focus:ring-2 focus:ring-foreground"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mb-6 space-y-4">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                Costo de Envío Real (EUR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={receiveShipping}
                onChange={(e) => setReceiveShipping(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
              />
              
              <div className="pt-4 border-t border-card-border flex justify-between items-center">
                <span className="text-[11px] font-black uppercase tracking-widest">Registrar Pago de Envío</span>
                <button 
                  onClick={() => setReceiveRegisterFinance(!receiveRegisterFinance)} 
                  className={`w-12 h-6 rounded-full p-1 transition-colors ${receiveRegisterFinance ? "bg-foreground" : "bg-neutral-200 dark:bg-neutral-800"}`}
                >
                  <div className={`w-4 h-4 rounded-full transition-all shadow-sm ${receiveRegisterFinance ? "bg-background translate-x-6" : "bg-white dark:bg-neutral-400 translate-x-0"}`} />
                </button>
              </div>

              {receiveRegisterFinance && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                  <select 
                    value={receiveAccountId} 
                    onChange={(e) => setReceiveAccountId(e.target.value)}
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900/50 p-2.5 text-sm font-bold"
                  >
                    <option value="none">Seleccionar cuenta...</option>
                    {allAccounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name} ({a.currency}) - Saldo: {formatNumber(a.balance)}</option>
                    ))}
                  </select>
                  
                  {receiveAccountId !== "none" && allAccounts.find(a => a.id === receiveAccountId)?.currency !== "EUR" && (
                    <input 
                      type="number" 
                      step="0.01" 
                      value={receiveCustomRate} 
                      onChange={(e) => setReceiveCustomRate(e.target.value)}
                      placeholder={`Tasa EUR a ${allAccounts.find(a => a.id === receiveAccountId)?.currency} (Opcional)`}
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2 px-4 text-xs font-bold"
                    />
                  )}

                  {receiveFinancialPreview && (
                    <div className={`p-4 rounded-2xl shadow-lg transition-colors ${receiveFinancialPreview.isInsufficient ? "bg-red-500 text-white" : "bg-neutral-100 dark:bg-neutral-800 text-foreground"}`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-[9px] font-black uppercase opacity-60">Pago Envío</p>
                          <p className="text-lg font-black">{receiveFinancialPreview.currency === "BOB" ? "Bs." : receiveFinancialPreview.currency} {formatNumber(receiveFinancialPreview.totalAcc)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] font-black uppercase opacity-60">Saldo Disp.</p>
                          <p className="text-xs font-bold">{formatNumber(receiveFinancialPreview.balance)}</p>
                        </div>
                      </div>
                      <p className="mt-2 text-[10px] font-bold opacity-70 border-t border-current/10 pt-2">
                        Total en moneda original: €{formatNumber(receiveFinancialPreview.totalEur)}
                      </p>
                      {receiveFinancialPreview.isInsufficient && (
                        <p className="mt-2 text-[9px] font-black uppercase bg-white text-red-600 px-2 py-1 rounded inline-block">Saldo Insuficiente</p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReceivingOrder(null)}
                className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmitReceive}
                disabled={isPending || (receiveRegisterFinance && (receiveAccountId === "none" || receiveFinancialPreview?.isInsufficient))}
                className="flex-1 px-4 py-3 rounded-xl bg-green-600 dark:bg-green-500 text-white text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-50 transition-all active:scale-95"
              >
                {isPending ? "Procesando..." : "Confirmar Recepción"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════
          MODAL: IMPORTAR CSV (3 pasos)
      ═══════════════════════════════════════════════ */}
      {importStep > 0 && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-8 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-card w-full max-w-2xl rounded-3xl border border-card-border shadow-2xl p-8 animate-in slide-in-from-bottom-4 duration-300">
            {/* Modal header */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center">
                  <ArrowUpTrayIcon className="w-5 h-5 text-foreground" />
                </div>
                <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                  Importar CSV
                </h3>
              </div>
              <button
                onClick={closeImport}
                className="text-muted hover:text-foreground transition-colors"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {/* Step indicators */}
            <div className="flex items-center gap-2 mb-8">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black border-2 transition-colors ${
                      importStep >= s
                        ? "bg-foreground border-foreground text-background"
                        : "border-card-border text-muted"
                    }`}
                  >
                    {s}
                  </div>
                  {s < 3 && (
                    <div
                      className={`w-12 h-0.5 mx-1 transition-colors ${importStep > s ? "bg-foreground" : "bg-card-border"}`}
                    />
                  )}
                </div>
              ))}
              <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-muted">
                {importStep === 1
                  ? "Configurar lote"
                  : importStep === 2
                    ? "Subir CSV"
                    : "Confirmar"}
              </span>
            </div>

            {/* ── PASO 1: Configuración ─────────────────────── */}
            {importStep === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                      Proveedor
                    </label>
                    <input
                      type="text"
                      value={importConfig.supplier}
                      onChange={(e) => setImportConfig((c) => ({ ...c, supplier: e.target.value }))}
                      placeholder="Ej: AliExpress..."
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                      Fecha del Pedido
                    </label>
                    <input
                      type="date"
                      value={importConfig.orderDate}
                      onChange={(e) =>
                        setImportConfig((c) => ({ ...c, orderDate: e.target.value }))
                      }
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                      Tasa EUR→Bs. *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={importConfig.exchangeRate}
                      onChange={(e) =>
                        setImportConfig((c) => ({ ...c, exchangeRate: e.target.value }))
                      }
                      placeholder="42.50"
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                    />
                    <p className="text-[10px] text-muted mt-1 ml-1">
                      Se aplicará a todas las filas del CSV.
                    </p>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                      Envío Estimado (EUR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={importConfig.shippingEur}
                      onChange={(e) =>
                        setImportConfig((c) => ({ ...c, shippingEur: e.target.value }))
                      }
                      placeholder="0.00"
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Notas (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={importConfig.notes}
                    onChange={(e) => setImportConfig((c) => ({ ...c, notes: e.target.value }))}
                    placeholder="Comentarios sobre este lote..."
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={closeImport}
                    className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => {
                      if (!importConfig.exchangeRate) {
                        alert("La tasa de cambio es requerida.");
                        return;
                      }
                      setImportStep(2);
                    }}
                    className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 transition-all active:scale-95"
                  >
                    Siguiente →
                  </button>
                </div>
              </div>
            )}

            {/* ── PASO 2: Subir CSV ─────────────────────────── */}
            {importStep === 2 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted">
                    Sube un archivo{" "}
                    <code className="bg-neutral-100 dark:bg-neutral-800 px-1 rounded">.csv</code> o
                    pega el contenido directamente.
                  </p>
                  <button
                    onClick={downloadTemplate}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-foreground border border-card-border rounded-lg px-3 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                  >
                    ↓ Descargar Plantilla
                  </button>
                </div>

                {/* Dropzone */}
                <div
                  className="border-2 border-dashed border-card-border rounded-2xl p-8 text-center cursor-pointer hover:border-foreground transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ArrowUpTrayIcon className="mx-auto h-8 w-8 text-muted opacity-40 mb-2" />
                  <p className="text-sm text-muted font-medium">
                    Haz click para seleccionar archivo
                  </p>
                  <p className="text-xs text-muted opacity-60 mt-1">Solo archivos .csv</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-card-border" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-card px-3 text-xs text-muted font-bold">
                      o pega el CSV aquí
                    </span>
                  </div>
                </div>

                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={`product_name,category,brand,color,size,sku,price,compare_at_price,cost_eur,quantity\nConjunto Deportivo,Conjuntos,Nike,NEGRO,M,,150.00,,20.00,10`}
                  className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-xs font-mono text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />

                {parseErrors.length > 0 && (
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 p-4 space-y-1">
                    {parseErrors.map((e, i) => (
                      <p key={i} className="text-xs font-bold text-red-700 dark:text-red-400">
                        {e}
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setImportStep(1)}
                    className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                  >
                    ← Atrás
                  </button>
                  <button
                    onClick={handleParseCsv}
                    disabled={!csvText.trim()}
                    className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95"
                  >
                    Previsualizar →
                  </button>
                </div>
              </div>
            )}

            {/* ── PASO 3: Preview + Confirmar ───────────────── */}
            {importStep === 3 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-foreground">
                    {parsedRows.length} variante(s) listas para importar
                  </p>
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted">
                    Tasa: {importConfig.exchangeRate} Bs./€
                  </span>
                </div>

                <div className="border border-card-border rounded-xl overflow-hidden max-h-[40vh] overflow-y-auto custom-scrollbar">
                  <table className="w-full text-xs">
                    <thead className="bg-neutral-50 dark:bg-neutral-900/50 sticky top-0">
                      <tr className="text-[10px] font-black uppercase tracking-widest text-muted divide-x divide-card-border/30">
                        <th className="py-2.5 px-3 text-left">Producto</th>
                        <th className="py-2.5 px-3 text-left">Color/Talla</th>
                        <th className="py-2.5 px-3 text-right">Precio Bs.</th>
                        <th className="py-2.5 px-3 text-right">Costo €</th>
                        <th className="py-2.5 px-3 text-right">Costo Bs.*</th>
                        <th className="py-2.5 px-3 text-center">Cant.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-card-border/50">
                      {parsedRows.map((row, i) => (
                        <tr key={i} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20">
                          <td className="py-2 px-3 font-bold text-foreground">{row.productName}</td>
                          <td className="py-2 px-3 text-muted">
                            {[row.color, row.size].filter(Boolean).join(" / ")}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-foreground">
                            {formatNumber(row.price)}
                          </td>
                          <td className="py-2 px-3 text-right text-muted">
                            {formatNumber(row.costEur)}
                          </td>
                          <td className="py-2 px-3 text-right text-muted">
                            {formatNumber(row.costEur * parseFloat(importConfig.exchangeRate || "0"))}
                          </td>
                          <td className="py-2 px-3 text-center font-black text-foreground">
                            {row.quantity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[10px] text-muted italic">
                  * Costo Bs. estimado (sin envío). El costo real se ajusta al marcar el pedido como
                  recibido.
                </p>

                <div className="pt-4 border-t border-card-border flex justify-between items-center">
                  <span className="text-[11px] font-black uppercase tracking-widest text-foreground">Registrar Pago de Productos</span>
                  <button 
                    onClick={() => setImportRegisterFinance(!importRegisterFinance)} 
                    className={`w-12 h-6 rounded-full p-1 transition-colors ${importRegisterFinance ? "bg-foreground" : "bg-neutral-200 dark:bg-neutral-800"}`}
                  >
                    <div className={`w-4 h-4 rounded-full transition-all shadow-sm ${importRegisterFinance ? "bg-background translate-x-6" : "bg-white dark:bg-neutral-400 translate-x-0"}`} />
                  </button>
                </div>

                {importRegisterFinance && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    <select 
                      value={importAccountId} 
                      onChange={(e) => setImportAccountId(e.target.value)}
                      className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900/50 p-2.5 text-sm font-bold"
                    >
                      <option value="none">Seleccionar cuenta...</option>
                      {allAccounts.map(a => (
                        <option key={a.id} value={a.id}>{a.name} ({a.currency}) - Saldo: {formatNumber(a.balance)}</option>
                      ))}
                    </select>

                    {importAccountId !== "none" && allAccounts.find(a => a.id === importAccountId)?.currency !== "EUR" && (
                      <input 
                        type="number" 
                        step="0.01" 
                        value={importCustomRate} 
                        onChange={(e) => setImportCustomRate(e.target.value)}
                        placeholder={`Tasa EUR a ${allAccounts.find(a => a.id === importAccountId)?.currency} (Opcional)`}
                        className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2 px-4 text-xs font-bold"
                      />
                    )}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setImportStep(2)}
                    className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                  >
                    ← Atrás
                  </button>
                  <button
                    onClick={handleConfirmImport}
                    disabled={isPending || (importRegisterFinance && (importAccountId === "none" || importFinancialPreview?.isInsufficient))}
                    className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95"
                  >
                    {isPending ? "Importando..." : "Confirmar Importación"}
                  </button>
                </div>
                
                {importFinancialPreview && (
                  <div className={`mt-4 p-4 rounded-2xl shadow-xl transition-colors ${importFinancialPreview.isInsufficient ? "bg-red-500 text-white" : "bg-neutral-100 dark:bg-neutral-800 text-foreground"}`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[9px] font-black uppercase opacity-60">Pago Productos (CSV)</p>
                        <p className="text-lg font-black">{importFinancialPreview.currency === "BOB" ? "Bs." : importFinancialPreview.currency} {formatNumber(importFinancialPreview.totalAcc)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-black uppercase opacity-60">Saldo Disp.</p>
                        <p className="text-xs font-bold">{formatNumber(importFinancialPreview.balance)}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] font-bold opacity-70 border-t border-current/10 pt-2">
                      Total en moneda original: €{formatNumber(importFinancialPreview.totalEur)}
                    </p>
                    {importFinancialPreview.isInsufficient && (
                      <p className="mt-2 text-[9px] font-black uppercase bg-white text-red-600 px-2 py-1 rounded inline-block">Saldo Insuficiente</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
