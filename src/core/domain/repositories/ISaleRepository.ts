import { Customer, Sale, SaleWithDetails } from "../entities/Sale";

export interface ISaleRepository {
  // Sales
  getAllSales(): Promise<SaleWithDetails[]>;
  getSaleById(id: string): Promise<SaleWithDetails | null>;
  createSale(saleData: Omit<Sale, 'id' | 'createdAt'>, items: Omit<SaleItem, 'id' | 'saleId' | 'createdAt'>[]): Promise<SaleWithDetails>;
  cancelSale(saleId: string): Promise<boolean>;
  
  // Customers
  getAllCustomers(): Promise<Customer[]>;
  getCustomerById(id: string): Promise<Customer | null>;
  createCustomer(customer: Omit<Customer, 'id' | 'createdAt'>): Promise<Customer>;
  updateCustomer(id: string, customer: Partial<Omit<Customer, 'id' | 'createdAt'>>): Promise<Customer>;
}

// Re-using SaleItem from entities in the parameter above but we need to import it here
import { SaleItem } from "../entities/Sale";
