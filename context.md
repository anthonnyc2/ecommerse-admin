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

### Columnas Especiales
- `sales.status`: `'COMPLETED'` (default) | `'CANCELLED'`
- `sales.payment_status`: `'PAID'` | `'PARTIAL'` | `'PENDING'` (Manejo de ventas a crédito/abonos)
- `customers.phone`: Campo **ÚNICO y OBLIGATORIO** para identificación de clientes.
- `customers.note`: Campo de texto libre para notas internas de referencia

### Triggers & Funciones Activos
- **`process_sale_inventory`** (Trigger en `sale_items`): Al insertar un ítem de venta, descuenta el stock en `inventory` y registra un movimiento tipo `SALE` en `inventory_movements`.
- **`cancel_sale_and_return_inventory(sale_uuid UUID)`** (Función RPC): Marca una venta como `CANCELLED`, devuelve el stock a `inventory` y registra movimientos tipo `RETURN` en `inventory_movements`.

## Módulos Implementados

### 1. Autenticación
- Protección de rutas admin via Middleware de Next.js + Supabase SSR.

### 2. Dashboard (`/dashboard`)
- Muestra métricas de **ventas COMPLETADAS** únicamente (ingresos, órdenes, productos, clientes).
- Lista de las últimas 5 ventas completadas.

### 3. Productos (`/products`)
- Listado de productos con estado activo/inactivo.
- **Crear** (`/products/new`): Formulario con nombre, categoría (select), precio, variantes dinámicas (talla, color, SKU, precio) e imágenes.
- **Editar** (`/products/[id]`): Formulario pre-llenado con los datos del producto.

### 4. Inventario (`/inventory`)
- Listado del stock por variante (solo productos **activos**).
- Modal de **Restock**: Permite ingresar unidades adicionales a una variante.

### 5. Ventas & POS (`/sales`)
- Listado con columna de **Estado** (badge verde/rojo) y **Tabs de filtro** (Todas / Completadas / Canceladas).
- **Nueva Venta** (`/sales/new`): POS interactivo con selector de productos/variantes, carrito y asignación de cliente. Valida stock en frontend y backend.
- **Recibo de Venta** (`/sales/[id]`): Vista detallada del recibo con datos del cliente e ítems.
  - **Historial de Pagos**: Muestra una lista de los abonos realizados a la venta.
  - **Registrar Pago**: Formulario para abonar a una venta con saldo pendiente, permitiendo elegir monto y método de pago.
  - Botón **"Cancelar Venta"**: Invoca la función RPC de Supabase, devuelve inventario y marca la venta como cancelada.

### 6. Clientes (`/customers`)
- Listado con nombre, email, teléfono y nota interna.
- **Crear** (`/customers/new`): Formulario con validación de teléfono obligatorio y único.
- **Editar** (`/customers/[id]`): Formulario pre-llenado.
- **Sin opción de eliminar** para preservar el historial de ventas.

### 7. API de Catálogo
- `GET /api/products`: Listado de productos activos para el catálogo web Astro.
- `GET /api/products/[slug]`: Detalle de un producto por slug.

## Reglas de Negocio Clave
- Productos **inactivos** (`active = false`) no aparecen en el inventario ni en el POS.
- Las ventas **nunca se eliminan**; se cancelan con un cambio de estado.
- El stock jamás queda negativo: se valida en frontend (POS) y en backend (Use Case `RegisterSale`).
- Las ventas a crédito se controlan mediante `amount_paid` y `payment_status`.
- El teléfono del cliente es el identificador principal para prevenir duplicados.
- La opción de eliminar clientes no está disponible en la UI para preservar integridad referencial.
