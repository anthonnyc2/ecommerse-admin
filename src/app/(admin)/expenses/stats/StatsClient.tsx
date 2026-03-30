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
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChartPieIcon,
  TableCellsIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatCurrency } from "@/lib/utils/currency";

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: Date;
}

interface StatsClientProps {
  initialExpenses: Expense[];
  startDate: string;
  endDate: string;
}

const COLORS = [
  "#ef4444",
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#6366f1",
  "#f97316",
];

export default function StatsClient({
  initialExpenses,
  startDate: initialStart,
  endDate: initialEnd,
}: StatsClientProps) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);

  const handleFilter = () => {
    router.push(`/expenses/stats?start=${startDate}&end=${endDate}`);
  };

  const stats = useMemo(() => {
    const categories: Record<string, { total: number; count: number }> = {};
    let totalAmount = 0;

    initialExpenses.forEach((exp) => {
      if (!categories[exp.category]) {
        categories[exp.category] = { total: 0, count: 0 };
      }
      categories[exp.category].total += exp.amount;
      categories[exp.category].count += 1;
      totalAmount += exp.amount;
    });

    const data = Object.entries(categories)
      .map(([name, { total, count }]) => ({
        name,
        value: total,
        count,
        percentage: ((total / totalAmount) * 100).toFixed(1),
      }))
      .sort((a, b) => b.value - a.value);

    return { data, totalAmount };
  }, [initialExpenses]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Gastos", href: "/expenses" },
            { label: "Análisis por Categoría" },
          ]}
        />
      </div>

      {/* Header & Filters */}
      <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm">
        <div className="sm:flex sm:items-center sm:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
              <ChartPieIcon className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-black text-foreground">Analítica de Gastos</h1>
              <p className="text-xs text-muted font-bold uppercase tracking-widest">
                Distribución por categoría
              </p>
            </div>
          </div>

          <div className="mt-4 sm:mt-0 flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-neutral-50 dark:bg-neutral-900 rounded-xl px-3 border border-card-border">
              <CalendarIcon className="w-4 h-4 text-muted" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent border-none py-2 px-2 text-xs font-bold focus:ring-0"
              />
              <span className="text-muted mx-1">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent border-none py-2 px-2 text-xs font-bold focus:ring-0"
              />
            </div>
            <button
              onClick={handleFilter}
              className="bg-foreground text-background py-2.5 px-6 rounded-xl font-black text-xs uppercase tracking-widest hover:opacity-90 transition-all active:scale-95"
            >
              Filtrar
            </button>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts Container */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm min-h-[450px] flex flex-col">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-2 flex items-center gap-2">
              <ChartPieIcon className="w-4 h-4" />
              Participación de Gastos
            </h3>
            <div className="flex-1 w-full flex justify-center items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 40, right: 20, bottom: 0, left: 20 }}>
                  <Pie
                    data={stats.data}
                    cx="50%"
                    cy="40%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.data.map((entry, index) => (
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
                    // @ts-expect-error - Recharts type mismatch
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend
                    verticalAlign="bottom"
                    align="center"
                    iconType="circle"
                    wrapperStyle={{ paddingTop: "25px", fontSize: "10px", fontWeight: "bold" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-card p-6 rounded-3xl border border-card-border shadow-sm min-h-[450px] flex flex-col">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-muted mb-6 flex items-center gap-2">
              <TableCellsIcon className="w-4 h-4" />
              Comparativa por Monto
            </h3>
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.data} layout="vertical" margin={{ left: 20 }}>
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
                    // @ts-expect-error - Recharts type mismatch
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {stats.data.map((entry, index) => (
                      <Cell key={`cell-bar-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Detailed Table */}
        <div className="bg-card rounded-3xl border border-card-border shadow-sm overflow-hidden flex flex-col h-full">
          <div className="p-6 border-b border-card-border/50">
            <h3 className="text-xs font-black uppercase tracking-widest text-muted">
              Resumen Detallado
            </h3>
            <div className="mt-2">
              <span className="text-2xl font-black text-red-600 dark:text-red-400">
                {formatCurrency(stats.totalAmount)}
              </span>
              <p className="text-[10px] text-muted font-bold uppercase mt-1">
                Total Gastos en este periodo
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <table className="min-w-full divide-y divide-card-border/50">
              <thead className="bg-neutral-50 dark:bg-neutral-900/50">
                <tr>
                  <th className="px-4 py-3 text-left text-[9px] font-black uppercase text-muted">
                    Categoría
                  </th>
                  <th className="px-4 py-3 text-right text-[9px] font-black uppercase text-muted">
                    Monto
                  </th>
                  <th className="px-4 py-3 text-right text-[9px] font-black uppercase text-muted">
                    %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border/20">
                {stats.data.map((item, index) => (
                  <tr key={item.name} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-3 text-xs font-bold flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      ></div>
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-right font-black">
                      {formatCurrency(item.value)}
                    </td>
                    <td className="px-4 py-3 text-[10px] text-right text-muted font-black">
                      {item.percentage}%
                    </td>
                  </tr>
                ))}
                {stats.data.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-12 text-center text-xs text-muted font-bold uppercase italic"
                    >
                      No hay datos para este periodo
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
