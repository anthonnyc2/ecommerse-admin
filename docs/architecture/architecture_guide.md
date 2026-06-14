# Guía de Arquitectura: Admin Raquel Boutique

Este proyecto no sigue la estructura clásica de Next.js de "todo en componentes"; utiliza **Clean Architecture** para garantizar que la lógica de negocio esté desacoplada de la tecnología (Supabase, React).

---

## 🏗️ Estructura de Capas (Overview)

El código vive en `src/` y se organiza así:

| Capa                | Carpeta           | Responsabilidad                                               |
| :------------------ | :---------------- | :------------------------------------------------------------ |
| **Dominio**         | `core/domain`     | Entidades y contratos (interfaces). La "verdad" del negocio.  |
| **Aplicación**      | `core/use-cases`  | Orquestación. Casos de uso específicos (ej: Registrar Venta). |
| **Infraestructura** | `infrastructure/` | Implementaciones técnicas (Supabase, API externas).           |
| **Presentación**    | `app/`            | UI de Next.js (Rutas, Server Components, Client Components).  |

---

## 🟢 Capa 1: El Dominio (`src/core/domain`)

Es la capa más estable. No importa nada de fuera.

- **Entidades**: Objetos planos que representan el negocio (ej: `Product.ts`, `Account.ts`).
- **Repositorios (Interfaces)**: Definiciones de métodos de acceso a datos sin implementar la tecnología.

---

## 🔵 Capa 2: La Infraestructura (`src/infrastructure/`)

Donde ocurre la "magia" técnica. Aquí implementamos las interfaces del dominio usando tecnologías específicas (Supabase).

- **Inversión de Dependencias**: El código de bajo nivel (DB) depende de la interfaz definida en el dominio (alto nivel).
- **Ventaja**: Permite cambiar de base de datos o proveedor de servicios sin tocar la lógica de negocio.

---

## 🟠 Capa 3: Casos de Uso (`src/core/use-cases`)

Son los "directores de orquesta". Su responsabilidad es ejecutar una acción específica del negocio coordinando múltiples repositorios.

- Un caso de uso (ej: `RegisterSale`) valida stock, crea la venta y registra el pago, pero no sabe si los datos se guardan en un archivo SQL o en la nube.

---

## 🟡 Capa 4: Presentación & Next.js (`src/app/`)

Next.js actúa como nuestro **servidor de aplicaciones**. Usamos el **App Router** para conectar el Dominio con la UI.

### 1. Server Components (RSC)

Por defecto, las páginas y componentes mayores son Server Components. Hacen el fetch de datos instanciando el repositorio directamente.

- **Ventaja**: Cero latencia entre el servidor y la base de datos, y el cliente solo recibe HTML renderizado.

### 2. Server Actions

Funciones que corren en el servidor pero se disparan desde el cliente. Son el puente para escribir datos e invocar los **Casos de Uso**.

- Al terminar, usan `revalidatePath()` para limpiar el caché de Next.js.

### 3. Client Components (`'use client'`)

Se usan solo en las "hojas" del árbol de componentes que necesitan interactividad:

- Formularios interactivos (POS).
- Modales y botones con estado (`useState`).
- **Regla**: Mantenerlos lo más pequeños posible para optimizar el rendimiento.

---

> [!TIP]
> **El Flujo Completo de una Acción**:
>
> 1. El usuario envía un formulario (**Client Component**).
> 2. Se llama a la **Server Action** (En la carpeta de la ruta).
> 3. La Action llama al **Caso de Uso** (Lógica de negocio).
> 4. El Caso de Uso usa el **Repositorio** (Implementación DB).
> 5. La Action revalida la ruta y Next.js actualiza los **Server Components** con los nuevos datos.
