# Guía de Componentes UI - Raquel Boutique

Esta guía detalla los componentes de interfaz de usuario estandarizados del proyecto. El uso de estos componentes es **obligatorio** para asegurar la consistencia visual, la accesibilidad y la mantenibilidad del código.

## Regla General de Desarrollo

> [!IMPORTANT]
> **Cualquier nuevo desarrollo o refactorización DEBE utilizar los componentes de la librería UI en lugar de etiquetas HTML nativas siempre que sea posible.**
> No se deben utilizar etiquetas `<button>` manuales; en su lugar, use el componente `Button`.

## Componente: Button

El componente `Button` es el elemento interactivo principal del sistema. Implementa estilos consistentes, estados de carga y manejo de iconos.

**Ubicación**: `src/components/ui/Button.tsx`

### Variantes (`variant`)

| Variante       | Uso Recomendado                               | Estilo Visual                            |
| :------------- | :-------------------------------------------- | :--------------------------------------- |
| `primary`      | Acción principal de la pantalla o formulario. | Negro con texto blanco (elevación leve). |
| `secondary`    | Acciones complementarias o neutras.           | Gris muy claro con borde.                |
| `light`        | Acciones secundarias en fondos complejos.     | Blanco sólido con borde sutil.           |
| `outline`      | Acciones de menor jerarquía o selectores.     | Fondo transparente con borde.            |
| `ghost`        | Acciones sutiles o navegación.                | Sin fondo ni borde (solo texto/icono).   |
| `danger`       | Acciones destructivas (Eliminar, Cancelar).   | Fondo rojo suave con texto rojo.         |
| `ghost-danger` | Acciones destructivas sutiles.                | Texto rojo en hover, sin fondo inicial.  |
| `warning`      | Acciones de cuidado.                          | Tonos naranjas.                          |

### Tamaños (`size`)

- `xs`: Botones muy pequeños (ej: etiquetas en el POS).
- `sm`: Botones compactos.
- `md` (Default): Tamaño estándar para formularios.
- `lg`: Botones de gran impacto (ej: Finalizar venta).
- `icon`: Botón cuadrado sin relleno extra para iconos individuales.

### Propiedades Avanzadas (`props`)

#### Asincronía y Feedback

- `isLoading` (boolean): Cuando es `true`, el botón muestra un spinner de carga y se deshabilita automáticamente. **Uso obligatorio en todas las acciones CRUD.**

#### Iconografía

- `leftIcon` (ReactNode): Renderiza un icono a la izquierda del texto.
- `rightIcon` (ReactNode): Renderiza un icono a la derecha del texto.

#### Estética de Texto

- `isUppercase` (boolean, default: `true`): Controla si el texto se muestra en mayúsculas.
- `tracking` (enum): Controla el espaciado entre letras (`tighter`, `tight`, `normal`, `wide`, `wider`, `widest`).

### Ejemplo de Uso

```tsx
import { Button } from "@/components/ui/Button";
import { PlusIcon } from "@heroicons/react/24/outline";

// Botón de acción principal con carga
<Button
  variant="primary"
  isLoading={isSaving}
  leftIcon={<PlusIcon className="w-4 h-4" />}
  onClick={handleSave}
>
  Guardar Cambios
</Button>

// Botón de icono (Cerrar)
<Button variant="ghost" size="icon" onClick={onClose}>
  <XMarkIcon className="w-5 h-5" />
</Button>
```
