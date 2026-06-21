"use client";

import { BotStats } from "@/core/domain/entities/BotAnalytics";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface Props {
  stats: BotStats;
}

const CHART_TOOLTIP_STYLE = {
  borderRadius: "16px",
  border: "1px solid var(--card-border)",
  boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
  fontSize: "12px",
  fontWeight: "bold",
  backgroundColor: "var(--card)",
  color: "var(--foreground)",
};

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="bg-card p-6 rounded-xl border border-card-border shadow-sm">
      <dt className="text-sm font-medium text-muted truncate">{label}</dt>
      <dd className={`mt-2 text-3xl font-black ${accent ?? "text-foreground"}`}>{value}</dd>
      {sub && (
        <p className="mt-1 text-[10px] text-muted font-bold uppercase tracking-tight">{sub}</p>
      )}
    </div>
  );
}

export default function BotStatsContent({ stats }: Props) {
  const {
    totalConversations,
    totalBotMessages,
    checkoutsStarted,
    conversionRate,
    humanHandoffs,
    handoffRate,
    adDrivenConversations,
    topQueriedProducts,
    dailyTrend,
  } = stats;

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Conversaciones" value={totalConversations} />
        <StatCard label="Mensajes enviados por bot" value={totalBotMessages} />
        <StatCard
          label="Checkouts iniciados"
          value={checkoutsStarted}
          sub={`${conversionRate.toFixed(1)}% de conversión`}
          accent="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Transferencias a humano"
          value={humanHandoffs}
          sub={`${handoffRate.toFixed(1)}% de sesiones`}
          accent="text-amber-600 dark:text-amber-400"
        />
        <StatCard
          label="Sesiones desde anuncios"
          value={adDrivenConversations}
          accent="text-blue-600 dark:text-blue-300"
        />
      </dl>

      <div className="bg-card rounded-xl border border-card-border shadow-sm p-6">
        <h3 className="font-semibold text-foreground mb-4">Tendencia diaria de conversaciones</h3>
        {dailyTrend.length === 0 ? (
          <p className="text-sm text-muted text-center py-10">Sin datos en el período.</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={dailyTrend} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Bar
                dataKey="conversations"
                fill="#3b82f6"
                radius={[4, 4, 0, 0]}
                name="Conversaciones"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="bg-card rounded-xl border border-card-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-card-border">
          <h3 className="font-semibold text-foreground">Productos más consultados</h3>
        </div>
        <ul className="divide-y divide-card-border">
          {topQueriedProducts.length === 0 && (
            <li className="p-6 text-center text-muted text-sm">Sin datos en el período.</li>
          )}
          {topQueriedProducts.map((item, i) => (
            <li key={item.productName} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-black text-muted w-4">{i + 1}</span>
                <span className="font-medium text-foreground">{item.productName}</span>
              </div>
              <span className="text-sm font-black text-foreground">{item.count} consultas</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
