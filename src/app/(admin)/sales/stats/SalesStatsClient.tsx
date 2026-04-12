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
} from "recharts";
import { CalendarIcon, ChartPieIcon, ChartBarIcon } from "@heroicons/react/24/outline";
import { CurrencyDollarIcon } from "@heroicons/react/24/solid";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";

interface SalesMetric {
  category: string;
  quantity: number;
  revenue: number;
  profit: number;
}

interface Props {
  initialMetrics: SalesMetric[];
  startDate: Date;
  endDate: Date;
}

const COLORS = [
  "#3b82f6", // Blue
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#8b5cf6", // Violet
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#84cc16", // Lime
  "#6366f1", // Indigo
  "#f97316", // Orange
];

export default function SalesStatsClient({ initialMetrics, startDate, endDate }: Props) {
  const router = useRouter();

  const toISODate = (d: Date) => d.toISOString().split("T")[0];

  const [dateRange, setDateRange] = useState({
    start: toISODate(startDate),
    end: toISODate(endDate),
  });

  const handleFilter = () => {
    router.push(`/sales/stats?start=${dateRange.start}&end=${dateRange.end}`);
  };

  const totals = useMemo(() => {
    const revenue = initialMetrics.reduce((sum, item) => sum + item.revenue, 0);
    const quantity = initialMetrics.reduce((sum, item) => sum + item.quantity, 0);
    const profit = initialMetrics.reduce((sum, item) => sum + item.profit, 0);
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    return { revenue, quantity, profit, margin };
  }, [initialMetrics]);

  const chartData = useMemo(() => {
    return initialMetrics.map((m) => ({
      name: m.category,
      revenue: m.revenue,
      quantity: m.quantity,
      profit: m.profit,
      margin: m.revenue > 0 ? ((m.profit / m.revenue) * 100).toFixed(1) : "0.0",
      percentage: totals.revenue > 0 ? ((m.revenue / totals.revenue) * 100).toFixed(1) : "0.0",
    }));
  }, [initialMetrics, totals.revenue]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12 px-4 sm:px-0">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Historial de Ventas", href: "/sales" },
          { label: "Análisis de Ventas" },
        ]}
      />

      {/* Header & Filters */}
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
            <div className="flex items-center bg-neutral-50 dark:bg-neutral-900 rounded-xl px-3 border border-card-border">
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

      {/* Main KPIs Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm">
          <p className="text-[10px] font-black text-muted uppercase tracking-widest leading-none mb-2">
            Ingresos Brutos
          </p>
          <p className="text-3xl font-black text-foreground">{formatCurrency(totals.revenue)}</p>
          <div className="mt-4 flex items-center gap-2">
            <span className="bg-blue-100 text-blue-600 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-tight">
              Total Facturado
            </span>
          </div>
        </div>

        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm ring-2 ring-emerald-500/10 active:ring-emerald-500/20 transition-all">
          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-2">
            Utilidad Bruta (Margen)
          </p>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-black text-foreground">{formatCurrency(totals.profit)}</p>
            <span className="text-sm font-black text-emerald-600">{totals.margin.toFixed(1)}%</span>
          </div>
          <div className="mt-4 flex items-center gap-2 text-emerald-600">
            <CurrencyDollarIcon className="w-4 h-4" />
            <span className="text-[10px] font-bold uppercase tracking-tight">
              Ganancia Real Calculada
            </span>
          </div>
        </div>

        <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm">
          <p className="text-[10px] font-black text-muted uppercase tracking-widest leading-none mb-2">
            Volumen de Entrega
          </p>
          <p className="text-3xl font-black text-foreground">{totals.quantity}</p>
          <p className="mt-4 text-[10px] text-muted font-bold uppercase tracking-tight leading-none">
            Ítems Producidos/Vendidos
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts Container */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pie Chart: Participación en Ingresos */}
          <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm min-h-[450px] flex flex-col">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-2 flex items-center gap-2">
              <ChartPieIcon className="w-4 h-4" />
              Participación en Ingresos (Bs)
            </h3>
            <div className="flex-1 w-full flex justify-center items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 20, right: 0, bottom: 20, left: 0 }}>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="revenue"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "16px",
                      border: "1px solid #e5e5e5",
                      boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                    formatter={(
                      value: number | string | readonly (string | number)[] | undefined,
                    ) => formatCurrency(Number(value))}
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

          {/* Bar Chart: Volumen por Categoría */}
          <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm min-h-[450px] flex flex-col">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-6 flex items-center gap-2">
              <ChartBarIcon className="w-4 h-4" />
              Volumen por Categoría (unidades)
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
                    tick={{ fontSize: 10, fontWeight: "bold" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#88888810" }}
                    contentStyle={{
                      borderRadius: "16px",
                      border: "1px solid #e5e5e5",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                    formatter={(
                      value: number | string | readonly (string | number)[] | undefined,
                    ) => formatCurrency(Number(value))}
                  />
                  <Bar dataKey="quantity" name="Unidades" radius={[0, 4, 4, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-bar-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Detailed Summary Table */}
        <div className="bg-card rounded-3xl border border-card-border shadow-sm overflow-hidden flex flex-col h-full">
          <div className="p-6 border-b border-card-border/50 bg-neutral-50/30 dark:bg-neutral-900/10">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted">
              Ranking Detallado
            </h3>
            <p className="text-[9px] text-muted font-bold uppercase mt-1">
              Desglose de Ingresos y Margen Real
            </p>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[600px]">
            <table className="min-w-full divide-y divide-card-border/50 text-left">
              <thead className="bg-neutral-50 dark:bg-neutral-900/50 sticky top-0 bg-opacity-90 backdrop-blur-sm">
                <tr>
                  <th className="px-4 py-3 text-[9px] font-black uppercase text-muted">
                    Categoría
                  </th>
                  <th className="px-4 py-3 text-right text-[9px] font-black uppercase text-muted">
                    Venta
                  </th>
                  <th className="px-4 py-3 text-right text-[9px] font-black uppercase text-muted">
                    Utilidad
                  </th>
                  <th className="px-4 py-3 text-right text-[9px] font-black uppercase text-muted">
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
                    <td className="px-4 py-4 text-[11px] font-bold flex flex-col gap-1 text-foreground">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full shadow-sm"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        ></div>
                        {item.name}
                      </div>
                      <span className="text-[9px] text-muted font-bold pl-4 uppercase">
                        {item.quantity} unidades
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[11px] text-right font-black text-foreground">
                      {formatCurrency(item.revenue)}
                    </td>
                    <td className="px-4 py-4 text-[11px] text-right font-black text-emerald-600">
                      {formatCurrency(item.profit)}
                    </td>
                    <td className="px-4 py-4 text-[10px] text-right text-muted font-black">
                      {item.margin}%
                    </td>
                  </tr>
                ))}
                {chartData.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-12 text-center text-[10px] text-muted font-black uppercase italic"
                    >
                      Sin datos en el periodo
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="p-4 bg-neutral-50 dark:bg-neutral-900 border-t border-card-border/50">
            <p className="text-[9px] text-muted italic text-center leading-relaxed">
              * Utilidad Bruta = (Precio Venta - Precio Costo Histórico) * Cantidad.
              <br />
              No incluye descuentos globales ni impuestos.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
