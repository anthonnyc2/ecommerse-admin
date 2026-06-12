# Sales Stats — Nuevas Métricas

## Contexto

La página `/sales/stats` muestra actualmente 3 KPIs (Ingresos Brutos, Utilidad Bruta, Volumen de Entrega) y un desglose por categoría con 3 gráficos y una tabla. Se requiere agregar 7 métricas nuevas de alto valor para el usuario.

**Métricas a implementar:**

1. Cantidad de transacciones
2. Ticket promedio
3. Descuentos otorgados
4. Ventas por método de pago
5. Ventas por canal/tag
6. Tendencia diaria/semanal
7. Comparación con período anterior

## Implementación en 2 Fases

---

## FASE 1: Data Layer + KPIs

### 1.1 `ISaleRepository` — nuevo método

**Archivo:** `src/core/domain/repositories/ISaleRepository.ts`

Agregar al interfaz:

```ts
getSalesOverview(
  startDate: string,
  endDate: string,
): Promise<{
  transactionCount: number;
  totalDiscounts: number;
  byPaymentMethod: { method: string; count: number; revenue: number }[];
  byTag: { tag: string; count: number; revenue: number }[];
  dailyTrend: { date: string; revenue: number; transactions: number }[];
}>;
```

### 1.2 `SupabaseSaleRepository` — implementar `getSalesOverview`

**Archivo:** `src/infrastructure/supabase/SupabaseSaleRepository.ts`

Query a la tabla `sales` filtrando `status = 'COMPLETED'` + rango de fechas:

```ts
async getSalesOverview(startDate: string, endDate: string) {
  const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
  const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

  const { data, error } = await this.supabase
    .from("sales")
    .select("id, total, discount, payment_method, tags, created_at")
    .eq("status", "COMPLETED")
    .gte("created_at", start)
    .lte("created_at", end);

  if (error) throw new Error(`Failed to fetch sales overview: ${error.message}`);

  // Agregar en JS (patrón consistente con getSalesMetricsByCategory)
  let transactionCount = 0;
  let totalDiscounts = 0;
  const methodMap = new Map();
  const tagMap = new Map();
  const trendMap = new Map();

  for (const row of data) {
    transactionCount++;
    totalDiscounts += Number(row.discount || 0);
    const total = Number(row.total);
    const method = row.payment_method || "Otro";

    // byPaymentMethod
    const m = methodMap.get(method) || { method, count: 0, revenue: 0 };
    m.count++;
    m.revenue += total;
    methodMap.set(method, m);

    // byTag
    for (const tag of row.tags || []) {
      const t = tagMap.get(tag) || { tag, count: 0, revenue: 0 };
      t.count++;
      t.revenue += total;
      tagMap.set(tag, t);
    }

    // dailyTrend (YYYY-MM-DD en timezone America/Caracas)
    const dateKey = formatInTimeZone(new Date(row.created_at), TIMEZONE, "yyyy-MM-dd");
    const d = trendMap.get(dateKey) || { date: dateKey, revenue: 0, transactions: 0 };
    d.revenue += total;
    d.transactions++;
    trendMap.set(dateKey, d);
  }

  return {
    transactionCount,
    totalDiscounts,
    byPaymentMethod: Array.from(methodMap.values()).sort((a, b) => b.revenue - a.revenue),
    byTag: Array.from(tagMap.values()).sort((a, b) => b.revenue - a.revenue),
    dailyTrend: Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
  };
}
```

### 1.3 Use-case `GetSalesStats`

**Archivo nuevo:** `src/core/use-cases/GetSalesStats.ts`

```ts
import { ISaleRepository } from "../domain/repositories/ISaleRepository";

export interface SalesStatsResult {
  categoryMetrics: { category: string; quantity: number; revenue: number; profit: number }[];
  overview: {
    transactionCount: number;
    totalDiscounts: number;
    averageTicket: number;
    byPaymentMethod: { method: string; count: number; revenue: number }[];
    byTag: { tag: string; count: number; revenue: number }[];
    dailyTrend: { date: string; revenue: number; transactions: number }[];
  };
  previousPeriod: {
    revenue: number;
    profit: number;
    quantity: number;
    transactionCount: number;
    totalDiscounts: number;
    averageTicket: number;
  };
  deltas: {
    revenue: number;
    profit: number;
    quantity: number;
    transactionCount: number;
    totalDiscounts: number;
    averageTicket: number;
  };
}

export class GetSalesStats {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(startDate: string, endDate: string): Promise<SalesStatsResult> {
    const { previousStart, previousEnd } = this.computePreviousPeriod(startDate, endDate);

    const [currentMetrics, currentOverview, prevMetrics, prevOverview] = await Promise.all([
      this.saleRepository.getSalesMetricsByCategory(startDate, endDate),
      this.saleRepository.getSalesOverview(startDate, endDate),
      this.saleRepository.getSalesMetricsByCategory(previousStart, previousEnd),
      this.saleRepository.getSalesOverview(previousStart, previousEnd),
    ]);

    const currentTotals = this.computeTotals(currentMetrics, currentOverview);
    const previousTotals = this.computeTotals(prevMetrics, prevOverview);
    const deltas = this.computeDeltas(currentTotals, previousTotals);

    return {
      categoryMetrics: currentMetrics,
      overview: {
        transactionCount: currentOverview.transactionCount,
        totalDiscounts: currentOverview.totalDiscounts,
        averageTicket:
          currentOverview.transactionCount > 0
            ? currentTotals.revenue / currentOverview.transactionCount
            : 0,
        byPaymentMethod: currentOverview.byPaymentMethod,
        byTag: currentOverview.byTag,
        dailyTrend: currentOverview.dailyTrend,
      },
      previousPeriod: previousTotals,
      deltas,
    };
  }

  private computeTotals(
    metrics: { revenue: number; profit: number; quantity: number }[],
    overview: { transactionCount: number },
  ) {
    const revenue = metrics.reduce((s, m) => s + m.revenue, 0);
    const profit = metrics.reduce((s, m) => s + m.profit, 0);
    const quantity = metrics.reduce((s, m) => s + m.quantity, 0);
    const averageTicket = overview.transactionCount > 0 ? revenue / overview.transactionCount : 0;
    return {
      revenue,
      profit,
      quantity,
      transactionCount: overview.transactionCount,
      totalDiscounts: 0,
      averageTicket,
    };
  }

  private computePreviousPeriod(startDate: string, endDate: string) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const durationMs = end.getTime() - start.getTime();
    const previousEnd = new Date(start.getTime() - 1);
    const previousStart = new Date(previousEnd.getTime() - durationMs);
    return {
      previousStart: this.toISODate(previousStart),
      previousEnd: this.toISODate(previousEnd),
    };
  }

  private toISODate(d: Date): string {
    return d.toISOString().split("T")[0];
  }

  private computeDeltas(current: Record<string, number>, previous: Record<string, number>) {
    const deltas: Record<string, number> = {};
    for (const key of Object.keys(current)) {
      if (previous[key] === 0) {
        deltas[key] = current[key] > 0 ? 100 : 0;
      } else {
        deltas[key] = ((current[key] - previous[key]) / previous[key]) * 100;
      }
    }
    return deltas;
  }
}
```

### 1.4 Actualizar `page.tsx`

**Archivo:** `src/app/(admin)/sales/stats/page.tsx`

Cambios:

- Importar `GetSalesStats` use-case
- Reemplazar llamada directa al repo por el use-case
- Pasar datos estructurados al client component

```ts
import { GetSalesStats } from "@/core/use-cases/GetSalesStats";
// ...
const useCase = new GetSalesStats(repo);
const stats = await useCase.execute(startDate, endDate);
// Pasar stats al client
```

### 1.5 Actualizar `SalesStatsClient.tsx`

**Archivo:** `src/app/(admin)/sales/stats/SalesStatsClient.tsx`

Cambios:

- Actualizar `Props` para recibir `SalesStatsResult`
- Agregar 3 nuevos KPI cards: Transacciones, Ticket Promedio, Descuentos
- Agregar badges de variación % (delta) en los 6 KPIs con flecha up/down y color verde/rojo
- Grid cambia de `md:grid-cols-3` a `md:grid-cols-3 lg:grid-cols-6` (o 2 filas de 3)

---

## FASE 2: Gráficos Nuevos

### 2.1 Gráfico de Tendencia Temporal

**Tipo:** Area chart (Recharts `AreaChart`)
**Datos:** `overview.dailyTrend`
**Granularidad:** Auto — si rango > 60 días, agrupar por semana
**Ubicación:** Full width, debajo de los KPIs y antes de los gráficos de categoría

### 2.2 Gráfico de Métodos de Pago

**Tipo:** Pie chart (donut, similar al de categorías)
**Datos:** `overview.byPaymentMethod`
**Ubicación:** En el grid de gráficos junto a los existentes

### 2.3 Gráfico de Canales/Tags

**Tipo:** Bar chart horizontal
**Datos:** `overview.byTag`
**Ubicación:** En el grid de gráficos

---

## Archivos a modificar/crear

| Archivo                                                 | Acción                         |
| ------------------------------------------------------- | ------------------------------ |
| `src/core/domain/repositories/ISaleRepository.ts`       | Modificar (agregar método)     |
| `src/infrastructure/supabase/SupabaseSaleRepository.ts` | Modificar (implementar método) |
| `src/core/use-cases/GetSalesStats.ts`                   | **Crear**                      |
| `src/app/(admin)/sales/stats/page.tsx`                  | Modificar (usar use-case)      |
| `src/app/(admin)/sales/stats/SalesStatsClient.tsx`      | Modificar (KPIs + gráficos)    |

## Verificación

```sh
pnpm typecheck
pnpm lint
pnpm build
```
