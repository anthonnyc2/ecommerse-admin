import { ISaleRepository } from "../domain/repositories/ISaleRepository";

/**
 * CancelSale Use Case — Opción C (Atomicidad Real)
 *
 * Delega toda la lógica a la función PostgreSQL `cancel_sale_full`, que:
 *   1. Cancela la venta y restaura el stock de inventario.
 *   2. Borra las transacciones financieras asociadas.
 *
 * Al ejecutarse dentro de una única función plpgsql, PostgreSQL garantiza
 * atomicidad implícita: si cualquier paso falla, NADA queda modificado.
 *
 * El use case ya no necesita coordinar dos repositorios; la Base de Datos
 * es la única fuente de verdad y consistencia.
 */
export class CancelSale {
  constructor(private saleRepository: ISaleRepository) {}

  async execute(saleId: string): Promise<boolean> {
    if (!saleId) throw new Error("Sale ID is required");
    return this.saleRepository.cancelSaleFull(saleId);
  }
}
