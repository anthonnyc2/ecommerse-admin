# Raquel Boutique - Contexto del Proyecto (Admin & API)

## Objetivo Principal

El proyecto **admin-rb** nace para reemplazar la arquitectura anterior basada en archivos generados de forma estática (`procesador-de-inventario`), creando un **Panel Administrativo** moderno y dinámico que permita gestionar productos, inventario, clientes y ventas, sirviendo a su vez como la **API de datos principal** para el catálogo web (`raquelboutique` hecho en Astro).

## Stack Tecnológico

- **Framework**: Next.js (App Router)
- **Lenguaje**: TypeScript
- **Estilos**: Tailwind CSS
- **Base de Datos & Auth**: Supabase (PostgreSQL, Supabase Auth, Storage)
- **Integraciones**: Notion API (Seguimiento de feedback y bugs)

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

- **`process_sale_inventory`** (Trigger en `sale_items`): Al insertar un ítem de venta, descuenta el stock en `inventory` y registra un movimiento tipo `SALE` en `inventory_movements`.
- **`receive_purchase_order_trigger`**: Al marcar un pedido como `RECEIVED`, incrementa el stock en `inventory`, calcula el `cost_price_bs` basado en la tasa de cambio y registra movimientos tipo `PURCHASE`.
- **`cancel_sale_and_return_inventory(sale_uuid UUID)`** (Función RPC): Marca una venta como `CANCELLED`, devuelve el stock a `inventory` y registra movimientos tipo `RETURN` en `inventory_movements`.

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
3.  **`CANCELLED`**: Anula el pedido. Solo permitido si está `PENDING`. Si tenía un gasto asociado, este debe revertirse.

#### D. Integración Financiera y Consistencia

- **Registro de Pagos**: Al crear o importar un pedido, se puede marcar la opción `registrarPago`. Esto genera automáticamente un **Gasto (EXPENSE)** en la cuenta bancaria seleccionada.
- **Lógica de Reemplazo**: Si se edita un pedido (`UpdatePurchaseOrder`), el sistema elimina la transacción financiera anterior y crea una nueva con el monto recalculado para mantener el saldo exacto.
- **Mecanismo de Rollback**: En la creación de pedidos (Manual o CSV), si el registro financiero falla (ej: fondos insuficientes), el sistema elimina el pedido recién creado (Pedido "huérfano") para evitar que queden deudas sin registro en el libro mayor.

### 11. Rendimiento y ROI

- La vista **`collection_roi`** permite visualizar en tiempo real:
  - `Total Invertido`: Suma de todos los pedidos recibidos.
  - `Total Recuperado`: Suma de ventas vinculadas a esos productos.
  - `Profit %`: Margen de ganancia calculado sobre el costo de adquisición.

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
- **Integridad en Compras**:
  - **Edición de Pedidos**: Al editar un pedido, el sistema aplica un patrón de **Eliminar y Recrear** para las transacciones bancarias, asegurando que el libro mayor siempre refleje el monto final de la compra.
  - **Mecanismo de Rollback**: Si el registro financiero de un pedido falla, se elimina el pedido "huérfano" automáticamente.

### 4. Estándares de Calidad de Datos

- **Identificación Única (CRM)**: El **número de teléfono** es el identificador primario de los clientes. El sistema impide duplicados para mantener un historial de deudas limpio.
- **Lógica de SKUs**: Se promueve el uso de SKUs estandarizados para facilitar la trazabilidad manual:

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
