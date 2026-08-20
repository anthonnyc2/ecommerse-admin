# Raquel Boutique - Contexto del Proyecto (Admin & API)

## Objetivo Principal

El proyecto **admin-rb** nace para reemplazar la arquitectura anterior basada en archivos generados de forma estática (`procesador-de-inventario`), creando un **Panel Administrativo** moderno y dinámico que permita gestionar productos, inventario, clientes y ventas, sirviendo a su vez como la **API de datos principal** para el catálogo web (`raquelboutique` hecho en Astro).

## Stack Tecnológico

- **Framework**: Next.js (App Router)
- **Lenguaje**: TypeScript (≥ 5.6)
- **Estilos**: Tailwind CSS
- **Base de Datos & Auth**: Supabase (PostgreSQL, Supabase Auth, Storage)
- **Integraciones**: Notion API (Seguimiento de feedback y bugs)

## Entorno & Tooling Local

Requisitos para que `pnpm dev` / `pnpm run typecheck` / `pnpm build` arranquen:

- **Node**: la versión exacta está fijada en `.nvmrc` (actualmente `v24.13.1`). Usar `nvm use` al entrar al directorio o configurar auto-switch (direnv, zsh-nvm, mise). El repo NO funciona con Node 20 — pnpm reciente requiere `node:sqlite` (Node ≥ 22.13).
- **pnpm**: gestionado por Corepack. No instalar globalmente otra versión.
- **TypeScript**: ≥ 5.6. Por debajo de 5.4, los `.d.ts` de `@vitejs/plugin-react` recientes no compilan (`export { x as "module.exports" }`).

El bloque `pnpm.overrides` en `package.json` está obsoleto desde pnpm 10 — los overrides viven en `pnpm-workspace.yaml`.

## Arquitectura (Clean Architecture)

El proyecto está estructurado con Clean Architecture para desacoplar el Framework (Next.js) y la Base de Datos (Supabase) de la lógica de negocio pura:

- `src/app`: Interfaz gráfica (React Server Components, Pages) y Endpoints API Route Handlers.
- `src/core`: Lógica de negocio (Entidades e Interfaces en `/domain` y lógica en `/use-cases`).
- `src/infrastructure`: Implementaciones de acceso a los datos consumiendo la API de Supabase (`/supabase/SupabaseProductRepository.ts`, etc.).

## Base de Datos

El esquema en PostgreSQL incluye las tablas:

- `products`, `product_variants`, `product_images` (Manejo del catálogo)
- `inventory`, `inventory_movements` (Control de stock)
- `customers`, `sales`, `sale_items` (Ventas e ingresos)
- `expenses` (Gastos operativos / OPEX)
- `collections`, `purchase_orders`, `purchase_order_items` (Gestión de inversión y pedidos)
- `financial_accounts`, `financial_transactions` (Tesorería, libro mayor y saldos)

### Vistas Especiales

- **`collection_roi`**: Calcula el total invertido vs total recuperado y el porcentaje de ROI por colección.

### Columnas Especiales

- `sales.status`: `'COMPLETED'` (default) | `'CANCELLED'`
- `sales.payment_status`: `'PAID'` | `'PARTIAL'` | `'PENDING'` (Manejo de ventas a crédito/abonos)
- `customers.phone`: Campo **ÚNICO y OBLIGATORIO** para identificación de clientes.
- `customers.note`: Campo de texto libre para notas internas de referencia
- `purchase_orders.status`: `'PENDING'` | `'PARTIAL'` | `'RECEIVED'` | `'CANCELLED'`

### Triggers & Funciones Activos

- **`process_sale_inventory`** (Trigger en `sale_items`): Al insertar un ítem de venta, descuenta el stock en `inventory`, registra un movimiento tipo `SALE` en `inventory_movements` y **consume lotes FIFO** del libro mayor (`inventory_lots`) escribiendo asignaciones `LIVE_FIFO` en `inventory_lot_allocations` (ver sección [Libro Mayor de Recuperación de Colección](#libro-mayor-de-recuperación-de-colección)).
- **`process_purchase_order_restock`** (Trigger `BEFORE UPDATE` en `purchase_orders`): Al transicionar el estado a `RECEIVED` o `PARTIAL`, registra un movimiento `RESTOCK` por ítem, crea un lote (`inventory_lots` con `origin_type = 'ORDER'`) y agrega el stock al `inventory` consolidado.
- **`cancel_sale_and_return_inventory(sale_uuid UUID)`** (Función RPC): Marca una venta como `CANCELLED`, devuelve el stock a `inventory`, registra movimientos tipo `RETURN` en `inventory_movements` y **restaura las cantidades a los lotes originales** marcando las asignaciones como `reversed_at = now()`.
- **`adjust_inventory_lot_aware(variant_id, quantity, unit_cost_bs?, note?)`** (Función RPC): Punto único para ajustes manuales positivos o negativos. Positivos crean un nuevo lote `ADJUSTMENT`; negativos consumen FIFO existente con asignaciones `ADJUSTMENT_FIFO`.
- **`trg_check_sale_item_allocation_sum`** (Trigger `CONSTRAINT TRIGGER DEFERRABLE INITIALLY DEFERRED` en `inventory_lot_allocations`): Garantiza que la suma de asignaciones activas (`reversed_at IS NULL`) de cada `sale_item` sea exactamente igual a su `quantity`, evitando drift entre el ledger y los ítems de venta.

> **Convención de seguridad**: Cualquier trigger o RPC que escriba o locke filas (`SELECT ... FOR UPDATE`) en `inventory_lots` o `inventory_lot_allocations` debe declararse `SECURITY DEFINER` con `SET search_path = public`. Sin esto, las policies RLS (que solo permiten `SELECT` a `authenticated`) rechazan las escrituras silenciosamente. Ver subsección 12.F para el contrato completo y el gotcha del `SELECT FOR UPDATE` silencioso.

## Módulos Implementados

### 1. Autenticación

- Protección de rutas admin via Middleware de Next.js + Supabase SSR.

### 2. Dashboard (`/dashboard`)

- Muestra métricas de **ventas COMPLETADAS** únicamente (ingresos, órdenes, productos, clientes).
- **Filtros Temporales**: Permite filtrar métricas por rangos de fecha predefinidos o personalizados.
- Lista de las últimas 5 ventas completadas.

### 3. Productos (`/products`)

- Listado de productos con estado activo/inactivo.
- **Crear** (`/products/new`): Formulario con nombre, categoría (select), precio, variantes dinámicas (talla, color, SKU, precio) e imágenes.
- **Editar** (`/products/[id]`): Formulario para modificar datos generales y **añadir nuevas variantes** a productos existentes.

### 4. Inventario (`/inventory`)

- Listado del stock por variante (solo productos **activos**).
- **Detalle de Variante** (`/inventory/[id]`): Vista detallada con historial de movimientos y acciones específicas.
- Modal de **Restock**: Permite ingresar unidades adicionales a una variante de forma manual.
- **Fotografía de Inventario (Reporte)** (`/inventory/report`): Vista de análisis cruzado que permite filtrar el stock por Categoría, Talla y Color, mostrando el total de variantes, unidades y valor financiero del inventario (Kardex).

### 5. Ventas & POS (`/sales`)

- Listado con columna de **Estado** (badge verde/rojo) y **Tabs de filtro** (Todas / Completadas / Canceladas).
- **Nueva Venta** (`/sales/new`): POS interactivo con selector de productos/variantes, carrito y asignación de cliente. Valida stock en frontend y backend.
- **Recibo de Venta** (`/sales/[id]`): Vista detallada del recibo con datos del cliente e ítems.
  - **Historial de Pagos**: Muestra una lista de los abonos realizados a la venta.
  - **Registrar Pago**: Formulario para abonar a una venta con saldo pendiente.
  - Botón **"Cancelar Venta"**: Invoca la función RPC de Supabase, devuelve inventario y marca la venta como cancelada.
- El POS móvil (`pos-rb-app`) consume la **misma frontera transaccional** que el panel admin: las RPCs descritas en la subsección 5.A son la única vía válida para crear ventas, registrar abonos o cambiar el cliente. Ningún cliente debe hacer DML directo sobre `sales`, `sale_items`, `payments` o `financial_transactions` tras el corte de Fase 6 del plan de paridad.

#### 5.A. Contrato único del flujo de Ventas (POS + admin)

Esta subsección es la **fuente de verdad** del contrato que ambos clientes deben respetar. Cualquier cambio aquí se refleja en `admin-rb/src/lib/sales-constants.ts` y se espeja en `pos-rb-app/src/lib/sales-constants.ts`.

**Estados de venta (`sales.status`):** `COMPLETED` (default) | `CANCELLED`. La transición a `CANCELLED` ocurre únicamente vía RPC `cancel_sale_full(p_sale_id)` (migración `20260401000001_atomic_cancel_sale.sql`).

**Estados de pago (`sales.payment_status`):** `PAID` | `PARTIAL` | `PENDING`. Reglas:

- `PENDING`: `payment_status` cuando no se ha registrado ningún pago inicial (venta a crédito puro con `amount_paid = 0`).
- `PARTIAL`: hay pagos pero la suma es menor que el total.
- `PAID`: la suma de pagos cubre el total (`>= total` con tolerancia 0.01).

Este cálculo se hace en la RPC al cierre de la venta/abono. El cliente no infiere `payment_status` desde la UI.

**Moneda:** las ventas y sus pagos son siempre en **BOB**. El plan no contempla pagos en otras monedas; la columna `sales.currency` queda como legado sin uso.

**Tags de venta (`sales.tags`):** arreglo `text[]` con ≥1 elemento. Lista vigente en `admin-rb/src/lib/sales-constants.ts:5-19`:

- `"En Tienda"` (default)
- Departamentos: `"Santa Cruz"`, `"Santa Cruz - Provincias"`, `"La Paz"`, `"Cochabamba"`, `"Oruro"`, `"Potosi"`, `"Tarija"`, `"Beni"`, `"Pando"`, `"Chuquisaca"`
- Canales: `"Delivery"`, `"Catalogo Online"`

**Métodos de pago (`payments.method`):** valores vigentes en `PAYMENT_METHODS`:

- `"Efectivo"`, `"QR"`, `"Transferencia"`, `"Otro"`

**Mapeo método → cuenta:** la UI envía `account_id` explícito por pago. Por defecto se usa la cuenta BOB marcada como `is_default = true` (vía `getDefaultAccount("BOB")`). La inferencia por nombre de método queda como fallback solo cuando la cuenta por defecto no existe.

**Ventas retroactivas:** el campo `sales.created_at` puede recibir un timestamp pasado desde la UI. La RPC propaga esa fecha a `sale_items.created_at`, `payments.date`, `financial_transactions.created_at` y al movimiento de inventario creado por el trigger FIFO. Una venta se considera retroactiva si `created_at` es más de 1 hora anterior a `now()`. Para mantener el orden del libro mayor, la RPC llama `recalculate_account_balances(p_account_id, p_from_date)` desde la fecha mínima afectada.

**RPCs de la frontera transaccional (autoridad del flujo):**

| RPC                                                                                                                                          | Responsabilidad                                                                                                                                                                                                                                                          | Migración                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| `create_sale_full(p_idempotency_key, p_customer_id?, p_discount, p_shipping, p_tags, p_note, p_created_at, p_items jsonb, p_payments jsonb)` | Crea venta + ítems + pagos + ledger en una sola transacción. Calcula `total`, `amount_paid` y `payment_status` en PostgreSQL. Deja que el trigger `process_sale_inventory` descuente stock y cree asignaciones FIFO. Idempotente vía `idempotency_key` con índice único. | Pendiente (Fase 2 del plan de paridad)                       |
| `register_sale_payment_full(p_idempotency_key, p_sale_id, p_amount, p_method, p_note?, p_account_id, p_currency, p_created_at?)`             | Bloquea la venta `FOR UPDATE`, valida que no esté cancelada, rechaza sobrepago, inserta pago, actualiza `amount_paid`/`payment_status` y crea la transacción financiera en la misma tx. Idempotente.                                                                     | Pendiente (Fase 2)                                           |
| `update_sale_customer(p_sale_id, p_customer_id)`                                                                                             | Cambia el cliente de una venta (incluyendo `null` para consumidor final). Rechaza ventas canceladas. Reemplaza el `UPDATE` directo.                                                                                                                                      | Pendiente (Fase 2)                                           |
| `cancel_sale_full(p_sale_id)`                                                                                                                | Atómica: marca `status = 'CANCELLED'`, restaura stock vía `cancel_sale_and_return_inventory` (FIFO), borra las `financial_transactions` con `reference_type = 'SALE'` y `reference_id = p_sale_id`.                                                                      | `20260401000001_atomic_cancel_sale.sql`                      |
| `recalculate_account_balances(p_account_id, p_from_date?)`                                                                                   | Recalcula `running_balance` para una cuenta desde una fecha. Usada tras ventas retroactivas y tras abonos.                                                                                                                                                               | `20260612000001_recalculate_account_balances_rpc.sql`        |
| `process_sale_inventory()` (trigger)                                                                                                         | FIFO sobre `inventory_lots`, descuenta stock, crea asignaciones `LIVE_FIFO` y registra movimiento `SALE`.                                                                                                                                                                | `20260721000003_process_sale_inventory_security_definer.sql` |

**Reglas de seguridad de las RPCs nuevas:**

- `SECURITY DEFINER` + `SET search_path = ''` (evita search_path hijacking).
- `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC, anon` y `GRANT EXECUTE TO authenticated, service_role`.
- Validación de `auth.uid()` al inicio cuando aplique.
- Idempotencia por `idempotency_key` con índice único.
- Ningún cliente debe ejecutar `INSERT/UPDATE/DELETE` directo sobre `sales`, `sale_items`, `payments` o `financial_transactions` después del corte de Fase 6. La RLS actual permite ese DML, y el corte debe cerrar el agujero.

**Lo que NO es responsabilidad de las apps:**

- Lógica FIFO, validación de stock final, ledger de lotes: vive en `process_sale_inventory` + `inventory_lots` + `inventory_lot_allocations`.
- Cálculo de `running_balance`: vive en `recalculate_account_balances`.
- Recálculo de `payment_status` y `amount_paid`: vive en la RPC.
- Signo de los movimientos de inventario (SALE / RETURN / ADJUSTMENT): vive en los triggers.

### 6. Clientes (`/customers`)

- Listado con nombre, email, teléfono y nota interna.
- **Crear** (`/customers/new`): Formulario con validación de teléfono obligatorio y único.
- **Editar** (`/customers/[id]`): Formulario pre-llenado.

### 8. Módulo de Finanzas & Gestión de Cuentas (`/finances`)

- **Multicuentas**: Permite gestionar diversos origenes de fondos como Bancos, Efectivo y Billeteras Digitales.
- **Personalización**: Cada cuenta puede tener un nombre, icono dinámico por tipo y un color identificativo persistente en la base de datos.
- **Libro Mayor (Ledger)**: Registro centralizado de todos los movimientos. Soporta:
  - **Transacciones Manuales**: Ingresos y egresos directos con descripción y referencia.
  - **Traspasos**: Movimientos entre cuentas con manejo automático de **tasas de cambio** (EUR/USD a BOB).
  - **Saldos Iniciales**: Registro automático del balance de apertura al crear una cuenta.
- **Seguridad de Integridad**: El sistema impide la eliminación de cuentas que tengan un historial de transacciones vinculado.

### 9. Gastos Operativos (`/expenses`)

- Gestión de **OPEX**: Registro de gastos de Marketing, Insumos, Alquiler, Transporte, etc.
- **Integración Financiera**: Al registrar un gasto, el usuario selecciona de qué cuenta (en BOB) se descontará el monto.
- Permite crear, editar y eliminar registros de gastos con fecha, categoría y notas.
- **Taxonomía P&L**: Cada categoría de gasto se mapea a un bucket contable (`Gastos de Venta`, `Gastos Administrativos`, `Gastos Financieros`, `Impuestos`, `Otros`) vía `src/lib/expense-constants.ts`, como base para un futuro reporte de Estado de Resultados (aún no implementado).
- **Multi-moneda**: Los gastos pueden registrarse contra cuentas de cualquier moneda (BOB, USD, EUR). El monto se convierte a BOB al momento de registrar usando una tasa de cambio manual (mismo criterio que los traspasos internos); `Expense.amount` siempre queda en BOB para que los reportes financieros no requieran cambios.

### 10. Colecciones e Inversión (Gestión de Compras)

Este módulo es el corazón financiero del inventario, encargado de transformar divisas (EUR) en mercancía disponible (BOB).

#### A. Jerarquía de Datos

1.  **Colección**: Contenedor lógico de nivel superior (ej: "Verano 2026"). Agrupa múltiples pedidos para consolidar el **ROI** (Retorno de Inversión) global.
2.  **Pedido (Purchase Order)**: Documento que formaliza una compra a un proveedor. Contiene la tasa de cambio (`exchange_rate`) y la lista de ítems.
3.  **Ítems de Pedido**: Especificación de variante (`variant_id`), cantidad y costo unitario en **EUR**.

#### B. Métodos de Registro

- **Registro Manual**: Permite crear pedidos seleccionando variantes que ya existen en el catálogo. Ideal para resurtidos de mercancía conocida.
- **Importación por Archivo CSV**: Método masivo y automatizado que facilita la entrada de nuevas temporadas.
  - **Creación Automática de Productos**: Si el nombre del producto no existe, se crea uno nuevo con su slug único.
  - **Creación Dinámica de Variantes**: Genera tallas y colores faltantes automáticamente y resuelve conflictos de SKU globalmente.
  - **Resolución de IDs**: Busca categorías y colores por nombre de forma normalizada para asignar las llaves foráneas correctas.

#### C. Ciclo de Vida y Estados del Pedido

1.  **`PENDING`**: Estado inicial. El pedido está registrado y comprometido financieramente, pero la mercancía no ha llegado al almacén. El stock no se ve afectado.
2.  **`RECEIVED`**: Acción crítica de **Restock masivo**. Al marcar como recibido:
    - Se incrementa el stock físico de cada variante.
    - Se calcula el `cost_price_bs` final: `cost_eur * exchange_rate`.
    - Se registran movimientos de inventario tipo `PURCHASE`.
3.  **`CANCELLED`**: Anula el pedido. Solo permitido si está `PENDING`. Se elimina cualquier transacción financiera asociada. Opcionalmente (`deleteCatalog=true`), también borra los `products`/`product_variants` creados exclusivamente por ese pedido (vía CSV) — ver `created_via_purchase_order_id` más abajo.
4.  **`REVERSED`**: Deshace la recepción de un pedido `RECEIVED`/`PARTIAL` — repone el stock, borra sus lotes FIFO y revierte cualquier transacción financiera asociada. **Nunca toca el catálogo** (a diferencia de cancelar un `PENDING`): el producto ya se consideró "real" desde que se recibió. Se bloquea por completo (nada cambia) si alguna unidad del pedido ya fue vendida o ajustada — ver sección D.

#### D. Integración Financiera y Consistencia (RPCs atómicas)

Crear, editar y cancelar un pedido son operaciones **atómicas** a nivel de base de datos — cada una es una única función Postgres (`SECURITY DEFINER`) que envuelve todas sus escrituras en una sola transacción, siguiendo el mismo patrón que `cancel_sale_full`/`create_sale_full` del módulo de Ventas. Si cualquier paso falla, Postgres revierte todo automáticamente; no quedan filas a medias.

- **`create_purchase_order_full`** (usada por `RegisterPurchaseOrder` y `ImportPurchaseOrderCsv`): inserta el pedido, sus `purchase_order_items` y, si se pasan pagos, sus `financial_transactions` (`EXPENSE`), validando el saldo disponible en la misma transacción.
- **`update_purchase_order_full`** (usada por `UpdatePurchaseOrder`): reemplaza items y, si se pasan pagos, reemplaza también la(s) transacción(es) financiera(s) — el `DELETE` de la transacción vieja y el `INSERT` de la nueva ocurren en la misma transacción, así que si el nuevo pago excede el saldo disponible, la transacción original queda intacta (antes se perdía).
- **`cancel_purchase_order_full`** (usada por `CancelPurchaseOrder`): solo aplica a pedidos `PENDING`. Con `p_delete_catalog=false` (default) es un cancel suave: cambia el estado a `CANCELLED` y borra la transacción financiera, conservando los items como historial. Con `p_delete_catalog=true` hace un borrado físico del pedido y de los `products`/`product_variants` creados exclusivamente para él — ver más abajo.

**Trazabilidad de origen (`created_via_purchase_order_id`)**: `products` y `product_variants` tienen una columna nullable `created_via_purchase_order_id` (FK a `purchase_orders.id`, `ON DELETE SET NULL`), seteada por `ImportPurchaseOrderCsv` **después** de que `create_purchase_order_full` retorna el id real del pedido (la columna no puede setearse antes: violaría la FK). Esto permite que `cancel_purchase_order_full(..., p_delete_catalog=true)` identifique con certeza qué filas de catálogo pertenecen solo a ese pedido — y las borre solo si ningún otro `purchase_order_item` las referencia.

**Reversión de recepción (`reverse_purchase_order_full`)**: deshace un pedido `RECEIVED`/`PARTIAL`, usada por `ReversePurchaseOrder`. Bajo lock de fila:

1. Re-chequea (no confía en el pre-chequeo de la capa TS) si algún lote del pedido tiene `remaining_quantity < initial_quantity` — es decir, si alguna unidad ya fue vendida o ajustada. Si hay conflicto, **bloquea la reversión por completo** con un mensaje itemizado por SKU/cantidad; no hay reversión parcial.
2. Si no hay conflicto: por cada lote, decrementa `inventory.stock`, inserta un movimiento `REVERSAL` (cantidad negativa, simétrico a `RESTOCK`), y borra el lote (y cualquier asignación ya reversada que le quedara colgada) de `inventory_lots`/`inventory_lot_allocations`.
3. Resetea `quantity_received = 0` en los items del pedido (mantiene consistente `collection_roi.total_invested_bs`) y marca el pedido como `REVERSED` con `reversed_at`.

`get_purchase_order_consumed_lots` es la consulta de solo lectura que expone la misma detección para la UI (previsualizar el bloqueo antes de intentar). **Por diseño, esta reversión nunca toca `products`/`product_variants`** — a diferencia de cancelar un pedido `PENDING`, un pedido ya recibido se considera catálogo "real" y solo se revierte su impacto en inventario y finanzas.

### 11. Rendimiento y ROI

- La vista **`collection_roi`** permite visualizar en tiempo real:
  - `Total Invertido`: Suma de todos los pedidos recibidos.
  - `Total Recuperado`: Suma de ventas vinculadas a esos productos.
  - `Profit %`: Margen de ganancia calculado sobre el costo de adquisición.

### 12. Libro Mayor de Recuperación de Colección (FIFO Lot Ledger)

Módulo de trazabilidad fina introducido por las migraciones `20260720000001_inventory_lots.sql` (esquema y RLS), `20260720000002_lot_triggers.sql` (triggers FIFO), `20260720000003_backfill_lots.sql` (backfill histórico), `20260720000004_collection_roi_view.sql` (vista), `20260720000005_legacy_lot_autocreate_and_movement_type.sql` (`ensure_legacy_lot`), `20260720000006_fix_cancel_lot_capacity_check.sql` (fix cancelación), `20260720000007_skip_allocation_check_for_cancelled_sales.sql` (fix trigger diferido para cancelaciones), `20260720000008_fix_restock_reference_to_purchase_order_item.sql` (fix `reference_id` apunta a `purchase_order_items.id`). Las migraciones `20260721000001_restock_trigger_security_definer.sql`, `20260721000002_legacy_lot_topup_partial_shortage.sql` y `20260721000003_process_sale_inventory_security_definer.sql` cierran tres bugs de RLS descubiertos en producción (ver subsección F). Permite atribuir cada unidad de stock vendido al lote específico del que provino, calculando así el ROI por colección con precisión exacta (lotes vivos) o estimada (lotes históricos reasignados vía backfill).

#### A. Nuevas Tablas

- **`inventory_lots`**: Una fila por lote de stock entrante.
  - PK `id` (uuid, `gen_random_uuid()`).
  - FKs: `variant_id -> product_variants`, `source_movement_id -> inventory_movements` (UNIQUE), y opcional `purchase_order_item_id -> purchase_order_items`. Todas con `ON DELETE RESTRICT`.
  - `initial_quantity > 0`, `0 <= remaining_quantity <= initial_quantity`, `unit_cost_bs >= 0`.
  - **CHECK** `inventory_lots_origin_purchase_order_match`: Si `origin_type = 'ORDER'` entonces `purchase_order_item_id IS NOT NULL`; en caso contrario debe ser NULL.
  - **Índices**:
    - `inventory_lots_source_movement_unique` (UNIQUE) sobre `source_movement_id`.
    - `inventory_lots_purchase_order_item_idx` sobre `purchase_order_item_id`.
    - `inventory_lots_fifo_idx` (parcial) sobre `(variant_id, received_at, id) WHERE remaining_quantity > 0` — es el índice principal usado por los triggers FIFO.

- **`inventory_lot_allocations`**: Una fila por unidad de stock saliente atribuida a un lote.
  - FKs: `inventory_lot_id -> inventory_lots` (obligatoria), `inventory_movement_id -> inventory_movements` (opcional), `sale_item_id -> sale_items` (opcional). Todas con `ON DELETE RESTRICT`.
  - `quantity > 0`.
  - **CHECK** `inventory_lot_allocations_shape`: Vincula la forma de la asignación al tipo. Las asignaciones `SALE` requieren `sale_item_id IS NOT NULL` (excepto `BACKFILL_FIFO` que puede no tener `inventory_movement_id` aún); las `ADJUSTMENT` requieren `inventory_movement_id IS NOT NULL` y `sale_item_id IS NULL`.
  - **CHECK** `inventory_lot_allocations_method_movement`: Permite que una asignación `BACKFILL_FIFO` exista sin `inventory_movement_id` o que cargue un `sale_item_id`.
  - **Índices**:
    - `inventory_lot_allocations_lot_idx` (parcial) sobre `(inventory_lot_id) WHERE reversed_at IS NULL` — escaneo rápido de lotes activos.
    - `inventory_lot_allocations_sale_item_idx` (parcial) sobre `(sale_item_id) WHERE reversed_at IS NULL` — usado por la vista `collection_roi`.
    - `inventory_lot_allocations_movement_idx` sobre `(inventory_movement_id)` — join con movimientos.

#### B. Nuevos Enums

- **`inventory_lot_origin`**: `('ORDER', 'ADJUSTMENT', 'LEGACY')` — identifica el origen del lote (llegada por pedido, ajuste manual, o stock histórico residual).
- **`inventory_lot_allocation_type`**: `('SALE', 'ADJUSTMENT')` — naturaleza de la asignación que consume el lote.
- **`inventory_lot_allocation_method`**: `('LIVE_FIFO', 'BACKFILL_FIFO', 'ADJUSTMENT_FIFO')` — cómo se creó la asignación.

#### C. Semántica de Consumo FIFO

El sistema distingue tres métodos de asignación con significados muy distintos:

| Método            | Origen                                                                                                 | Uso en `collection_roi`                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `LIVE_FIFO`       | Asignación creada por el trigger `process_sale_inventory` sobre ventas **posteriores** a la migración. | Cuenta para `total_recovered_exact_bs`.                            |
| `BACKFILL_FIFO`   | Asignación creada por la migración de backfill (`20260720000003`) que reconstruye ventas históricas.   | Cuenta para `total_recovered_estimated_bs`.                        |
| `ADJUSTMENT_FIFO` | Asignación creada por el RPC `adjust_inventory_negative` al ejecutar ajustes manuales negativos.       | No contribuye a la recuperación (es una corrección de inventario). |

El trigger `process_sale_inventory` recorre los lotes del variante en orden `(received_at ASC, id ASC)`, tomando `LEAST(remaining_quantity, v_remaining)` por iteración hasta agotar la cantidad del `sale_item`. Garantiza atomicidad con `FOR UPDATE` sobre cada lote.

#### D. Vista `collection_roi` — Contrato Ampliado

La vista mantiene su contrato histórico (columnas legadas intactas) y añade tres columnas diagnósticas:

| Columna                        | Tipo        | Significado                                                                                 |
| ------------------------------ | ----------- | ------------------------------------------------------------------------------------------- |
| `collection_id`                | uuid        | (Legado) Identificador de la colección.                                                     |
| `collection_name`              | text        | (Legado) Nombre de la colección.                                                            |
| `season`                       | text        | (Legado) Temporada.                                                                         |
| `status`                       | text        | (Legado) Estado de la colección.                                                            |
| `notes`                        | text        | (Legado) Notas internas.                                                                    |
| `created_at`                   | timestamptz | (Legado) Fecha de creación.                                                                 |
| `total_invested_bs`            | numeric     | (Legado) Suma de `cost_price_bs * quantity_received` por todos los pedidos de la colección. |
| `total_recovered_bs`           | numeric     | (Legado) **Igual a** `total_recovered_exact_bs + total_recovered_estimated_bs`.             |
| `roi_percent`                  | numeric     | (Legado) `(total_recovered_bs / total_invested_bs) * 100`.                                  |
| `total_recovered_exact_bs`     | numeric     | **Nuevo.** Recuperación atribuida con precisión vía asignaciones `LIVE_FIFO`.               |
| `total_recovered_estimated_bs` | numeric     | **Nuevo.** Recuperación atribuida por estimación vía asignaciones `BACKFILL_FIFO`.          |
| `attribution_health`           | jsonb       | **Nuevo.** Diagnóstico: `{ unattributed_recovered_bs, rounding_residual_bs }`.              |

**Invariante clave**: `total_recovered_bs = total_recovered_exact_bs + total_recovered_estimated_bs` para toda fila (verificado por el test de integración #5).

#### E. Triggers PL/pgSQL Reemplazados

- **`process_purchase_order_restock`** (rewrite): Al transicionar `purchase_orders.status` a `RECEIVED` o `PARTIAL`, por cada ítem con `quantity_received > 0`:
  1. Inserta un movimiento `RESTOCK` en `inventory_movements` y captura su `id`.
  2. Calcula `cost_price_bs = (cost_eur + shipping_per_unit_eur) * exchange_rate` y actualiza `purchase_order_items`.
  3. Inserta una fila en `inventory_lots` con `origin_type = 'ORDER'`, `purchase_order_item_id` poblado, `initial_quantity = remaining_quantity = quantity_received`.
  4. Incrementa `inventory.stock` con un UPSERT (`ON CONFLICT (variant_id) DO UPDATE SET stock = inventory.stock + EXCLUDED.stock`).

  > **Importante**: el orden es **movimiento → lote → inventario agregado**. Esto difiere del trigger original, que actualizaba primero el inventario y luego registraba el movimiento. El nuevo orden garantiza que el ledger de lotes siempre esté sincronizado con los movimientos: cada lote referencia su movimiento origen, y el inventario agregado se mantiene como caché derivado.

- **`process_sale_inventory`** (rewrite): Al insertar en `sale_items`:
  1. Verifica que `inventory.stock >= NEW.quantity` (guard de stock agregado).
  2. Selecciona lotes FIFO con `SELECT … FOR UPDATE` (orden `(received_at ASC, id ASC)`, filtrado a `remaining_quantity > 0`).
  3. Inserta asignaciones `LIVE_FIFO` en `inventory_lot_allocations` (sin `inventory_movement_id` aún).
  4. Decrementa `remaining_quantity` de cada lote consumido.
  5. Si tras consumir todos los lotes disponibles aún queda saldo, aborta con `RAISE EXCEPTION`.
  6. Decrementa `inventory.stock`.
  7. Inserta el movimiento `SALE` en `inventory_movements` y captura su `id`.
  8. Actualiza `inventory_lot_allocations.inventory_movement_id` para las filas `LIVE_FIFO` recién creadas.

- **`cancel_sale_and_return_inventory(sale_uuid)`** (rewrite): Marca la venta como `CANCELLED`, recorre las asignaciones activas del `sale_uuid` y restaura `remaining_quantity` en cada lote, marca `reversed_at = now()` en cada asignación, y registra movimientos `RETURN` por variante.

- **`adjust_inventory_lot_aware(variant_id, quantity, unit_cost_bs?, note?)`** (nuevo RPC): Punto único de ajuste manual. Si `quantity > 0` crea un nuevo lote `ADJUSTMENT` y suma stock. Si `quantity < 0` delega a `adjust_inventory_negative` que consume FIFO con asignaciones `ADJUSTMENT_FIFO`.

- **`check_sale_item_allocation_sum`** + constraint trigger `trg_check_sale_item_allocation_sum` (nuevo): Trigger `AFTER INSERT OR UPDATE OR DELETE` `DEFERRABLE INITIALLY DEFERRED` sobre `inventory_lot_allocations` que garantiza que la suma de cantidades asignadas activas para cada `sale_item` sea exactamente igual a su `quantity`. Si difiere, aborta con `RAISE EXCEPTION 'Allocation ledger diverges from sale_item.quantity for sale_item %'`.

#### F. Convención de Seguridad: `SECURITY DEFINER` en Triggers Lot

**REGLA**: Toda función PL/pgSQL que se adjunte como trigger o sea invocada desde un trigger que escriba (`INSERT`/`UPDATE`/`DELETE`) o locke filas (`SELECT ... FOR UPDATE`) en `inventory_lots` o `inventory_lot_allocations` DEBE declararse con:

```sql
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
```

Sin `SECURITY DEFINER`, la función corre con los permisos del caller (típicamente `authenticated` desde un Server Action), y sus escrituras o locks sobre las tablas lot son rechazados por las policies RLS (que solo permiten `SELECT` a `authenticated`). Esto se manifiesta de dos formas:

- **`INSERT` directo**: `new row violates row-level security policy for table "inventory_lots"`.
- **`SELECT ... FOR UPDATE` silencioso**: retorna 0 filas sin error (ver gotcha abajo), el loop FIFO no itera, y el trigger dispara `RAISE EXCEPTION 'No lots available for variant X (short by N)'`.

**Gotcha crítico del `SELECT ... FOR UPDATE` silencioso**: bajo una policy RLS de solo `FOR SELECT` (sin `FOR UPDATE` / `FOR ALL`), un `SELECT ... FOR UPDATE` ejecutado por el rol `authenticated` retorna **0 filas silenciosamente**, sin error. Esto es contraintuitivo porque:

- Un `SELECT` plano bajo el mismo rol devuelve filas correctamente.
- Pero el `SELECT ... FOR UPDATE` ve 0 filas porque internamente requiere un policy que permita `UPDATE`, y como no existe, RLS bloquea silenciosamente.

**Diagnóstico**: correr el mismo `SELECT` con y sin `FOR UPDATE` bajo el rol afectado. Si el primero devuelve filas pero el segundo no, es este gotcha.

**Funciones lot que actualmente respetan la regla** (verificadas vía `pg_proc.prosecdef = true`):

| Función                            | SECURITY DEFINER desde                                                   |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `process_purchase_order_restock`   | Migración `20260721000001_restock_trigger_security_definer.sql`          |
| `process_sale_inventory`           | Migración `20260721000003_process_sale_inventory_security_definer.sql`   |
| `cancel_sale_and_return_inventory` | Original en `20260720000002_lot_triggers.sql`                            |
| `adjust_inventory_lot_aware`       | Original en `20260720000002_lot_triggers.sql`                            |
| `adjust_inventory_negative`        | Original en `20260720000002_lot_triggers.sql`                            |
| `ensure_legacy_lot`                | Original en `20260720000005_legacy_lot_autocreate_and_movement_type.sql` |

`check_sale_item_allocation_sum` y `check_inventory_stock_not_negative` **no** necesitan el flag: solo leen (no escriben ni lockean) sobre tablas lot. La tabla `inventory` tiene policy `FOR ALL` para `authenticated`, así que cualquier escritura directa del Server Action funciona.

**Defensa adicional contra drift**: `ensure_legacy_lot()` (migración `20260721000002_legacy_lot_topup_partial_shortage.sql`) crea un lote `LEGACY` de cobertura no solo cuando no hay lotes activos para la variante, sino también cuando `inventory.stock > SUM(remaining_quantity)` (drift parcial). Esto protege contra inconsistencias agregado↔ledger que pueden aparecer por operaciones manuales que bypassean los triggers lot-aware.

#### G. Guarda de Borrado de Pedidos (`deletePurchaseOrder`)

El caso de uso `DeletePurchaseOrder` consulta primero el estado del pedido y lanza `OrderDeletionForbiddenError` (error de dominio en `src/core/domain/errors/OrderDeletionForbiddenError.ts`) si el estado es `RECEIVED` o `PARTIAL`. Solo permite eliminar pedidos en estado `PENDING` o `CANCELLED`. El error incluye el `orderId`, el `status` ofensor y remediation hints en su mensaje. Esto evita borrar pedidos que ya tienen lotes atribuidos, cuya eliminación provocaría huérfanos en `inventory_lots`.

### 9. API de Catálogo & Metadata

La API pública está documentada bajo el estándar OpenAPI 3.0 en [`docs/openapi.yaml`](./openapi.yaml) y cuenta con una guía de referencia en [`docs/api_reference.md`](./api_reference.md).

- `GET /api/products`: Listado de productos activos para el catálogo web.
- `GET /api/products/[slug]`: Detalle de un producto por slug.
- `GET /api/products/filters`: Metadata de categorías, colores y tallas para filtros dinámicos.
- `GET /api/categories` & `GET /api/colors`: Endpoints auxiliares para la gestión de productos.

### 10. Optimización de Imágenes & Seguridad API

- **Optimización de Imágenes**:
  - **Compresión en Origen**: Todas las imágenes se comprimen automáticamente antes de la subida.
  - **Formato WebP**: Conversión forzada al estándar **WebP** y redimensionamiento a **1280px**.
  - **Ahorro**: Reducción de peso de ~1.5MB a ~100KB (90% menos Egress).
- **Seguridad CORS y Orígenes**:
  - Se ha restringido el acceso a la API mediante Middleware para permitir únicamente solicitudes desde dominios autorizados:
    - `https://rb-admin-panel.vercel.app` (Admin)
    - `https://raquelboutique.vercel.app` (Frontend)
  - Cualquier solicitud externa (ej. Postman sin headers correctos u otros sitios) recibe un error **403 Forbidden**.

### 11. Auditoría y Analíticas Financieras (`/dashboard`)

- **Centralización de Lógica**: La lógica matemática para el cálculo de rentabilidad se ha extraído de los componentes de la interfaz hacia el caso de uso `GetFinancialAnalytics`.
- **Fórmulas de Rentabilidad**:
  - **Utilidad Bruta**: `Ingresos Brutos - Costo de Mercadería (COGS)`.
  - **Utilidad Neta**: `Utilidad Bruta - (Gastos Operativos + Descuentos en Ventas)`.
- **Integridad de Reportes**:
  - Exclusión automática de ventas con estado `CANCELLED`.
  - Validación mediante tests de integración que aseguran la precisión de los márgenes porcentuales y montos totales.
  - Sincronización entre el Libro Mayor (Ledger) y las métricas de rendimiento operativo.

### 12. Sistema de Feedback & Soporte (Notion)

Módulo global para la captura de incidencias y sugerencias directamente desde el panel administrativo.

- **Canal Directo**: Disponible en cualquier pantalla mediante un botón flotante ("¿Necesitas ayuda?").
- **Integración con Notion**: Los reportes (`Error`, `Mejora`, `Soporte`) se envían automáticamente a una base de datos centralizada en Notion.
- **Trazabilidad Automática**: Cada reporte captura el título, descripción, prioridad y la **ruta (URL)** desde donde se originó el reporte para facilitar la depuración.
- **Arquitectura de Calidad**: El módulo está respaldado por una suite de pruebas unitarias que validan la lógica del caso de uso (`CreateTicket`), el mapeo de infraestructura (`NotionTicketRepository`) y la interactividad de la UI (`FeedbackButton`).

## Protocolos de Integridad y Consistencia

### 1. Blindaje de Inventario

El sistema implementa una política de **Stock No-Negativo** mediante una restricción a nivel de base de datos (`CHECK stock >= 0`). Cualquier operación (venta o ajuste) que intente dejar una variante con saldo negativo será rechazada atómicamente por PostgreSQL.

#### Glosario de Movimientos

Cada cambio en el inventario genera un registro en `inventory_movements` con uno de los siguientes tipos:

- `SALE`: Descuento automático por venta en el POS.
- `PURCHASE`: Incremento masivo al recibir un pedido (`RECEIVED`).
- `RETURN`: Devolución de stock al cancelar una venta.
- `RESTOCK`: Ajuste manual positivo (entrada de mercancía suelta).
- `ADJUSTMENT`: Corrección manual (positiva o negativa) por auditoría.

### 2. Arquitectura del Libro Mayor (Financial Ledger)

El sistema gestiona la tesorería de forma centralizada en `financial_transactions`:

- **Tipos de Transacción**:
  - `INCOME`: Ingresos por ventas o abonos de clientes.
  - `EXPENSE`: Egresos por OPEX o pago de pedidos.
  - `TRANSFER`: Traspasos entre cuentas con tasa de cambio.
  - `INITIAL_BALANCE`: Saldo de apertura.
- **Manejo de Divisas**:
  - **EUR**: Moneda de adquisición (Costos de pedidos).
  - **USD**: Moneda de referencia para precios de venta al público.
  - **BOB**: Moneda operativa única para cuentas bancarias y reportes fiscales.

### 3. Operaciones Atómicas y Resiliencia

- **Cancelación Coordinada de Ventas**: Utiliza una función RPC que garantiza en una sola transacción:
  1.  Marcado de venta como `CANCELLED`.
  2.  Devolución del stock a `inventory`.
  3.  Registro del movimiento `RETURN`.
- **Integridad en Compras**: crear, editar y cancelar un pedido son RPCs atómicas (`create_purchase_order_full`, `update_purchase_order_full`, `cancel_purchase_order_full` — ver sección 10.D) en vez de varias llamadas de aplicación encadenadas. Un pago que excede el saldo revierte todo lo demás en la misma transacción, incluyendo cualquier producto/variante creado por una importación CSV.

### 4. Estándares de Calidad de Datos

- **Identificación Única (CRM)**: El **número de teléfono** es el identificador primario de los clientes. El sistema impide duplicados para mantener un historial de deudas limpio.
- **Lógica de SKUs**: Se promueve el uso de SKUs estandarizados para facilitar la trazabilidad manual:

### 5. Manejo de Zona Horaria (Timezone)

El servidor de aplicación corre en UTC, pero el negocio opera en Bolivia (UTC-4). Todas las columnas de fecha/hora relevantes para reportes (`sales.created_at`, `inventory_movements.created_at`, `financial_transactions.created_at`) son `timestamptz` — internamente siempre se guardan en UTC (esto es correcto y no requiere cambios: es solo un instante universal en el tiempo, como una marca GPS).

El punto crítico es cómo se **interpreta ese instante al decidir a qué día del calendario pertenece**, tanto al guardar como al consultar por rango de fechas:

- **Constante `TIMEZONE`** (`src/lib/utils/date.ts`) — hoy fijada a `"America/Caracas"` (mismo offset UTC-4 que Bolivia; el nombre es heredado y no se ha renombrado, pero el offset es correcto).
- **Al consultar por rango de fechas**: cualquier repositorio Supabase que filtre `created_at` (`timestamptz`) contra un string de fecha `"yyyy-MM-dd"` debe convertirlo primero a un límite explícito en `-04:00`, nunca pasarlo crudo ni con sufijo `Z` (UTC). Patrón usado (`SupabaseFinancialRepository.getManualPnlTransactions`/`getPaginatedTransactions`, `SupabaseSaleRepository.getAllSales`, `SupabaseInventoryRepository.getShrinkageValue`):
  ```ts
  const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
  const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;
  ```
- **Al calcular "hoy"/"este mes" en el servidor**: nunca usar `new Date().getFullYear()/getMonth()/getDate()` directamente (eso lee el reloj del proceso, que corre en UTC) — usar `toZonedTime(new Date(), TIMEZONE)` de `date-fns-tz` primero, para obtener los componentes de fecha ya ajustados a hora Bolivia. `getCurrentMonthRange()` (`src/lib/utils/date.ts`) sigue este patrón.
- **Riesgo si se ignora**: un registro creado entre las 20:00 y las 23:59 hora Bolivia cae, en UTC, ya en el día siguiente. Sin el ajuste de zona horaria, esos registros quedan excluidos o mal atribuidos en reportes por rango de fechas, y el rango "mes actual" por defecto puede saltar al mes siguiente hasta 4 horas antes de tiempo respecto a Bolivia.

## Estándares de Calidad y Complejidad (SonarJS)

Para asegurar la mantenibilidad a largo plazo, el proyecto sigue reglas estrictas de limpieza de código y complejidad, validadas tanto por ESLint como por las instrucciones de la IA:

- **Complejidad Cognitiva**: Ninguna función debe superar un puntaje de **15**.
- **Longitud de Funciones**: Máximo **50 líneas** de lógica por función.
- **Acoplamiento de Parámetros**: Máximo **3 parámetros** por función (preferir objetos de opciones).
- **Anidamiento**: Máximo **3 niveles** de profundidad en estructuras de control.
- **Principios Clean Code**:
  - Eliminación de lógica redundante y ramas duplicadas.
  - Consistencia en tipos de retorno en todos los flujos.
  - Sustitución de "números mágicos" por constantes descriptivas.
  - Preferencia por retornos inmediatos y lógica booleana simplificada.

## Estándares de UI e Interfaz

Para mantener una estética premium y consistente (Dark Mode, Glassmorphism, Micro-animaciones), el proyecto utiliza una librería de componentes estandarizada.

- **Uso Obligatorio de Componentes**: No se deben utilizar etiquetas HTML nativas como `<button>`, `<input>` o `<textarea>` directamente. En su lugar, se deben usar los componentes ubicados en `src/components/ui/` (`Button`, `Input`, `TextArea`).
- **Botones y Acciones**: El componente `Button` es el estándar para todas las interacciones. Soporta variantes de jerarquía, estados de carga nativos (`isLoading`) e iconografía integrada.
- **Entrada de Datos**: Los componentes `Input` y `TextArea` son obligatorios para todos los formularios. Soporta manejo nativo de errores (`error`), etiquetas dinámicas y descripciones integradas.
- **Feedback Visual**: Cualquier acción asíncrona debe proporcionar feedback visual al usuario mediante el estado `isLoading` del componente `Button`.

Para más detalles, consulte la [Guía de Componentes UI](./ui_components_guide.md).

## Sincronizar datos de producción a local

El proyecto corre contra un Supabase compartido (Free tier) sin backups automáticos. Para probar cambios contra datos reales (útil durante el desarrollo del módulo FIFO de inventory lots), hay dos scripts según tu conectividad.

### Pre-requisitos comunes

- Supabase CLI (`brew install supabase/tap/supabase`).
- Cliente PostgreSQL (`brew install libpq && brew link --force libpq` en macOS).
- `@supabase/supabase-js` (ya en dependencies, solo necesario para el script REST).

### Opción A — Conexión directa (`sync-from-prod.sh`)

El método estándar. Usa `supabase db dump` con conexión directa a Postgres.

```bash
# 1. Exportar la URL directa (NO el pooler). NO commitear el password.
export SUPABASE_PROD_DB_URL="postgresql://postgres:[PASSWORD]@db.[REF].supabase.co:5432/postgres"

# 2. Bajar la data
./scripts/sync-from-prod.sh
# Produce: supabase/backups/data.sql + supabase/backups/migrations_history.sql

# 3. Restaurar con el wrapper (recomendado)
./scripts/restore-from-backup.sh
```

**Limitación crítica del Free tier**: Supabase expone los endpoints de Postgres (puertos 5432 y 6543) como **IPv6-only**. Si tu Mac o red es estrictamente IPv4, este script falla con errores tipo `no route to host` o `connection timeout`. Verifica con `dig db.[REF].supabase.co AAAA` — si no devuelve nada, tu red es IPv4-only.

### Opción B — REST API (`sync-from-prod-rest.mjs`) — para IPv4-only

Workaround que usa la **Data API de Supabase** (PostgREST) sobre HTTPS, que SÍ tiene IPv4.

```bash
# 1. Variables distintas: la URL es HTTPS, no postgresql://
export SUPABASE_PROD_URL="https://[REF].supabase.co"
export SUPABASE_PROD_SERVICE_ROLE_KEY="sb_secret_..."  # NO el anon key

# 2. Bajar la data via REST
node scripts/sync-from-prod-rest.mjs

# 3. Restaurar con el wrapper
./scripts/restore-from-backup.sh
```

El service_role key se obtiene de **Supabase Dashboard → Settings → API** (es el `service_role` secret, no el `anon` public). **No commitear ni loguear**.

### Restaurar manualmente (si el wrapper no aplica)

El wrapper `restore-from-backup.sh` automatiza todo. Si prefieres hacerlo a mano o necesitas debuggear:

```bash
# El DB local corre en puerto 54322, NO 5432. Lo correcto es obtenerlo via supabase status.
eval "$(supabase status -o env)"   # exporta DB_URL y otras vars
echo "$DB_URL"  # debe ser postgresql://postgres:postgres@127.0.0.1:54322/postgres

# ⚠️ --no-seed evita conflicto con seed.sql (catálogo de referencia)
supabase db reset --no-seed

psql "$DB_URL" -v ON_ERROR_STOP=1 -c "SET session_replication_role = replica;"
psql "$DB_URL" -v ON_ERROR_STOP=1 < supabase/backups/data.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 < supabase/backups/migrations_history.sql
```

### ⚠️ Por qué `--no-seed` es obligatorio

`supabase db reset` (sin `--no-seed`) corre `supabase/seed.sql` al final, que carga **datos de catálogo de referencia** (categorías, colores, productos base, storage buckets, etc.). Si después cargas `data.sql` con INSERTs de producción, los PKs colisionan y fallan. **Siempre usar `--no-seed`** en este flujo.

Si olvidas `--no-seed`, los INSERTs de las tablas de catálogo (categories, colors, products, etc.) fallarán con errores de `duplicate key value violates unique constraint`. La solución rápida: vuelve a correr `supabase db reset --no-seed` y aplica los backups de nuevo.

### Diferencias entre las opciones

| Aspecto                                | `sync-from-prod.sh`        | `sync-from-prod-rest.mjs`             |
| -------------------------------------- | -------------------------- | ------------------------------------- |
| Conexión                               | `psql` directo (IPv6)      | HTTPS via PostgREST (IPv4 OK)         |
| Formato del dump                       | COPY blocks (`--use-copy`) | INSERT statements                     |
| Velocidad para 50k filas               | ~10s                       | ~2-3 min (más lento por HTTP)         |
| Captura `supabase_migrations`          | Sí (vía `\copy`)           | Genera INSERTs desde archivos locales |
| Tipos complejos (enums, jsonb, text[]) | Sin problemas              | Casting explícito en SQL              |
| Funciona en red IPv4-only              | ❌                         | ✅                                    |

### Lo que se sincroniza y lo que NO (ambas opciones)

| Item                                              | ¿Sincronizado? | Notas                                                                            |
| ------------------------------------------------- | -------------- | -------------------------------------------------------------------------------- |
| Schema público (tablas, funciones, triggers, RLS) | ✅ Implícito   | Lo reconstruye `supabase db reset` desde `supabase/migrations/`                  |
| Data de todas las tablas `public.*`               | ✅ Sí          | (24 tablas en orden topológico para respetar FKs)                                |
| Metadata `supabase_migrations`                    | ✅ Sí          | Para que futuros `db reset` no reapliquen migrations                             |
| Archivos del bucket `product_images`              | ❌ No          | Requiere script Python con service_role key (out of scope)                       |
| `auth.users` y sesiones                           | ❌ No          | Requiere copiar la pgsodium root key (complejo); usar usuarios de prueba locales |

### Notas importantes

- Los backups quedan en `supabase/backups/` (gitignored, solo locales).
- `SET session_replication_role = replica` desactiva triggers y RLS durante el restore — necesario para evitar errores de validación durante la inserción masiva.
- Tras restaurar, valida los conteos contra producción (Supabase Dashboard) antes de considerar el sync exitoso.
- Si tienes data muy grande (>100 MB), considera excluir tablas de log (`chat_history`, `bot_events`) en una iteración futura.
