# 🚀 Roadmap General: Admin Raquel Boutique

Este documento consolida la hoja de ruta del proyecto, dividida en dos áreas clave: el desarrollo de nuevas funcionalidades de negocio (Producto) y la estabilización y calidad del sistema (Ingeniería y QA).

---

## Parte 1: 🌟 Roadmap de Producto (Nuevas Funcionalidades)

Este apartado categoriza las ideas para el futuro del proyecto, priorizadas según las necesidades críticas de un vendedor para el éxito del negocio.

### 🚀 Fase 1: Control Crítico y Rentabilidad (Prioridad Alta)

_Estas funcionalidades son indispensables para saber si el negocio está ganando dinero y evitar pérdidas._

- [x] **Gestión de Tesorería**: Administración de múltiples cuentas (Banco/Efectivo) y libro mayor. ✅
- [x] **Fotografía de Inventario (Reporte)**: Análisis cruzado de stock por atributos y valorización financiera. ✅
- [ ] **Cierre de Caja Diario**: Reporte para cuadrar el dinero físico y digital al final del día. Previene "fugas" de dinero.
- [ ] **Alertas de Stock Bajo**: Notificaciones visuales para evitar perder ventas por falta de producto (quiebre de stock).

### 💎 Fase 2: Profesionalización y Auditoría (Prioridad Media)

_Enfocadas en mejorar la experiencia del cliente y tener control total sobre lo que sucede._

- [ ] **Ticket Seguro (PDF/Email)**: Generación de recibos profesionales para enviar por WhatsApp o correo.
- [ ] **Historial de Movimientos Detallado**: Auditoría paso a paso para saber quién y cuándo ajustó el stock de una prenda.
- [ ] **Gestión de Devoluciones**: Flujo simplificado para reintegrar stock y anular o ajustar el pago de una venta.

### 📊 Fase 3: Analítica y Crecimiento (Prioridad de Escala)

_Usar los datos para vender más y recompensar a los mejores clientes._

- [ ] **Top Ventas y Clientes VIP**: Identificar qué productos rotan más y quiénes son los mejores compradores.
- [ ] **Perfil de Cliente 360°**: Historial completo del cliente. Pendiente por implementar:
  - **Preferencias de Compra:** Tallas (superior, inferior, calzado) y estilos/colores favoritos.
  - **Historial de Abonos:** Registro detallado de pagos independientes a las deudas.
  - **Top Productos:** Panel con los artículos o categorías que más frecuenta.
  - **Fidelización:** Registro de Cumpleaños y usuarios de Redes Sociales (Instagram/TikTok).
- [x] **Importación Masiva (CSV/Excel)**: Para cuando el catálogo crezca a cientos de productos.
- [x] **Sincronización/Importación de Clientes**: Carga masiva mediante CSV desde Google Contacts para registrar rápidamente a los clientes en el sistema.

### 🛡️ Fase 4: Optimización y Seguridad

_Funcionalidades avanzadas para cuando el equipo crezca o se digitalice el frontend._

- [ ] **Roles y Permisos**: Restringir acceso a costos o cancelación de ventas si tienes empleados.
- [ ] **Sistema de Puntos y Lealtad**: Premiar la recurrencia del cliente.
- [ ] **Implementación de Zod**: Esquemas de validación de datos para robustecer formularios y peticiones a la API.
- [ ] **Refactor de Búsqueda POS (Escalabilidad)**: Migrar la carga total de clientes y productos en `/sales/new` hacia una búsqueda asíncrona (debounce) en el servidor. Esto prevendrá bloqueos por payloads masivos, límites de memoria de Vercel y el límite por defecto de 1,000 filas de Supabase.
- [x] **Estándares de Complejidad y Clean Code (SonarJS)**: Integración de reglas de complejidad cognitiva y calidad de código en el flujo de desarrollo. ✅

---

## Parte 2: 🛠️ Roadmap de Ingeniería y Calidad (QA)

Este apartado detalla el estado actual del blindaje del sistema mediante pruebas de integración y los próximos hitos sugeridos para asegurar la integridad técnica total.

### 🛡️ Blindaje Actual (Completado)

Ya contamos con pruebas que validan los flujos atómicos contra la base de datos real (Supabase):

- [x] **Ventas (V1)**: Registro, cálculo de totales, stock y creación de pagos iniciales.
- [x] **Gestión de Cobros**: Registro de abonos parciales, liquidación de deudas y cambio de estado a `PAID`.
- [x] **Módulo OPEX (Gastos)**: Registro, edición atómica y validación de fondos insuficientes en cuentas bancarias.
- [x] **Transferencias Internas**: Refactorizado a Use Case. Valida traspasos BOB <-> USD con tasas de cambio.
- [x] **Ajustes de Inventario**: Auditorías manuales y cumplimiento estricto del bloqueo de stock después de reversiones.
- [x] **Cancelación de Ventas**: Reversión total de stock y finanzas en un solo paso.
- [x] **Gestión de Compras (Inventory Acquisition)**: Flujo manual e Importación CSV blindados con Use Cases, Tests de Integración y Tests Unitarios.
- [x] **Catálogo de Productos**: Suite de tests para `UpdateProduct` (edición de metadatos, categorías e inactivación).
- [x] **Auditoría de Utilidad (Analytics Profit)**: Lógica de rentabilidad centralizada en `GetFinancialAnalytics`.
- [x] **Paginación de Alto Rendimiento**: Implementada en Ventas y Gastos con carga diferida (Server-side) y cálculos agregados de totales.
- [x] **Estabilización de UI Testing**: Suite de tests unitarios para `ExpensesClient` con mocks industriales de repositorios financieros.
- [x] **Testing Library (React)**: Validación de flujos en formularios críticos (`RegisterSaleForm`, `RegisterPaymentForm`) con feedback inmediato y manejo de estados.

### 🎯 Próximos Hitos: Pruebas de Integración y Calidad (Pendientes)

#### 1. 🔄 Sincronización Masiva de Precios

- **Objetivo**: Crear un Use Case para actualizar precios de venta en lote basados en una nueva tasa de cambio o porcentaje de margen, asegurando que las etiquetas y metadatos se mantengan coherentes.
- **Prioridad**: MEDIA.

### 🎭 Pruebas de Interfaz (UI Testing) - Pendiente

Para asegurar que el usuario tenga una experiencia sin errores y el formulario envíe los datos correctos:

#### 1. 🎨 Documentación con Storybook

- **Objetivo**: Implementar Storybook para visualizar, documentar y probar componentes de UI de forma aislada, mejorando la coherencia visual y facilitando el desarrollo de nuevos componentes.
- **Prioridad**: MEDIA-ALTA (Para escalar el sistema de diseño).

### 🌐 Pruebas E2E (End-to-End) - La Última Frontera

Para validar que todo el sistema (Frontend + Backend + DB + Red) funcione en conjunto en navegadores reales:

#### 1. 🎭 Playwright

- **Escenarios Críticos**:
  1.  **Venta Completa**: Login -> Buscar producto -> Registrar venta -> Verificar éxito y descarga de ticket.
  2.  **Cierre de Caja**: Flujo de validación de saldos al finalizar el día.
  3.  **Seguridad**: Asegurar que áreas administrativas sean inaccesibles sin sesión activa.
- **Objetivo**: Detectar errores de "pegamento" (ej. fallos en variables de entorno, redirecciones rotas o bloqueos visuales en móviles).
- **Prioridad**: BAJA (Para cuando el sistema sea estable).

### 🛠️ Notas de Mantenimiento

- Para ejecutar toda la suite de pruebas: `npm run test:integration`
- Antes de subir cambios críticos, los tests de OPEX y Ventas deben estar en verde obligatoriamente.
