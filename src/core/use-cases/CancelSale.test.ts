import { describe, it, expect, vi, beforeEach } from "vitest";
import { CancelSale } from "./CancelSale";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";

describe("CancelSale Use Case", () => {
  let cancelSale: CancelSale;
  let mockSaleRepo: ISaleRepository;
  let mockFinancialRepo: IFinancialRepository;

  beforeEach(() => {
    mockSaleRepo = {
      cancelSale: vi.fn(),
    } as unknown as ISaleRepository;

    mockFinancialRepo = {
      deleteTransactionByReference: vi.fn(),
    } as unknown as IFinancialRepository;

    cancelSale = new CancelSale(mockSaleRepo, mockFinancialRepo);
  });

  it("debería lanzar un error si el saleId está vacío", async () => {
    await expect(cancelSale.execute("")).rejects.toThrow("Sale ID is required");

    // Ningún repositorio debe consultarse
    expect(mockSaleRepo.cancelSale).not.toHaveBeenCalled();
    expect(mockFinancialRepo.deleteTransactionByReference).not.toHaveBeenCalled();
  });

  it("debería cancelar la venta y borrar sus transacciones financieras", async () => {
    const saleId = "sale_1";

    vi.mocked(mockSaleRepo.cancelSale).mockResolvedValue(true);
    vi.mocked(mockFinancialRepo.deleteTransactionByReference).mockResolvedValue(undefined);

    const result = await cancelSale.execute(saleId);

    expect(result).toBe(true);
    // Paso 1: se cancela la venta (y su inventario se restaura internamente)
    expect(mockSaleRepo.cancelSale).toHaveBeenCalledWith(saleId);
    // Paso 2: se limpian las transacciones financieras asociadas
    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledWith("SALE", saleId);
  });

  it("debería propagar el error si cancelSale falla, sin intentar borrar las transacciones", async () => {
    const saleId = "sale_1";

    vi.mocked(mockSaleRepo.cancelSale).mockRejectedValue(new Error("No se pudo cancelar la venta"));

    await expect(cancelSale.execute(saleId)).rejects.toThrow("No se pudo cancelar la venta");

    // cancelSale falló, así que las transacciones financieras NO deben tocarse
    expect(mockSaleRepo.cancelSale).toHaveBeenCalledTimes(1);
    expect(mockFinancialRepo.deleteTransactionByReference).not.toHaveBeenCalled();
  });

  it("debería propagar el error si falla al borrar las transacciones, aunque la venta ya fue cancelada", async () => {
    // Este test documenta una inconsistencia potencial:
    // la venta queda cancelada en BD pero sus transacciones financieras permanecen.
    const saleId = "sale_1";

    vi.mocked(mockSaleRepo.cancelSale).mockResolvedValue(true);
    vi.mocked(mockFinancialRepo.deleteTransactionByReference).mockRejectedValue(
      new Error("Error al limpiar transacciones"),
    );

    await expect(cancelSale.execute(saleId)).rejects.toThrow("Error al limpiar transacciones");

    // La venta sí fue cancelada en BD
    expect(mockSaleRepo.cancelSale).toHaveBeenCalledTimes(1);
    // deleteTransactionByReference se intentó pero falló
    expect(mockFinancialRepo.deleteTransactionByReference).toHaveBeenCalledTimes(1);
  });
});
