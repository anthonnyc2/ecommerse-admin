import { Customer, Sale, SaleItem, SaleWithDetails, Payment } from "../entities/Sale";

export interface ISaleRepository {
  // Sales
  getAllSales(filters?: { startDate?: string; endDate?: string }): Promise<SaleWithDetails[]>;
  getPaginatedSales(options: {
    page: number;
    limit: number;
    status?: string | null;
  }): Promise<{ sales: SaleWithDetails[]; total: number }>;
  getSalesCounts(): Promise<{ total: number; completed: number; cancelled: number }>;
  getSaleById(id: string): Promise<SaleWithDetails | null>;
  getSalesByCustomerId(customerId: string): Promise<SaleWithDetails[]>;
  createSale(
    saleData: Omit<Sale, "id">,
    items: Omit<SaleItem, "id" | "saleId">[],
    initialPayments?: { method: string; amount: number; note?: string | null }[],
  ): Promise<SaleWithDetails>;
  /** Cancels a sale AND removes its financial transactions atomically via a single DB RPC. */
  cancelSaleFull(saleId: string): Promise<boolean>;
  updateSaleCustomer(saleId: string, customerId: string | null): Promise<void>;
  getCustomerBalance(customerId: string): Promise<number>;

  // Payments
  getPaymentsBySaleId(saleId: string): Promise<Payment[]>;
  registerPayment(payment: {
    saleId: string;
    amount: number;
    method: string;
    note?: string | null;
  }): Promise<boolean>;

  // Customers
  getAllCustomers(): Promise<Customer[]>;
  getPaginatedCustomers(options: {
    page: number;
    limit: number;
    search?: string;
    sortBy?: "name" | "recent";
  }): Promise<{ customers: Customer[]; total: number }>;
  getCustomerById(id: string): Promise<Customer | null>;
  createCustomer(customer: Omit<Customer, "id" | "createdAt">): Promise<Customer>;
  updateCustomer(
    id: string,
    customer: Partial<Omit<Customer, "id" | "createdAt">>,
  ): Promise<Customer>;

  // Analytics
  getSalesMetricsByCategory(
    startDate: string,
    endDate: string,
  ): Promise<{ category: string; quantity: number; revenue: number; profit: number }[]>;

  getSalesOverview(
    startDate: string,
    endDate: string,
  ): Promise<{
    transactionCount: number;
    totalDiscounts: number;
    byPaymentMethod: { method: string; count: number; revenue: number }[];
    byTag: { tag: string; count: number; revenue: number }[];
    dailyTrend: { date: string; revenue: number; transactions: number }[];
  }>;
}
