# Raquel Boutique — Referencia de API de Catálogo

> La especificación completa en formato OpenAPI 3.0 se encuentra en [`openapi.yaml`](./openapi.yaml).
> Puedes visualizarla en [Swagger Editor](https://editor.swagger.io/) pegando el contenido del archivo.

---

## Base URL

| Entorno    | URL                                     |
| ---------- | --------------------------------------- |
| Producción | `https://rb-admin-panel.vercel.app/api` |
| Desarrollo | `http://localhost:3000/api`             |

---

## Seguridad y CORS

El acceso está restringido por CORS. Solo se aceptan peticiones de:

- `https://rb-admin-panel.vercel.app`
- `https://raquelboutique.vercel.app`

Cualquier otro origen recibirá **403 Forbidden**.

---

## Política de Caché

Los endpoints principales del catálogo (`/api/products`, `/api/products/filters`, `/api/products/{slug}`) tienen **ISR de 24 horas** (`revalidate = 86400`).
Los datos se actualizan automáticamente cuando se invalida la caché en Vercel.

Los endpoints de soporte (`/api/categories` y `/api/colors`) son evaluados de forma **dinámica** en cada petición para soportar filtrado en tiempo real mediante parámetros de búsqueda.

---

## Endpoints

### `GET /api/products`

Listado paginado del catálogo de productos activos.

**Query params:**

| Parámetro  | Tipo    | Default | Descripción                                               |
| ---------- | ------- | ------- | --------------------------------------------------------- |
| `page`     | integer | `1`     | Número de página (base 1).                                |
| `limit`    | integer | `12`    | Resultados por página (máx. 100).                         |
| `sort`     | string  | —       | `price-asc`, `price-desc`, `name-asc`, `name-desc`, `mix` |
| `category` | string  | —       | Slugs separados por coma. Ej: `ropa,accesorios`           |
| `colors`   | string  | —       | Nombres separados por coma. Ej: `negro,blanco`            |
| `sizes`    | string  | —       | Tallas separadas por coma. Ej: `S,M,L`                    |
| `minPrice` | float   | —       | Precio mínimo de variante.                                |
| `maxPrice` | float   | —       | Precio máximo de variante.                                |

> **Modo `mix`**: distribuye los productos de forma equitativa entre todas las
> categorías disponibles. El parámetro `page` es ignorado en este modo.

**Respuesta exitosa `200`:**

```json
{
  "products": [
    /* PublicProductWithDetails[] */
  ],
  "total": 42
}
```

---

### `GET /api/products/filters`

Metadata de filtros disponibles para el catálogo.

**Sin parámetros.**

**Respuesta exitosa `200`:**

```json
{
  "categories": ["Blusas", "Pantalones", "Accesorios"],
  "colors": ["Negro", "Blanco", "Rosa"],
  "sizes": ["XS", "S", "M", "L", "XL"]
}
```

---

### `GET /api/products/{slug}`

Detalle de un producto por su slug único.

**Path params:**

| Parámetro | Tipo   | Descripción                                         |
| --------- | ------ | --------------------------------------------------- |
| `slug`    | string | Slug único del producto (ej. `blusa-floral-verano`) |

**Respuestas:**

| Código | Descripción                             |
| ------ | --------------------------------------- |
| `200`  | `PublicProductWithDetails`              |
| `404`  | `{ "error": "Producto no encontrado" }` |
| `500`  | `{ "error": "..." }`                    |

---

### `GET /api/categories`

Listado de categorías.

**Query params:**

| Parámetro   | Tipo    | Default | Descripción                                               |
| ----------- | ------- | ------- | --------------------------------------------------------- |
| `onlyInUse` | boolean | `false` | Si `true`, devuelve solo categorías con productos activos |

**Respuesta exitosa `200`:**

```json
[{ "id": "uuid", "name": "Blusas", "slug": "blusas", "code": "BLU" }]
```

---

### `GET /api/colors`

Listado de colores.

**Query params:**

| Parámetro   | Tipo    | Default | Descripción                                                  |
| ----------- | ------- | ------- | ------------------------------------------------------------ |
| `onlyInUse` | boolean | `false` | Si `true`, devuelve solo colores usados en variantes activas |

**Respuesta exitosa `200`:**

```json
[{ "id": "uuid", "name": "Negro", "hexCode": "#000000" }]
```

---

## Modelos Principales

### `PublicProductWithDetails`

Producto expuesto públicamente. Los campos de costo (`costEur`, `shippingEur`,
`exchangeRate`, `costPriceBs`) **no se incluyen** en los endpoints públicos.

```ts
{
  id: string (uuid)
  name: string
  slug: string
  description: string | null
  category: string | null
  categoryId: string | null
  categoryCode: string | null
  brand: string | null
  active: boolean
  createdAt?: string
  updatedAt?: string
  variants: PublicProductVariant[]
  images: ProductImage[]
}
```

### `PublicProductVariant`

```ts
{
  id: string (uuid)
  productId: string (uuid)
  sku: string
  price: number
  compareAtPrice: number | null  // Si > price → está en oferta
  color: string | null
  colorId: string | null
  size: string | null
  stock: number                  // Unidades disponibles en inventario
  createdAt?: string
  updatedAt?: string
}
```

### `ProductImage`

Las imágenes se sirven en formato **WebP** (máx. 1280px) desde Supabase Storage.

```ts
{
  id: string (uuid)
  productId: string (uuid)
  url: string (uri)
  position: number
  color: string | null
  colorId: string | null
  createdAt?: string
}
```

---

## Cómo visualizar la documentación Swagger

1. Abre [https://editor.swagger.io/](https://editor.swagger.io/)
2. Pega el contenido de [`openapi.yaml`](./openapi.yaml)
3. El editor renderizará la UI interactiva de Swagger automáticamente.

Alternativamente, si tienes Docker instalado:

```bash
docker run -p 8080:8080 \
  -e SWAGGER_JSON=/docs/openapi.yaml \
  -v $(pwd)/docs:/docs \
  swaggerapi/swagger-ui
# → Abre http://localhost:8080
```
