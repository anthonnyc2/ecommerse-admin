# Spec: Transacciones Manuales visibles en el Estado de Resultados

## Contexto

Se está construyendo un Estado de Resultados (P&L) para `admin-rb`. `GetFinancialAnalytics.ts` (src/core/use-cases/GetFinancialAnalytics.ts) ya calcula ingresos, COGS y márgenes para un rango de fechas, pero solo lee de dos fuentes: `saleRepository.getAllSales()` y `expenseRepository.findByDateRange()`. Nunca consulta la tabla `financial_transactions`.

Esto deja un hueco: el módulo de Finanzas (`/finances`) permite registrar transacciones de tipo `MANUAL` (botón "Nueva Transacción" → pestaña "Manual", Ingreso o Egreso, contra cualquier cuenta) que afectan el saldo de la cuenta pero son completamente invisibles para el reporte financiero. Un ingreso manual real (ej. un reembolso de proveedor) o un egreso manual real (ej. una comisión pagada en efectivo sin factura) no se refleja en `totalOpex`, `totalGrossRevenue` ni `netUtility`.

No todo movimiento manual es relevante para el P&L: un aporte de capital, un préstamo recibido, o un retiro de socio son movimientos de caja reales pero **no son ingreso ni gasto operativo** — son partidas de balance, no de resultados. Por eso este spec no asume automáticamente que todo MANUAL cuenta; lo hace explícito por transacción.

## Decisiones confirmadas con el usuario

1. **Alcance**: cubre tanto Ingreso como Egreso manual (mismo costo de implementación para ambos, ya que es el mismo campo y el mismo query).
2. **Mecanismo**: casilla "¿Afecta el Estado de Resultados?" marcada por defecto al crear/editar una transacción Manual. Solo las marcadas se suman al reporte.
3. **Moneda**: las cuentas Manual ya soportan BOB/USD/EUR. Si la cuenta no es BOB, se pide la tasa de cambio (mismo patrón ya implementado en Gastos) y se convierte a BOB para el cálculo.
4. **Bucket**: un ingreso manual afecta se suma directo a las cifras de Ventas (`totalBilled`, `totalCollected`, `totalGrossRevenue`); un egreso manual afecta se suma directo a `totalOpex`. No se crean buckets nuevos tipo "Otros Ingresos/Gastos".

## Estado actual (verificado)

- `src/core/domain/entities/Transaction.ts` — `ReferenceType` incluye `"MANUAL"`; `FinancialTransaction`/`CreateTransactionInput` ya tienen `exchangeRate?: number | null`.
- `supabase/migrations/20260328000001_financial_module.sql:31-37` — tabla `financial_transactions` ya tiene columna `exchange_rate NUMERIC(15,2)`.
- `src/app/(admin)/finances/components/NewTransactionModal.tsx` — `ManualForm` (líneas 36-170) crea transacciones Manual pero NO captura tasa de cambio (solo `TransferForm` la pide, calculada por diferencia de montos enviado/recibido).
- `src/app/(admin)/finances/actions.ts:111-151` — `createManualTransactionAction` arma el `CreateTransactionInput` desde el `FormData`; hoy `exchangeRate` siempre llega `null` para Manual porque el form no lo envía.
- `src/app/(admin)/finances/actions.ts:198-227` — `updateTransactionAction` actualiza cualquier transacción (usado también para SALE/OPEX vía `adjustFinancialTransactionAction`, pero para MANUAL/TRANSFER/INITIAL_BALANCE va directo a `repo.updateTransaction`).
- `src/app/(admin)/finances/[accountId]/AccountDetailClient.tsx` — modal "Editar Movimiento" (líneas 536-640) es genérico para todos los `referenceType`; el botón editar aparece para cualquier transacción (línea 464-475), no solo Manual.
- `src/infrastructure/supabase/SupabaseFinancialRepository.ts:194-239` — `createTransaction` inserta en `financial_transactions` incluyendo `exchange_rate`; no hay concepto de `affects_pnl` todavía.
- `src/infrastructure/supabase/SupabaseFinancialRepository.ts:317-355` — `updateTransaction` actualiza `account_id, type, amount, currency, reference_type, reference_id, description` — no toca `exchange_rate` ni tendría `affects_pnl`.
- Único caller productivo de `GetFinancialAnalytics`: `src/app/(admin)/dashboard/DashboardContent.tsx:30` — construye `new GetFinancialAnalytics(saleRepo, expenseRepo)`.
- Convención de conversión de moneda ya usada en `RegisterExpense.ts`/`RegisterInternalTransfer.ts`: `amountBob = amountForeign * exchangeRate`, tasa manual (sin lookup automático).

## Cambios a implementar

### 1. Migración `supabase/migrations/20260820000001_manual_transaction_pnl_flag.sql`

```sql
ALTER TABLE public.financial_transactions
  ADD COLUMN affects_pnl BOOLEAN NOT NULL DEFAULT true;
```

Sin `GRANT` adicional: la tabla ya tiene sus grants desde su creación original; `ALTER TABLE ADD COLUMN` no los revoca.

### 2. `src/core/domain/entities/Transaction.ts`

```ts
export interface FinancialTransaction {
  // ...campos existentes
  affectsPnl: boolean;
}

export interface CreateTransactionInput {
  // ...campos existentes
  affectsPnl?: boolean; // default true a nivel de DB; solo relevante para MANUAL
}
```

### 3. `src/core/domain/repositories/IFinancialRepository.ts`

Nuevo método:

```ts
/** Transacciones MANUAL marcadas como relevantes para el Estado de Resultados, en un rango de fechas. */
getManualPnlTransactions(startDate: string, endDate: string): Promise<FinancialTransaction[]>;
```

### 4. `src/infrastructure/supabase/SupabaseFinancialRepository.ts`

- `mapToTransaction`: agregar `affects_pnl: boolean` al tipo `raw` y `affectsPnl: raw.affects_pnl` al objeto devuelto.
- `createTransaction`: agregar `affects_pnl: input.affectsPnl ?? true` al `.insert(...)`.
- `updateTransaction`: agregar `affects_pnl: input.affectsPnl` al `.update(...)`. Sigue el mismo patrón ya usado en este método para `reference_id`/`description` (campos `Partial`): supabase-js serializa el payload a JSON antes de enviarlo, y `JSON.stringify` omite las claves con valor `undefined`, por lo que un caller que no incluya `affectsPnl` en el `Partial` no toca la columna existente en DB.
- Nuevo método:

```ts
async getManualPnlTransactions(startDate: string, endDate: string): Promise<FinancialTransaction[]> {
  const { data, error } = await this.supabase
    .from("financial_transactions")
    .select("*")
    .eq("reference_type", "MANUAL")
    .eq("affects_pnl", true)
    .gte("created_at", startDate)
    .lte("created_at", endDate);

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => this.mapToTransaction(row));
}
```

### 5. `src/core/use-cases/GetFinancialAnalytics.ts`

- Constructor gana `financialRepository: IFinancialRepository` como tercera dependencia.
- En `execute()`, agregar al `Promise.all` existente: `this.financialRepository.getManualPnlTransactions(startDate, endDate)`.
- Nueva función privada `convertToBob(amount: number, currency: CurrencyType, exchangeRate?: number | null): number` — si `currency === "BOB"` retorna `amount`; si no, retorna `amount * (exchangeRate ?? 0)` (una transacción MANUAL foránea sin tasa no debería poder existir tras el cambio en la Sección 6, pero se protege igual devolviendo 0 en vez de `NaN`/`Infinity` si ocurre).
- Sumar sobre las transacciones manuales obtenidas:
  ```ts
  const manualIncomeBob = manualTransactions
    .filter((tx) => tx.type === "INCOME")
    .reduce((acc, tx) => acc + this.convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
  const manualExpenseBob = manualTransactions
    .filter((tx) => tx.type === "EXPENSE")
    .reduce((acc, tx) => acc + this.convertToBob(tx.amount, tx.currency, tx.exchangeRate), 0);
  ```
- Sumar `manualIncomeBob` a `totalBilled`, `totalCollected` y `totalGrossRevenue`.
- Sumar `manualExpenseBob` a `totalOpex`.
- El resto de la cascada de cálculo (`totalGrossProfit`, `totalFinancialDrains`, `netUtility`, márgenes) no cambia de fórmula — ya deriva de estos totales.

### 6. UI — `src/app/(admin)/finances/components/NewTransactionModal.tsx` (`ManualForm`)

- Agregar estado `const [manualExchangeRate, setManualExchangeRate] = useState("")`.
- Mostrar condicionalmente (cuando `selectedManualAccount && selectedManualAccount.currency !== "BOB"`) un input `name="exchangeRate"` requerido, mismo patrón visual usado en `ExpensesClient.tsx` para el campo "Tasa de Cambio".
- Agregar checkbox:
  ```tsx
  <label className="flex items-start gap-3 ...">
    <input type="checkbox" name="affectsPnl" defaultChecked className="mt-1 ..." />
    <span>
      <span className="block font-semibold text-sm">¿Afecta el Estado de Resultados?</span>
      <span className="block text-xs text-muted">
        Desmárcalo para movimientos que no son ingreso/gasto real del negocio (ej. aporte de
        capital, préstamo, retiro de socio).
      </span>
    </span>
  </label>
  ```
- Validación en `handleSubmit`: si la cuenta seleccionada no es BOB y no hay `exchangeRate` > 0, bloquear el envío con un mensaje (mismo criterio que Gastos).

### 7. `src/app/(admin)/finances/actions.ts`

- `createManualTransactionAction`:
  - Leer `affectsPnl = formData.get("affectsPnl") === "on"` (checkbox ausente en `FormData` cuando está desmarcado).
  - Validar: si `currency !== "BOB"` y no hay `exchangeRateStr` válido (> 0), retornar `{ error: "La tasa de cambio es obligatoria para cuentas en moneda extranjera." }`.
  - Pasar `affectsPnl` a `repo.createTransaction(...)`.
- `updateTransactionAction`:
  - Mismo parseo de `affectsPnl` y `exchangeRate` desde `formData`, misma validación de tasa para moneda extranjera cuando `referenceType === "MANUAL"`.
  - Pasar ambos campos a `repo.updateTransaction(...)`.

### 8. UI — `src/app/(admin)/finances/[accountId]/AccountDetailClient.tsx` (modal "Editar Movimiento")

- Cuando `editingTransaction.referenceType === "MANUAL"`:
  - Mostrar el mismo checkbox "¿Afecta el Estado de Resultados?" con `defaultChecked={editingTransaction.affectsPnl}`.
  - Si `editingTransaction.currency !== "BOB"`, mostrar el input de tasa de cambio con `defaultValue={editingTransaction.exchangeRate ?? ""}`, requerido.
- Para los demás `referenceType`, el modal se mantiene exactamente igual que hoy (sin checkbox ni tasa).

### 9. Tests

- `src/core/use-cases/GetFinancialAnalytics.test.ts` (nuevo, no existe hoy — se agrega junto con el mock de `IFinancialRepository`):
  - Ingreso manual `affects_pnl=true` en BOB suma a `totalGrossRevenue`/`totalBilled`/`totalCollected`.
  - Egreso manual `affects_pnl=true` en BOB suma a `totalOpex` y reduce `netUtility`.
  - Ingreso/egreso manual en USD con `exchangeRate` se convierte correctamente antes de sumar.
  - Una transacción manual no incluida en el resultado del repo (i.e., `affects_pnl=false` ya filtrado por el repo) no debe alterar los totales — se verifica pasando un mock que simplemente no la devuelve, ya que el filtro vive en el repositorio.
- `src/infrastructure/supabase/SupabaseFinancialRepository.test.ts` o su integration test — cubrir `getManualPnlTransactions` (filtra por `MANUAL` + `affects_pnl=true` + rango de fechas) y que `createTransaction`/`updateTransaction` persisten `affects_pnl` correctamente.
- `src/app/(admin)/finances/actions.test.ts` (si existe, o nuevo) — `createManualTransactionAction`/`updateTransactionAction` exigen tasa de cambio para cuenta extranjera y parsean el checkbox correctamente (`"on"` presente vs. ausente).
- Integration test: `src/test/integration/core/use-cases/GetFinancialAnalytics.integration.test.ts` (ya existe) — agregar un caso con una transacción MANUAL real insertada vía Supabase, verificando que aparece en los totales solo cuando `affects_pnl=true`.

## Fuera de alcance (explícitamente, para esta iteración)

- No se agregan buckets separados "Otros Ingresos"/"Otros Gastos" — se fusiona directo en Ventas/Opex por decisión del usuario.
- No se toca el flujo de SALE, OPEX (vía Gastos), TRANSFER, INITIAL_BALANCE ni PURCHASE_ORDER — siguen sin pasar por `affects_pnl` (siempre se comportan como hasta ahora, sin ese campo siendo relevante para ellos).
- No se backfillea `affects_pnl` a un valor distinto de `true` en transacciones MANUAL históricas — el default de la migración las deja todas visibles al reporte a partir de ahora.
- No se agrega UI de reportes/estado de resultados en sí — este spec solo cierra el hueco de datos en `GetFinancialAnalytics`, que ya alimenta el Dashboard existente.

## Verificación

1. `pnpm typecheck` — nueva propiedad `affectsPnl` y tercera dependencia del constructor deben tipar correctamente en todos los callers.
2. `pnpm test` — suite completa en verde, incluyendo los tests nuevos.
3. `pnpm test:integration` — incluyendo el nuevo caso de `GetFinancialAnalytics.integration.test.ts`.
4. `pnpm lint`.
5. Verificación manual: crear una transacción Manual de Ingreso en una cuenta USD con tasa de cambio, confirmar el checkbox marcado por defecto, revisar que el Dashboard refleje el monto convertido a BOB en las cifras de Ventas; repetir para Egreso verificando `totalOpex`; desmarcar el checkbox en una nueva transacción y confirmar que NO se refleja en el Dashboard aunque sí afecte el saldo de la cuenta.
