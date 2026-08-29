"use client";

import { useState } from "react";

type HelpSection = {
  id: string;
  title: string;
  body: React.ReactNode;
  highlight?: boolean;
};

const deliveryZones = [
  { zone: "Santa Cruz (ciudad)", carrier: "Yango", payment: "Efectivo, QR o transferencia" },
  { zone: "Santa Cruz (provincias)", carrier: "Flota / bus", payment: "Solo QR o transferencia" },
  {
    zone: "Otros departamentos de Bolivia",
    carrier: "Flota nacional (ej. Trans-Copacabana)",
    payment: "Solo QR o transferencia",
  },
];

const sections: HelpSection[] = [
  {
    id: "reglas-del-negocio",
    title: "Reglas del negocio",
    highlight: true,
    body: (
      <div className="space-y-4">
        <div>
          <h3 className="font-black text-sm uppercase tracking-[0.1em] text-foreground mb-2">
            Zonas de entrega y métodos de pago
          </h3>

          {/* Mobile: stacked cards — a 3-column table is too cramped under 640px */}
          <div className="sm:hidden space-y-2">
            {deliveryZones.map((row) => (
              <div key={row.zone} className="rounded-xl border border-card-border p-3 text-sm">
                <p className="font-black text-foreground">{row.zone}</p>
                <p className="text-muted mt-1">{row.carrier}</p>
                <p className="text-muted">{row.payment}</p>
              </div>
            ))}
          </div>

          <div className="hidden sm:block overflow-x-auto rounded-xl border border-card-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 dark:bg-neutral-900 text-left">
                  <th className="px-4 py-2 font-black uppercase tracking-wide text-xs">Zona</th>
                  <th className="px-4 py-2 font-black uppercase tracking-wide text-xs">
                    Transportista
                  </th>
                  <th className="px-4 py-2 font-black uppercase tracking-wide text-xs">Pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border/60">
                {deliveryZones.map((row) => (
                  <tr key={row.zone}>
                    <td className="px-4 py-2">{row.zone}</td>
                    <td className="px-4 py-2">{row.carrier}</td>
                    <td className="px-4 py-2">{row.payment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-muted text-sm">
          Todos los montos en el panel se manejan en <strong>Bolivianos (BOB)</strong>, sin importar
          la moneda original de una compra o gasto.
        </p>
      </div>
    ),
  },
  {
    id: "ventas",
    title: "Ventas",
    body: (
      <div className="space-y-3 text-sm">
        <p>El flujo para registrar una venta en Ventas → Nueva venta sigue estos pasos:</p>
        <ol className="list-decimal list-inside space-y-1.5 text-muted">
          <li>Agregar productos al carrito y ajustar cantidades.</li>
          <li>Seleccionar un cliente existente o crear uno nuevo (opcional).</li>
          <li>Elegir etiquetas de categorización para la venta.</li>
          <li>Aplicar un descuento o costo de envío (opcional).</li>
          <li>
            Elegir la forma de pago: pago completo con un método, pago dividido entre varios
            métodos, o venta a crédito con un pago inicial.
          </li>
          <li>Finalizar la venta.</li>
        </ol>
        <p className="text-muted">
          Importante: el stock disponible se descuenta <strong>automáticamente</strong> al finalizar
          la venta. No es necesario (ni recomendable) ajustar el inventario a mano después de
          vender.
        </p>
      </div>
    ),
  },
  {
    id: "finanzas",
    title: "Finanzas",
    body: (
      <div className="space-y-3 text-sm">
        <p>
          En Finanzas se administran las cuentas del negocio y sus estados de cuenta (ingresos,
          egresos y saldo por cuenta).
        </p>
        <p className="text-muted">
          Al registrar un gasto o compra en moneda extranjera, el campo de tipo de cambio (USD/EUR →
          BOB) se autocompleta con una sugerencia basada en el tipo de cambio del día, pero siempre
          se puede corregir a mano antes de guardar.
        </p>
      </div>
    ),
  },
  {
    id: "productos",
    title: "Productos, Atributos y Colecciones",
    body: (
      <div className="space-y-3 text-sm">
        <p>Estos tres módulos están conectados:</p>
        <ul className="list-disc list-inside space-y-1.5 text-muted">
          <li>
            <strong>Productos:</strong> el catálogo. Cada producto puede tener varias variantes (por
            ejemplo, talla y color).
          </li>
          <li>
            <strong>Atributos:</strong> los valores reutilizables que arman las variantes de un
            producto, como colores y tallas.
          </li>
          <li>
            <strong>Colecciones:</strong> agrupan productos por temporada de compra (ej.
            &quot;Verano 2026&quot;) y son también donde se registran las órdenes de compra a
            proveedores para reabastecer stock — ver la sección de Inventario.
          </li>
        </ul>
      </div>
    ),
  },
  {
    id: "inventario",
    title: "Inventario",
    body: (
      <div className="space-y-3 text-sm">
        <p>
          El stock de cada variante se actualiza <strong>automáticamente</strong> en dos casos:
          cuando se registra una venta (se descuenta) y cuando se recibe una orden de compra dentro
          de una colección (se incrementa).
        </p>
        <p className="text-muted">
          Desde Inventario también es posible hacer un reabastecimiento manual o un ajuste de stock
          puntual (por ejemplo, para corregir un conteo). Úsalo solo para correcciones — el flujo
          normal de reabastecimiento es a través de una orden de compra en Colecciones.
        </p>
      </div>
    ),
  },
  {
    id: "clientes",
    title: "Clientes",
    body: (
      <p className="text-sm text-muted">
        Registro y búsqueda de clientes, con su historial de compras.
      </p>
    ),
  },
  {
    id: "gastos",
    title: "Gastos",
    body: (
      <p className="text-sm text-muted">
        Registro de gastos del negocio, con estadísticas para ver en qué se está gastando.
      </p>
    ),
  },
  {
    id: "catalogo-pdf",
    title: "Catálogo PDF",
    body: (
      <p className="text-sm text-muted">
        Genera un catálogo en PDF con los productos activos, listo para compartir.
      </p>
    ),
  },
  {
    id: "bot-whatsapp",
    title: "Bot WhatsApp",
    body: (
      <p className="text-sm text-muted">
        Panel de estado del bot de WhatsApp que atiende consultas de clientes automáticamente.
      </p>
    ),
  },
];

function navItemClass(isActive: boolean) {
  return `w-full text-left px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
    isActive
      ? "bg-foreground text-background"
      : "text-muted hover:bg-neutral-100 dark:hover:bg-neutral-900 hover:text-foreground"
  }`;
}

export default function HelpClient() {
  const [activeId, setActiveId] = useState(sections[0].id);
  const activeSection = sections.find((section) => section.id === activeId) ?? sections[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Ayuda</h1>
        <p className="text-muted mt-1">
          Guía básica de cómo funciona el panel y las reglas del negocio.
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-[240px_1fr] lg:items-start lg:gap-6">
        <nav
          aria-label="Índice de ayuda"
          className="mb-6 rounded-xl border border-card-border bg-card p-4 lg:sticky lg:top-6 lg:mb-0"
        >
          <p className="font-black text-xs uppercase tracking-[0.15em] text-muted mb-2 px-3">
            Contenido
          </p>
          <ul className="space-y-1">
            {sections.map((section) => (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(section.id)}
                  aria-current={section.id === activeId ? "true" : undefined}
                  className={navItemClass(section.id === activeId)}
                >
                  {section.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section className="rounded-xl border border-card-border bg-card p-6">
          {activeSection.highlight && (
            <p className="font-black text-xs uppercase tracking-[0.15em] text-muted mb-2">
              Política del negocio
            </p>
          )}
          <h2 className="font-black text-lg text-foreground mb-3">{activeSection.title}</h2>
          {activeSection.body}
        </section>
      </div>
    </div>
  );
}
