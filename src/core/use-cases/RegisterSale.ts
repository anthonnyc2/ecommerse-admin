import { ISaleRepository } from "../domain/repositories/ISaleRepository";
import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";
import { IFinancialRepository } from "../domain/repositories/IFinancialRepository";
import { CurrencyType } from "../domain/entities/Account";
import { SaleWithDetails } from "../domain/entities/Sale";

export interface RegisterSaleInput {
  customerId?: string | null;
  total: number;
  discount?: number;
  shipping?: number;
  tags: string[];
  paymentMethod: string;
  paymentStatus: "PAID" | "PARTIAL" | "PENDING";
  amountPaid: number;
  note?: string | null;
  // NEW: To attribute the default payment to an account
  accountId: string;
  currency: CurrencyType;
  shippingAccountId?: string; // NEW: Account to charge shipping expense
  createdAt?: string; // NEW: Date of the sale
}

export class RegisterSale {
  constructor(
    private saleRepository: ISaleRepository,
    private inventoryRepository: IInventoryRepository,
    private financialRepository: IFinancialRepository,
  ) {}

  async execute(
    saleData: RegisterSaleInput,
    items: { variantId: string; quantity: number; price: number }[],
    payments?: {
      method: string;
      amount: number;
      note?: string | null;
      accountId: string;
      currency: CurrencyType;
    }[],
  ) {
    this.validateInput(saleData, items);
    await this.verifyStock(items);

    const initialPayments = this.prepareInitialPayments(saleData, payments);
    let sale: SaleWithDetails | null = null;

    try {
      sale = await this.saleRepository.createSale(
        {
          ...saleData,
          items: items.map((i) => ({ ...i, id: "", saleId: "", costPrice: 0 })),
        },
        items.map((i) => ({ ...i, costPrice: 0 })),
        initialPayments,
      );

      await this.registerTransactions(sale, saleData, initialPayments);

      return sale;
    } catch (error) {
      await this.handleRollback(sale);
      throw error;
    }
  }

  private validateInput(saleData: RegisterSaleInput, items: { quantity: number; price: number }[]) {
    if (items.length === 0) throw new Error("A sale must contain at least one item");
    if (saleData.total < 0) throw new Error("Total cannot be negative");
    if ((saleData.discount || 0) < 0) throw new Error("Discount cannot be negative");
    if ((saleData.shipping || 0) < 0) throw new Error("Shipping cannot be negative");

    const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    if ((saleData.discount || 0) > subtotal) {
      throw new Error("El descuento no puede ser mayor al subtotal de los artículos");
    }

    for (const item of items) {
      if (item.quantity <= 0) throw new Error("Quantity must be greater than zero");
      if (item.price < 0) throw new Error("Price cannot be negative");
    }
  }

  private async verifyStock(items: { variantId: string; quantity: number }[]) {
    const stocks = await Promise.all(
      items.map(async (item) => {
        const stockItem = await this.inventoryRepository.getStockByVariant(item.variantId);
        return { variantId: item.variantId, available: stockItem ? stockItem.stock : 0, requested: item.quantity };
      }),
    );
    const shortfalls = stocks.filter((s) => s.available < s.requested);
    if (shortfalls.length > 0) {
      const detail = shortfalls.map((s) => `${s.variantId} (asked ${s.requested}, available ${s.available})`).join(", ");
      throw new Error(`Stock insuficiente para: ${detail}`);
    }
  }

  private prepareInitialPayments(
    saleData: RegisterSaleInput,
    payments?: {
      method: string;
      amount: number;
      note?: string | null;
      accountId: string;
      currency: CurrencyType;
    }[],
  ): {
    method: string;
    amount: number;
    note?: string | null;
    accountId: string;
    currency: CurrencyType;
  }[] {
    if (payments && payments.length > 0) return payments;
    if (saleData.amountPaid > 0) {
      if (!saleData.accountId || !saleData.currency) {
        throw new Error("Se requiere accountId y currency para registrar el pago inicial.");
      }
      return [
        {
          method: saleData.paymentMethod,
          amount: saleData.amountPaid,
          note: saleData.amountPaid >= saleData.total ? "Pago completo" : "Abono inicial",
          accountId: saleData.accountId,
          currency: saleData.currency,
        },
      ];
    }
    return [];
  }

  private isBackdatedSale(dateStr?: string): boolean {
    if (!dateStr) return false;
    const saleDate = new Date(dateStr);
    const now = new Date();
    const oneHourMs = 3600000;
    return now.getTime() - saleDate.getTime() > oneHourMs;
  }

  private async registerTransactions(
    sale: SaleWithDetails,
    saleData: RegisterSaleInput,
    payments: {
      method: string;
      amount: number;
      note?: string | null;
      accountId: string;
      currency: CurrencyType;
    }[],
  ) {
    const isBackdated = this.isBackdatedSale(saleData.createdAt);
    const transactionDate = isBackdated ? saleData.createdAt : undefined;

    for (const payment of payments) {
      if (payment.amount > 0) {
        await this.financialRepository.createTransaction({
          accountId: payment.accountId,
          type: "INCOME",
          amount: payment.amount,
          currency: payment.currency,
          referenceType: "SALE",
          referenceId: sale.id,
          description: `Cobro inicial de Venta (Método: ${payment.method})`,
          createdAt: transactionDate,
        });
      }
    }

    if (saleData.shipping && saleData.shipping > 0 && saleData.shippingAccountId) {
      await this.financialRepository.createTransaction({
        accountId: saleData.shippingAccountId,
        type: "EXPENSE",
        amount: saleData.shipping,
        currency: saleData.currency || "BOB",
        referenceType: "SALE",
        referenceId: sale.id,
        description: `Pago Delivery (Venta #${sale.id})`,
        createdAt: transactionDate,
      });
    }
  }

  private async handleRollback(sale: SaleWithDetails | null) {
    if (!sale?.id) return;
    try {
      await this.saleRepository.cancelSaleFull(sale.id);
    } catch (rollbackError) {
      console.error("Critical: Rollback failed for sale", sale.id, rollbackError);
      throw rollbackError instanceof Error
        ? rollbackError
        : new Error(String(rollbackError));
    }
  }
}
