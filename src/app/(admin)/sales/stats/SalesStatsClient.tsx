"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import {
  CalendarIcon,
  ChartPieIcon,
  ChartBarIcon,
  PresentationChartLineIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowTrendingUpIcon,
} from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";
import { formatToZonedISODate } from "@/lib/utils/date";
import { SalesStatsResult } from "@/core/use-cases/GetSalesStats";

type ChartValue = number | string | readonly (string | number)[] | undefined;

interface Props {
  stats: SalesStatsResult;
  startDate: Date;
  endDate: Date;
}

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#6366f1",
  "#f97316",
];

const CHART_TOOLTIP_STYLE = {
  borderRadius: "16px",
  border: "1px solid var(--card-border)",
  boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
  fontSize: "12px",
  fontWeight: "bold",
  backgroundColor: "var(--card)",
  color: "var(--foreground)",
};

const CHART_TOOLTIP_TEXT_COLOR = { color: "var(--foreground)" };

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
  const absValue = Math.abs(value).toFixed(1);
  return (
    <span
      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 ${color}`}
    >
      <Icon className="w-3 h-3" />
      {absValue}%
    </span>
  );
}

function KpiCard({
  label,
  value,
  delta,
  badge,
  accentColor,
}: {
  label: string;
  value: string;
  delta?: number;
  badge?: string;
  accentColor?: "emerald" | "blue" | "orange";
}) {
  const BORDER_COLORS: Record<string, string> = {
    emerald: "ring-2 ring-emerald-500/10",
    orange: "ring-2 ring-orange-500/10",
  };
  const borderColor = accentColor ? BORDER_COLORS[accentColor] || "" : "";
  const cardClasses = `bg-card p-5 rounded-3xl border border-card-border shadow-sm transition-all ${borderColor}`;
  return (
    <div className={cardClasses}>
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="text-[10px] font-black text-muted uppercase tracking-widest leading-none">
          {label}
        </p>
        {delta !== undefined && <DeltaBadge value={delta} />}
      </div>
      <p className="text-2xl font-black text-foreground">{value}</p>
      {badge && (
        <p className="mt-2 text-[10px] text-muted font-bold uppercase tracking-tight">{badge}</p>
      )}
    </div>
  );
}

export default function SalesStatsClient({ stats, startDate, endDate }: Props) {
  const router = useRouter();

  const [dateRange, setDateRange] = useState({
    start: formatToZonedISODate(startDate),
    end: formatToZonedISODate(endDate),
  });

  const handleFilter = () => {
    router.push(`/sales/stats?start=${dateRange.start}&end=${dateRange.end}`);
  };

  const totals = useMemo(() => {
    const revenue = stats.categoryMetrics.reduce((sum, item) => sum + item.revenue, 0);
    const quantity = stats.categoryMetrics.reduce((sum, item) => sum + item.quantity, 0);
    const profit = stats.categoryMetrics.reduce((sum, item) => sum + item.profit, 0);
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    return { revenue, quantity, profit, margin };
  }, [stats.categoryMetrics]);

  const chartData = useMemo(() => {
    return stats.categoryMetrics.map((m) => ({
      name: m.category,
      revenue: m.revenue,
      quantity: m.quantity,
      profit: m.profit,
      margin: m.revenue > 0 ? ((m.profit / m.revenue) * 100).toFixed(1) : "0.0",
      percentage: totals.revenue > 0 ? Number(((m.revenue / totals.revenue) * 100).toFixed(1)) : 0,
    }));
  }, [stats.categoryMetrics, totals.revenue]);

  const paymentData = useMemo(() => {
    return stats.overview.byPaymentMethod.map((p) => ({
      name: p.method,
      value: p.revenue,
      count: p.count,
    }));
  }, [stats.overview.byPaymentMethod]);

  const channelData = useMemo(() => {
    return stats.overview.byTag.map((t) => ({
      name: t.tag,
      revenue: t.revenue,
      count: t.count,
    }));
  }, [stats.overview.byTag]);

  const trendData = useMemo(() => {
    const days = stats.overview.dailyTrend;
    if (days.length === 0) return [];
    const start = new Date(days[0].date);
    const end = new Date(days[days.length - 1].date);
    const rangeDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
    if (rangeDays > 60) {
      const weekMap = new Map<string, { label: string; revenue: number; transactions: number }>();
      for (const d of days) {
        const date = new Date(d.date);
        const month = date.getMonth();
        const day = date.getDate();
        const weekNum = Math.floor((day - 1) / 7) + 1;
        const weekKey = `${month}-${weekNum}`;
        const label = `Sem ${weekNum}`;
        const existing = weekMap.get(weekKey) || { label, revenue: 0, transactions: 0 };
        existing.revenue += d.revenue;
        existing.transactions += d.transactions;
        weekMap.set(weekKey, existing);
      }
      return Array.from(weekMap.values());
    }
    return days.map((d) => ({ label: d.date, revenue: d.revenue, transactions: d.transactions }));
  }, [stats.overview.dailyTrend]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 px-4 sm:px-0">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Historial de Ventas", href: "/sales" },
          { label: "Análisis de Ventas" },
        ]}
      />

      <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm">
        <div className="sm:flex sm:items-center sm:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-black dark:bg-neutral-800 rounded-2xl flex items-center justify-center text-white">
              <ChartBarIcon className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground uppercase tracking-tight">
                Analítica de Ventas
              </h1>
              <p className="text-[10px] text-muted font-bold uppercase tracking-widest">
                Desempeño por Categoría de Producto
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

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard
          label="Ingresos Brutos"
          value={formatCurrency(totals.revenue)}
          delta={stats.deltas.revenue}
          badge="Total Facturado"
        />
        <KpiCard
          label="Utilidad Bruta"
          value={formatCurrency(totals.profit)}
          delta={stats.deltas.profit}
          badge={`Margen ${totals.margin.toFixed(1)}%`}
          accentColor="emerald"
        />
        <KpiCard
          label="Volumen de Entrega"
          value={totals.quantity.toLocaleString()}
          delta={stats.deltas.quantity}
          badge="Ítems Vendidos"
        />
        <KpiCard
          label="Transacciones"
          value={stats.overview.transactionCount.toLocaleString()}
          delta={stats.deltas.transactionCount}
          badge="Ventas Completadas"
        />
        <KpiCard
          label="Ticket Promedio"
          value={formatCurrency(stats.overview.averageTicket)}
          delta={stats.deltas.averageTicket}
          badge="Por Transacción"
        />
        <KpiCard
          label="Descuentos"
          value={formatCurrency(stats.overview.totalDiscounts)}
          delta={stats.deltas.totalDiscounts}
          badge="Total Otorgado"
          accentColor="orange"
        />
      </div>
      <p className="text-[9px] text-muted italic text-center font-bold uppercase tracking-tighter -mt-2">
        * Las flechas indican la variación % respecto al período anterior de igual duración
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm h-[400px] flex flex-col">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-2 flex items-center gap-2">
            <ChartPieIcon className="w-4 h-4" />
            Distribución de Ingresos
          </h3>
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="revenue"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelStyle={CHART_TOOLTIP_TEXT_COLOR}
                  itemStyle={CHART_TOOLTIP_TEXT_COLOR}
                  formatter={(value: ChartValue) => [formatCurrency(Number(value)), "Ingresos"]}
                />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  wrapperStyle={{ paddingTop: "20px", fontSize: "10px", fontWeight: "bold" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm h-[400px] flex flex-col">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
            <ChartBarIcon className="w-4 h-4" />
            Volumen por Categoría
          </h3>
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={true}
                  vertical={false}
                  stroke="#88888820"
                />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={90}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fontWeight: "bold", fill: "currentColor" }}
                />
                <Tooltip
                  cursor={{ fill: "#88888810" }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelStyle={CHART_TOOLTIP_TEXT_COLOR}
                  itemStyle={CHART_TOOLTIP_TEXT_COLOR}
                  formatter={(value: ChartValue) => [`${value} unidades`, "Cantidad"]}
                />
                <Bar dataKey="quantity" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-bar-vol-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm h-[400px] flex flex-col">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
            <PresentationChartLineIcon className="w-4 h-4" />
            Cuota de Ventas (%)
          </h3>
          <div className="flex-1 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={true}
                  vertical={false}
                  stroke="#88888810"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: "black", fill: "currentColor" }}
                  hide={chartData.length > 5}
                />
                <YAxis hide domain={[0, 100]} />
                <Tooltip
                  cursor={{ fill: "#3b82f605" }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelStyle={CHART_TOOLTIP_TEXT_COLOR}
                  itemStyle={CHART_TOOLTIP_TEXT_COLOR}
                  formatter={(value: ChartValue) => [`${value}%`, "Participación"]}
                />
                <Bar
                  dataKey="percentage"
                  radius={[4, 4, 0, 0]}
                  label={{
                    position: "top",
                    fontSize: 10,
                    fontWeight: "black",
                    formatter: (v: string | number | boolean | null | undefined) =>
                      v != null ? `${v}%` : "",
                    fill: "currentColor",
                  }}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-bar-perc-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
          <ArrowTrendingUpIcon className="w-4 h-4" />
          Tendencia de Ventas
          <span className="ml-2 text-[9px] font-bold text-neutral-400 normal-case tracking-normal">
            {trendData.length > 0 && "transactions" in trendData[0] ? "Diario" : "Semanal"}
          </span>
        </h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#88888820" vertical={false} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 9, fontWeight: "bold", fill: "currentColor" }}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 9, fontWeight: "bold", fill: "currentColor" }}
                tickFormatter={(v: number) => formatCurrency(v).replace("Bs", "").trim()}
              />
              <Tooltip
                cursor={{ fill: "#3b82f610" }}
                contentStyle={CHART_TOOLTIP_STYLE}
                labelStyle={CHART_TOOLTIP_TEXT_COLOR}
                itemStyle={CHART_TOOLTIP_TEXT_COLOR}
                formatter={(value: ChartValue) => [formatCurrency(Number(value)), "Ventas"]}
              />
              <Area
                dataKey="revenue"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#trendGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "#3b82f6" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm h-[400px] flex flex-col">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-2 flex items-center gap-2">
            <ChartPieIcon className="w-4 h-4" />
            Ventas por Método de Pago
          </h3>
          <div className="flex-1 w-full">
            {paymentData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {paymentData.map((_, index) => (
                      <Cell key={`payment-cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelStyle={CHART_TOOLTIP_TEXT_COLOR}
                    itemStyle={CHART_TOOLTIP_TEXT_COLOR}
                    formatter={(value: ChartValue) => [formatCurrency(Number(value)), "Monto"]}
                  />
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    iconType="circle"
                    wrapperStyle={{ paddingTop: "20px", fontSize: "10px", fontWeight: "bold" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-[10px] text-muted font-black uppercase italic tracking-widest">
                Sin datos en el periodo
              </div>
            )}
          </div>
        </div>

        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm h-[400px] flex flex-col">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
            <ChartBarIcon className="w-4 h-4" />
            Ventas por Canal / Tag
          </h3>
          <div className="flex-1 w-full">
            {channelData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelData} layout="vertical" margin={{ left: 10, right: 30 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                    stroke="#88888820"
                  />
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={100}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fontWeight: "bold", fill: "currentColor" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#88888810" }}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelStyle={CHART_TOOLTIP_TEXT_COLOR}
                    itemStyle={CHART_TOOLTIP_TEXT_COLOR}
                    formatter={(value: ChartValue) => [formatCurrency(Number(value)), "Ingresos"]}
                  />
                  <Bar dataKey="revenue" radius={[0, 4, 4, 0]}>
                    {channelData.map((_, index) => (
                      <Cell key={`channel-cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-[10px] text-muted font-black uppercase italic tracking-widest">
                Sin datos en el periodo
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-card rounded-3xl border border-card-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-6 border-b border-card-border/50 bg-neutral-50/30 dark:bg-neutral-900/10">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-muted">
            Ranking Detallado y Análisis Proporcional
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-card-border/50 text-left">
            <thead className="bg-neutral-50 dark:bg-neutral-900/50">
              <tr>
                <th className="px-6 py-4 text-[9px] font-black uppercase text-muted">Categoría</th>
                <th className="px-6 py-4 text-right text-[9px] font-black uppercase text-muted">
                  Venta Bruta
                </th>
                <th className="px-6 py-4 text-right text-[9px] font-black uppercase text-muted">
                  % Cuota
                </th>
                <th className="px-6 py-4 text-right text-[9px] font-black uppercase text-muted">
                  Utilidad
                </th>
                <th className="px-6 py-4 text-right text-[9px] font-black uppercase text-muted">
                  Margen%
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/20">
              {chartData.map((item, index) => (
                <tr
                  key={item.name}
                  className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/30 transition-colors"
                >
                  <td className="px-6 py-5 text-[11px] font-bold flex items-center gap-3 text-foreground">
                    <div
                      className="w-3 h-3 rounded-full shadow-sm"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></div>
                    <div className="flex flex-col">
                      <span className="uppercase tracking-tight">{item.name}</span>
                      <span className="text-[9px] text-muted font-bold uppercase">
                        {item.quantity} unidades
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-[11px] text-right font-black text-foreground">
                    {formatCurrency(item.revenue)}
                  </td>
                  <td className="px-6 py-5 text-right font-black">
                    <span className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[10px] px-2 py-1 rounded-lg border border-blue-100 dark:border-blue-900/50">
                      {item.percentage}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-[11px] text-right font-black text-emerald-600">
                    {formatCurrency(item.profit)}
                  </td>
                  <td className="px-6 py-5 text-[10px] text-right text-muted font-black">
                    {item.margin}%
                  </td>
                </tr>
              ))}
              {chartData.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-16 text-center text-[10px] text-muted font-black uppercase italic tracking-widest"
                  >
                    Sin datos operacionales en el periodo seleccionado
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-neutral-50 dark:bg-neutral-900 border-t border-card-border/50">
          <p className="text-[9px] text-muted italic text-center leading-relaxed font-bold uppercase tracking-tighter">
            * Análisis basado en el ingreso total de {formatCurrency(totals.revenue)}
          </p>
        </div>
      </div>
    </div>
  );
}
