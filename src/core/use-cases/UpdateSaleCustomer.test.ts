import { describe, it, expect, vi, beforeEach } from "vitest";
import { UpdateSaleCustomer } from "./UpdateSaleCustomer";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { SaleWithDetails } from "../domain/entities/Sale";

describe("UpdateSaleCustomer Use Case", () => {
  let updateSaleCustomer: UpdateSaleCustomer;
  let mockSaleRepo: ISaleRepository;

  beforeEach(() => {
    mockSaleRepo = {
      getSaleById: vi.fn(),
      updateSaleCustomer: vi.fn(),
      getPaginatedSales: vi.fn(),
      getSalesCounts: vi.fn(),
    } as unknown as ISaleRepository;

    updateSaleCustomer = new UpdateSaleCustomer(mockSaleRepo);
  });

  it("debería lanzar un error si el saleId está vacío", async () => {
    await expect(updateSaleCustomer.execute("", "customer_1")).rejects.toThrow(
      "Sale ID is required",
    );

    expect(mockSaleRepo.getSaleById).not.toHaveBeenCalled();
    expect(mockSaleRepo.updateSaleCustomer).not.toHaveBeenCalled();
  });

  it("debería lanzar un error si la venta no se encuentra", async () => {
    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(null);

    await expect(updateSaleCustomer.execute("sale_1", "customer_1")).rejects.toThrow(
      "Sale not found",
    );

    expect(mockSaleRepo.getSaleById).toHaveBeenCalledWith("sale_1");
    expect(mockSaleRepo.updateSaleCustomer).not.toHaveBeenCalled();
  });

  it("debería actualizar el cliente de la venta correctamente", async () => {
    const saleId = "sale_1";
    const customerId = "customer_1";
    const mockSale: SaleWithDetails = {
      id: saleId,
      total: 100,
      amountPaid: 100,
      tags: [],
      currency: "BOB",
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      items: [],
    };

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.updateSaleCustomer).mockResolvedValue(undefined);

    await updateSaleCustomer.execute(saleId, customerId);

    expect(mockSaleRepo.getSaleById).toHaveBeenCalledWith(saleId);
    expect(mockSaleRepo.updateSaleCustomer).toHaveBeenCalledWith(saleId, customerId);
  });

  it("debería permitir desasignar un cliente (ponerlo en null)", async () => {
    const saleId = "sale_1";
    const customerId = null;
    const mockSale: SaleWithDetails = {
      id: saleId,
      total: 100,
      amountPaid: 100,
      tags: [],
      currency: "BOB",
      paymentMethod: "Efectivo",
      paymentStatus: "PAID",
      items: [],
    };

    vi.mocked(mockSaleRepo.getSaleById).mockResolvedValue(mockSale);
    vi.mocked(mockSaleRepo.updateSaleCustomer).mockResolvedValue(undefined);

    await updateSaleCustomer.execute(saleId, customerId);

    expect(mockSaleRepo.getSaleById).toHaveBeenCalledWith(saleId);
    expect(mockSaleRepo.updateSaleCustomer).toHaveBeenCalledWith(saleId, null);
  });
});
