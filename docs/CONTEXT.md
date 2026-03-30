# Raquel Boutique - Contexto del Proyecto (Admin & API)

## Objetivo Principal
El proyecto **admin-rb** nace para reemplazar la arquitectura anterior basada en archivos generados de forma estática (`procesador-de-inventario`), creando un **Panel Administrativo** moderno y dinámico que permita gestionar productos, inventario, clientes y ventas, sirviendo a su vez como la **API de datos principal** para el catálogo web (`raquelboutique` hecho en Astro).

## Stack Tecnológico
- **Framework**: Next.js (App Router)
- **Lenguaje**: TypeScript
- **Estilos**: Tailwind CSS
- **Base de Datos & Auth**: Supabase (PostgreSQL, Supabase Auth, Storage)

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

### 10. Colecciones e Inversión (Lógica Implementada)
- Gestión de pedidos a proveedores con manejo de **moneda extranjera (EUR)** y tasa de cambio.
- Cálculo automático de costos en Bolívares al recibir mercancía.
- Seguimiento de ROI por colección para medir rentabilidad real.

### 9. API de Catálogo & Metadata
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
- **Caché de API (ISR Nativa)**:
    - Los endpoints de catálogo (`/api/products`, `/api/products/[slug]`, `/api/products/filters`) utilizan la directiva `export const revalidate = 86400` (24 horas).
    - Se utilizan valores literales para garantizar la compatibilidad con el análisis estático de Next.js durante el build.
    - La revalidación bajo demanda está integrada en las Server Actions de productos e inventario.

## Reglas de Negocio Clave
- Productos **inactivos** (`active = false`) no aparecen en el inventario ni en el POS.
- Las ventas **nunca se eliminan**; se cancelan con un cambio de estado.
- El stock jamás queda negativo: se valida en frontend (POS) y en backend (Use Case `RegisterSale`).
- Las ventas a crédito se controlan mediante `amount_paid` y `payment_status`.
- El teléfono del cliente es el identificador principal para prevenir duplicados.
- Un pedido recibido (`RECEIVED`) es el que dispara la actualización masiva de costos e inventario de entrada.
