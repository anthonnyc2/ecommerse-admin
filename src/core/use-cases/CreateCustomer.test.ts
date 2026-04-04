import { describe, it, expect, vi, beforeEach } from "vitest";
import { CreateCustomer } from "./CreateCustomer";
import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { Customer } from "../domain/entities/Sale";

describe("CreateCustomer Use Case", () => {
  let createCustomer: CreateCustomer;
  let mockSaleRepo: ISaleRepository;

  beforeEach(() => {
    mockSaleRepo = {
      getAllCustomers: vi.fn(),
      createCustomer: vi.fn(),
      getPaginatedSales: vi.fn(),
      getSalesCounts: vi.fn(),
    } as unknown as ISaleRepository;

    createCustomer = new CreateCustomer(mockSaleRepo);
  });

  it("should throw an error if customer name is missing", async () => {
    await expect(createCustomer.execute({ name: "", phone: "123" })).rejects.toThrow(
      "Customer name is required",
    );
  });

  it("should throw an error if phone is missing", async () => {
    await expect(createCustomer.execute({ name: "John Doe", phone: "" })).rejects.toThrow(
      "El número de teléfono es obligatorio.",
    );
  });

  it("should create customer successfully", async () => {
    const customerData = { name: "John Doe", phone: "123456789" };
    const mockCreatedCustomer: Customer = {
      id: "c_1",
      ...customerData,
      createdAt: new Date().toISOString(),
    };

    vi.mocked(mockSaleRepo.createCustomer).mockResolvedValue(mockCreatedCustomer);

    const result = await createCustomer.execute(customerData);

    expect(result).toEqual(mockCreatedCustomer);
    expect(mockSaleRepo.createCustomer).toHaveBeenCalledWith(customerData);
  });
});
