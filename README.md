# 👠 Raquel Boutique - Admin Panel & API

Bienvenido al centro de operaciones de **Raquel Boutique**. Este proyecto es un Panel Administrativo moderno y dinámico diseñado para gestionar el inventario, las ventas y las finanzas del negocio, sirviendo a su vez como la **API principal** para el catálogo web.

---

## 🚀 Módulos Principales

### 📊 Dashboard & Analítica
Visualiza el rendimiento de tu negocio en tiempo real. Métricas de ventas completadas, órdenes diarias y filtros temporales personalizados.

### 🛒 Ventas & POS (Punto de Venta)
Sistema interactivo para registrar órdenes.
- **Selector Inteligente**: Búsqueda rápida de productos y variantes.
- **Gestión de Pagos**: Soporte para cobros totales, abonos (ventas a crédito) y múltiples métodos de pago.
- **Recibos**: Vista detallada de cada orden con historial de transacciones.

### 🏦 Finanzas & Tesorería
Control absoluto de cada centavo en el negocio.
- **Multicuentas**: Gestión de Bancos, Efectivo y Billeteras Digitales con iconos e identidad visual.
- **Libro Mayor (Ledger)**: Historial unificado de todos los movimientos.
- **Traspasos**: Movimientos entre cuentas con manejo de moneda extranjera (EUR/USD -> BOB).

### 📦 Inventario & Catálogo
Gestión profesional del stock.
- **Variantes**: Control por talla, color y SKU.
- **Auditoría**: Registro automático de cada movimiento (venta, restock, devolución).
- **Optimización**: Subida de imágenes comprimidas automáticamente a formato WebP.

### 💶 Inversión & Colecciones
Seguimiento de la rentabilidad real.
- **ROI por Colección**: Cálculo automático de rendimiento (Invertido vs Recuperado).
- **Pedidos a Proveedores**: Manejo de órdenes de compra con costos dinámicos por tasa de cambio.

---

## 🛠️ Stack Tecnológico

- **Frontend**: [Next.js 15](https://nextjs.org) (App Router)
- **Backend/BaaS**: [Supabase](https://supabase.com) (PostgreSQL, Auth, Storage, Edge Functions)
- **Estilos**: Tailwind CSS con sistema de diseño premium (modo oscuro/claro)
- **Lógica**: Clean Architecture (Usecases y Repositorios desacoplados)

---

## ⚙️ Configuración del Entorno

1. Realiza una copia de `.env.example` a `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Completa las credenciales de tu proyecto Supabase.
3. Instala las dependencias:
   ```bash
   npm install
   ```
4. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

---

## 📚 Documentación Adicional

Para más detalles sobre la arquitectura y las reglas de negocio, consulta nuestra documentación técnica:

- [📄 Contexto del Proyecto](docs/CONTEXT.md)
- [🛣️ Roadmap de Desarrollo](docs/ROADMAP.md)
- [🏗️ Guía de Arquitectura](docs/architecture_guide.md)

---
*Desarrollado con ❤️ para Raquel Boutique.*
