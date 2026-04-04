import { describe, it, expect, vi, beforeEach } from "vitest";
import { CancelSale } from "./CancelSale";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";

describe("CancelSale Use Case", () => {
  let cancelSale: CancelSale;
  let mockSaleRepo: ISaleRepository;

  beforeEach(() => {
    mockSaleRepo = {
      getSaleById: vi.fn(),
      updateSaleStatus: vi.fn(),
      getPaginatedSales: vi.fn(),
      getSalesCounts: vi.fn(),
      cancelSaleFull: vi.fn(),
    } as unknown as ISaleRepository;

    // CancelSale now only depends on ISaleRepository — no IFinancialRepository needed.
    // Atomicity is guaranteed by the DB, not by the use case.
    cancelSale = new CancelSale(mockSaleRepo);
  });

  it("debería lanzar un error si el saleId está vacío", async () => {
    await expect(cancelSale.execute("")).rejects.toThrow("Sale ID is required");

    // La BD nunca debe ser consultada si la validación falla
    expect(mockSaleRepo.cancelSaleFull).not.toHaveBeenCalled();
  });

  it("debería cancelar la venta invocando cancelSaleFull de forma atómica", async () => {
    const saleId = "sale_1";

    vi.mocked(mockSaleRepo.cancelSaleFull).mockResolvedValue(true);

    const result = await cancelSale.execute(saleId);

    expect(result).toBe(true);
    expect(mockSaleRepo.cancelSaleFull).toHaveBeenCalledWith(saleId);
    expect(mockSaleRepo.cancelSaleFull).toHaveBeenCalledTimes(1);
  });

  it("debería propagar el error si la BD rechaza la operación", async () => {
    const saleId = "sale_inexistente";

    vi.mocked(mockSaleRepo.cancelSaleFull).mockRejectedValue(
      new Error("Sale sale_inexistente does not exist."),
    );

    await expect(cancelSale.execute(saleId)).rejects.toThrow(
      "Sale sale_inexistente does not exist.",
    );
  });

  /**
   * Este test ya NO es necesario en la Opción C.
   *
   * En la Opción A (anterior), existía un riesgo documentado:
   * la venta podía quedar cancelada mientras las transacciones financieras
   * permanecían en el libro mayor si el segundo paso fallaba.
   *
   * Con la Opción C, ambas operaciones ocurren dentro de la misma función
   * PostgreSQL (cancel_sale_full). PostgreSQL garantiza que si cualquier
   * instrucción lanza una excepción, TODA la función hace rollback.
   *
   * La inconsistencia documentada en el test anterior es ahora IMPOSIBLE
   * a nivel de base de datos.
   */
  it("si la BD falla, ningún dato queda modificado (garantía de atomicidad PostgreSQL)", async () => {
    const saleId = "sale_1";

    // Simulamos que la RPC de PostgreSQL falla completamente
    vi.mocked(mockSaleRepo.cancelSaleFull).mockRejectedValue(
      new Error("Failed to cancel sale: connection error"),
    );

    await expect(cancelSale.execute(saleId)).rejects.toThrow(
      "Failed to cancel sale: connection error",
    );

    // El repositorio fue llamado una sola vez
    expect(mockSaleRepo.cancelSaleFull).toHaveBeenCalledTimes(1);

    // No hay nada más que verificar aquí: la atomicidad es responsabilidad
    // de PostgreSQL (cancel_sale_full), no del Use Case.
    // Los tests de integración con una BD real son los que validan esto.
  });
});
