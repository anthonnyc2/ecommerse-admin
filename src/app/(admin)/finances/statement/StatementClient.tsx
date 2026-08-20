"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarIcon,
  DocumentChartBarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
} from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";
import { formatToZonedISODate } from "@/lib/utils/date";
import { IncomeStatementResult } from "@/core/use-cases/GetIncomeStatement";
import { PNL_BUCKETS } from "@/lib/expense-constants";

interface Props {
  statement: IncomeStatementResult;
  startDate: Date;
  endDate: Date;
}

function DeltaBadge({ value }: { value: number }) {
  if (value === 0) {
    return (
      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-muted">
        0%
      </span>
    );
  }
  const isPositive = value > 0;
  const color = isPositive
    ? "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
    : "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400";
  const Icon = isPositive ? ArrowUpIcon : ArrowDownIcon;
  return (
    <span
      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${color}`}
    >
      <Icon className="w-3 h-3" />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

type RowEmphasis = "total" | "subtotal";
type RowVariant = RowEmphasis | "default";
type RowVariantClasses = Record<RowVariant, string>;

const ROW_CLASSES: RowVariantClasses = {
  total:
    "flex items-center justify-between py-3 px-4 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-card-border",
  subtotal: "flex items-center justify-between py-2.5 px-4 border-t border-card-border",
  default: "flex items-center justify-between py-2 px-4",
};
const LABEL_CLASSES: RowVariantClasses = {
  total: "text-sm font-black text-foreground uppercase tracking-tight",
  subtotal: "text-xs font-black text-foreground uppercase tracking-tight",
  default: "text-xs font-bold text-muted",
};
const AMOUNT_CLASSES: RowVariantClasses = {
  total: "text-lg font-black text-foreground",
  subtotal: "text-sm font-black text-foreground",
  default: "text-sm font-bold text-foreground",
};

function StatementRow({
  label,
  amount,
  delta,
  emphasis,
  sign,
}: {
  label: string;
  amount: number;
  delta?: number;
  emphasis?: RowEmphasis;
  sign?: "+" | "-";
}) {
  const variant = emphasis ?? "default";
  const rowClasses = ROW_CLASSES[variant];
  const labelClasses = LABEL_CLASSES[variant];
  const amountClasses = AMOUNT_CLASSES[variant];

  return (
    <div className={rowClasses}>
      <span className={labelClasses}>{label}</span>
      <div className="flex items-center gap-2">
        <span className={amountClasses}>
          {sign ? `${sign} ` : ""}
          {formatCurrency(Math.abs(amount))}
        </span>
        {delta !== undefined && <DeltaBadge value={delta} />}
      </div>
    </div>
  );
}

export default function StatementClient({ statement, startDate, endDate }: Props) {
  const router = useRouter();

  const [dateRange, setDateRange] = useState({
    start: formatToZonedISODate(startDate),
    end: formatToZonedISODate(endDate),
  });

  const handleFilter = () => {
    router.push(`/finances/statement?start=${dateRange.start}&end=${dateRange.end}`);
  };

  const isNetPositive = statement.utilidadNeta >= 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 px-4 sm:px-0">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Finanzas", href: "/finances" },
          { label: "Estado de Resultados" },
        ]}
      />

      <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm">
        <div className="sm:flex sm:items-center sm:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-black dark:bg-neutral-800 rounded-2xl flex items-center justify-center text-white">
              <DocumentChartBarIcon className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground uppercase tracking-tight">
                Estado de Resultados
              </h1>
              <p className="text-[10px] text-muted font-bold uppercase tracking-widest">
                Ingresos, costos y gastos del periodo
              </p>
            </div>
          </div>

          <div className="mt-4 sm:mt-0 flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-neutral-50 dark:bg-neutral-900 rounded-xl px-3 border border-card-border text-foreground">
              <CalendarIcon className="w-4 h-4 text-muted" />
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="bg-transparent border-none py-2 px-2 text-xs font-bold focus:ring-0"
              />
              <span className="text-muted mx-1">-</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="bg-transparent border-none py-2 px-2 text-xs font-bold focus:ring-0"
              />
            </div>
            <Button onClick={handleFilter} variant="primary">
              Filtrar
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-3xl border border-card-border shadow-sm divide-y divide-card-border overflow-hidden">
        <div className="p-4 space-y-1">
          <StatementRow
            label="Ingresos Brutos"
            amount={statement.ingresosBrutos}
            delta={statement.deltas.ingresosBrutos}
          />
          <StatementRow
            label="Descuentos en Ventas"
            amount={statement.descuentos}
            delta={statement.deltas.descuentos}
            sign="-"
          />
        </div>
        <StatementRow
          label="Ingresos Netos"
          amount={statement.ingresosNetos}
          delta={statement.deltas.ingresosNetos}
          emphasis="subtotal"
        />

        <div className="p-4">
          <StatementRow
            label="Costo de Ventas (COGS)"
            amount={statement.costoVentas}
            delta={statement.deltas.costoVentas}
            sign="-"
          />
        </div>
        <StatementRow
          label={`Utilidad Bruta (Margen ${statement.margenBrutoPercentage.toFixed(1)}%)`}
          amount={statement.utilidadBruta}
          delta={statement.deltas.utilidadBruta}
          emphasis="total"
        />

        <div className="p-4 space-y-1">
          {PNL_BUCKETS.map((bucket) => (
            <StatementRow
              key={bucket}
              label={bucket}
              amount={statement.gastosOperativosPorBucket[bucket]}
              sign="-"
            />
          ))}
          <StatementRow
            label="Gastos Operativos (Total)"
            amount={statement.gastosOperativos}
            delta={statement.deltas.gastosOperativos}
            emphasis="subtotal"
            sign="-"
          />
          <StatementRow
            label="Merma de Inventario"
            amount={statement.merma}
            delta={statement.deltas.merma}
            sign="-"
          />
        </div>

        <div className="p-4 space-y-1">
          <StatementRow
            label="Otros Ingresos"
            amount={statement.otrosIngresos}
            delta={statement.deltas.otrosIngresos}
            sign="+"
          />
          <StatementRow
            label="Otros Egresos"
            amount={statement.otrosEgresos}
            delta={statement.deltas.otrosEgresos}
            sign="-"
          />
        </div>

        <div
          className={`p-4 flex items-center justify-between ${
            isNetPositive ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20"
          }`}
        >
          <div>
            <p className="text-sm font-black text-foreground uppercase tracking-tight">
              Utilidad Neta
            </p>
            <p className="text-[10px] text-muted font-bold uppercase tracking-widest">
              Margen {statement.margenNetoPercentage.toFixed(1)}%
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-black text-foreground">
              {formatCurrency(statement.utilidadNeta)}
            </span>
            <DeltaBadge value={statement.deltas.utilidadNeta} />
          </div>
        </div>
      </div>
    </div>
  );
}
