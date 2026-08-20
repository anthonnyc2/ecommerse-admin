import { type SupabaseClient } from "@supabase/supabase-js";
import { formatInTimeZone } from "date-fns-tz";
import { cache } from "react";
import { ISaleRepository } from "@/core/domain/repositories/ISaleRepository";
import { Customer, Sale, SaleItem, SaleWithDetails } from "@/core/domain/entities/Sale";
import { DbCustomer, DbPayment, DbSaleWithRelations } from "./types";
import { PaymentMethod } from "@/lib/sales-constants";
import { MESSAGES } from "@/lib/messages";
import { TIMEZONE } from "@/lib/utils/date";

interface DbSalesMetricRow {
  quantity: number;
  price: number;
  cost_price: number;
  sales: {
    status: string;
    created_at: string;
  };
  product_variants:
    | {
        products:
          | {
              category: string | null;
              categories: { name: string } | null;
            }
          | {
              category: string | null;
              categories: { name: string } | null;
            }[];
      }
    | {
        products:
          | {
              category: string | null;
              categories: { name: string } | null;
            }
          | {
              category: string | null;
              categories: { name: string } | null;
            }[];
      }[];
}

export class SupabaseSaleRepository implements ISaleRepository {
  constructor(private supabase: SupabaseClient) {}

  async getAllSales(filters?: {
    startDate?: string;
    endDate?: string;
  }): Promise<SaleWithDetails[]> {
    const supabase = this.supabase;
    let query = supabase.from("sales").select(`
        *,
        customers (*),
        sale_items (*)
      `);

    if (filters?.startDate) {
      const start =
        filters.startDate.length === 10 ? `${filters.startDate}T00:00:00-04:00` : filters.startDate;
      query = query.gte("created_at", start);
    }
    if (filters?.endDate) {
      const end =
        filters.endDate.length === 10 ? `${filters.endDate}T23:59:59.999-04:00` : filters.endDate;
      query = query.lte("created_at", end);
    }

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as unknown as DbSaleWithRelations[]).map(this.mapSale);
  }

  async getPaginatedSales(options: {
    page: number;
    limit: number;
    status?: string | null;
  }): Promise<{ sales: SaleWithDetails[]; total: number }> {
    const from = (options.page - 1) * options.limit;
    const to = from + options.limit - 1;

    let query = this.supabase.from("sales").select(
      `
        *,
        customers (*),
        sale_items (*)
      `,
      { count: "exact" },
    );

    if (options.status) {
      query = query.eq("status", options.status);
    }

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw new Error(error.message);

    return {
      sales: (data as unknown as DbSaleWithRelations[]).map(this.mapSale),
      total: count || 0,
    };
  }

  async getSalesCounts(): Promise<{ total: number; completed: number; cancelled: number }> {
    const [totalRes, completedRes, cancelledRes] = await Promise.all([
      this.supabase.from("sales").select("*", { count: "exact", head: true }),
      this.supabase
        .from("sales")
        .select("*", { count: "exact", head: true })
        .eq("status", "COMPLETED"),
      this.supabase
        .from("sales")
        .select("*", { count: "exact", head: true })
        .eq("status", "CANCELLED"),
    ]);

    return {
      total: totalRes.count || 0,
      completed: completedRes.count || 0,
      cancelled: cancelledRes.count || 0,
    };
  }

  async getSalesByCustomerId(customerId: string): Promise<SaleWithDetails[]> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("sales")
      .select(
        `
        *,
        customers (*),
        sale_items (*)
      `,
      )
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return (data as unknown as DbSaleWithRelations[]).map(this.mapSale);
  }

  private mapSale(item: DbSaleWithRelations): SaleWithDetails {
    return {
      id: item.id,
      customerId: item.customer_id,
      total: item.total,
      discount: item.discount,
      shipping: item.shipping,
      status: item.status,
      tags: item.tags || [],
      paymentMethod: item.payment_method || "Otro",
      paymentStatus: item.payment_status || "PAID",
      amountPaid: item.amount_paid || 0,
      note: item.note,
      createdAt: item.created_at,
      customer: item.customers
        ? {
            id: item.customers.id,
            name: item.customers.name,
            email: item.customers.email,
            phone: item.customers.phone,
            createdAt: item.customers.created_at,
          }
        : null,
      items: item.sale_items.map((si) => ({
        id: si.id,
        saleId: si.sale_id,
        variantId: si.variant_id,
        quantity: si.quantity,
        price: si.price,
        costPrice: Number(si.cost_price || 0),
        createdAt: si.created_at,
      })),
    };
  }

  getSaleById = cache(async (id: string): Promise<SaleWithDetails | null> => {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("sales")
      .select(
        `
        *,
        customers (*),
        sale_items (*)
      `,
      )
      .eq("id", id)
      .single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    const typedData = data as unknown as DbSaleWithRelations;

    return {
      id: typedData.id,
      customerId: typedData.customer_id,
      total: typedData.total,
      discount: typedData.discount,
      shipping: typedData.shipping,
      status: typedData.status,
      tags: typedData.tags || [],
      paymentMethod: typedData.payment_method || "Otro",
      paymentStatus: typedData.payment_status || "PAID",
      amountPaid: typedData.amount_paid || 0,
      note: typedData.note,
      createdAt: typedData.created_at,
      customer: typedData.customers
        ? {
            id: typedData.customers.id,
            name: typedData.customers.name,
            email: typedData.customers.email,
            phone: typedData.customers.phone,
            createdAt: typedData.customers.created_at,
          }
        : null,
      items: typedData.sale_items.map((si) => ({
        id: si.id,
        saleId: si.sale_id,
        variantId: si.variant_id,
        quantity: si.quantity,
        price: si.price,
        costPrice: Number(si.cost_price || 0),
        createdAt: si.created_at,
      })),
    };
  });

  async createSale(
    saleData: Omit<Sale, "id">,
    items: Omit<SaleItem, "id" | "saleId">[],
    initialPayments?: { method: string; amount: number; note?: string | null }[],
  ): Promise<SaleWithDetails> {
    const supabase = this.supabase;

    const { data: sale, error: saleError } = await supabase
      .from("sales")
      .insert({
        customer_id: saleData.customerId || null,
        total: saleData.total,
        discount: saleData.discount || 0,
        shipping: saleData.shipping || 0,
        tags: saleData.tags || [],
        payment_method: saleData.paymentMethod,
        payment_status: saleData.paymentStatus || "PAID",
        amount_paid: saleData.amountPaid || 0,
        note: saleData.note || null,
        ...(saleData.createdAt ? { created_at: saleData.createdAt } : {}),
      })
      .select()
      .single();

    if (saleError) throw new Error(saleError.message);

    const variantIds = items.map((i) => i.variantId);
    const { data: variantCosts, error: costError } = await supabase
      .from("product_variants")
      .select("id, cost_price_bs")
      .in("id", variantIds);

    if (costError) throw new Error("Failed to fetch variant costs: " + costError.message);

    const costMap = new Map(variantCosts?.map((v) => [v.id, Number(v.cost_price_bs || 0)]) || []);

    const saleItemsToInsert = items.map((item) => ({
      sale_id: sale.id,
      variant_id: item.variantId,
      quantity: item.quantity,
      price: item.price,
      cost_price: costMap.get(item.variantId) || 0,
      ...(saleData.createdAt ? { created_at: saleData.createdAt } : {}),
    }));

    const { error: itemsError } = await supabase.from("sale_items").insert(saleItemsToInsert);

    if (itemsError) {
      await supabase.from("sales").delete().eq("id", sale.id);
      throw new Error("Failed to insert sale items: " + itemsError.message);
    }

    if (initialPayments && initialPayments.length > 0) {
      const paymentsToInsert = initialPayments.map((p) => ({
        sale_id: sale.id,
        amount: p.amount,
        method: p.method,
        note: p.note || null,
        ...(saleData.createdAt ? { date: saleData.createdAt } : {}),
      }));

      const { error: paymentsError } = await supabase.from("payments").insert(paymentsToInsert);

      if (paymentsError) {
        throw new Error(
          "Sale created but failed to register initial payments: " + paymentsError.message,
        );
      }
    }

    const result = await this.getSaleById(sale.id);
    if (!result) throw new Error("Sale created but cannot be retrieved right now");

    return result;
  }

  async getAllCustomers(): Promise<Customer[]> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw new Error(error.message);

    return (data as unknown as DbCustomer[]).map((item) => ({
      id: item.id,
      name: item.name,
      email: item.email,
      phone: item.phone,
      note: item.note,
      createdAt: item.created_at,
    }));
  }

  async getPaginatedCustomers(options: {
    page: number;
    limit: number;
    search?: string;
    sortBy?: "name" | "recent";
  }): Promise<{ customers: Customer[]; total: number }> {
    const from = (options.page - 1) * options.limit;
    const to = from + options.limit - 1;

    let query = this.supabase.from("customers").select("*", { count: "exact" });

    if (options.search) {
      const term = options.search.trim();
      if (term) {
        query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
      }
    }

    if (options.sortBy === "recent") {
      query = query.order("created_at", { ascending: false });
    } else {
      query = query.order("name", { ascending: true });
    }

    const { data, error, count } = await query.range(from, to);

    if (error) throw new Error(error.message);

    return {
      customers: (data as unknown as DbCustomer[]).map((item) => ({
        id: item.id,
        name: item.name,
        email: item.email,
        phone: item.phone,
        note: item.note,
        createdAt: item.created_at,
      })),
      total: count || 0,
    };
  }

  getCustomerById = cache(async (id: string): Promise<Customer | null> => {
    const supabase = this.supabase;
    const { data, error } = await supabase.from("customers").select("*").eq("id", id).single();

    if (error) {
      if (error.code === "PGRST116") return null;
      throw new Error(error.message);
    }

    const item = data as unknown as DbCustomer;
    return {
      id: item.id,
      name: item.name,
      email: item.email,
      phone: item.phone,
      note: item.note,
      createdAt: item.created_at,
    };
  });

  async getCustomerCount(): Promise<number> {
    const { count, error } = await this.supabase
      .from("customers")
      .select("*", { count: "exact", head: true });

    if (error) throw new Error(error.message);
    return count || 0;
  }

  async getRecentSales(limit: number = 5): Promise<SaleWithDetails[]> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("sales")
      .select(
        `
        *,
        customers (*),
        sale_items (*)
      `,
      )
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data as unknown as DbSaleWithRelations[]).map(this.mapSale);
  }

  async cancelSaleFull(saleId: string): Promise<boolean> {
    const { error } = await this.supabase.rpc("cancel_sale_full", {
      p_sale_id: saleId,
    });

    if (error) {
      throw new Error(`Failed to cancel sale: ${error.message}`);
    }

    return true;
  }

  async getPaymentsBySaleId(saleId: string) {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .eq("sale_id", saleId)
      .order("date", { ascending: true });

    if (error) throw error;

    return (data as DbPayment[]).map((item) => ({
      id: item.id,
      saleId: item.sale_id,
      amount: item.amount,
      method: item.method as PaymentMethod,
      date: item.date,
      note: item.note || undefined,
    }));
  }

  async registerPayment(payment: {
    saleId: string;
    amount: number;
    method: string;
    note?: string | null;
  }) {
    const supabase = this.supabase;
    const { error: paymentError } = await supabase.from("payments").insert({
      sale_id: payment.saleId,
      amount: payment.amount,
      method: payment.method,
      note: payment.note || null,
    });

    if (paymentError) throw new Error(paymentError.message);

    const { data: sale, error: saleError } = await supabase
      .from("sales")
      .select("total")
      .eq("id", payment.saleId)
      .single();

    if (saleError) throw new Error(saleError.message);

    const { data: paymentsData, error: paymentsError } = await supabase
      .from("payments")
      .select("amount")
      .eq("sale_id", payment.saleId);

    if (paymentsError) throw new Error(paymentsError.message);

    const newAmountPaid = paymentsData.reduce((sum, p) => sum + Number(p.amount), 0);
    const newStatus = newAmountPaid >= sale.total ? "PAID" : "PARTIAL";

    const { error: updateError } = await supabase
      .from("sales")
      .update({
        amount_paid: newAmountPaid,
        payment_status: newStatus,
      })
      .eq("id", payment.saleId);

    if (updateError) throw new Error(updateError.message);

    return true;
  }

  async createCustomer(customer: Omit<Customer, "id" | "createdAt">): Promise<Customer> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("customers")
      .insert([
        {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          note: customer.note || null,
        },
      ])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new Error(MESSAGES.ERRORS.DUPLICATE_CUSTOMER);
      }
      throw new Error(error.message);
    }

    return {
      id: data.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      note: data.note,
      createdAt: data.created_at,
    };
  }

  async updateCustomer(
    id: string,
    customer: Partial<Omit<Customer, "id" | "createdAt">>,
  ): Promise<Customer> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("customers")
      .update({
        ...(customer.name !== undefined && { name: customer.name }),
        ...(customer.email !== undefined && { email: customer.email }),
        ...(customer.phone !== undefined && { phone: customer.phone }),
        ...(customer.note !== undefined && { note: customer.note }),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new Error(MESSAGES.ERRORS.DUPLICATE_CUSTOMER);
      }
      throw new Error(error.message);
    }

    const item = data as unknown as DbCustomer;
    return {
      id: item.id,
      name: item.name,
      email: item.email,
      phone: item.phone,
      note: item.note,
      createdAt: item.created_at,
    };
  }

  async updateSaleCustomer(saleId: string, customerId: string | null): Promise<void> {
    const supabase = this.supabase;
    const { error } = await supabase
      .from("sales")
      .update({ customer_id: customerId })
      .eq("id", saleId);

    if (error) {
      throw new Error(`Failed to update sale customer: ${error.message}`);
    }
  }

  async getCustomerBalance(customerId: string): Promise<number> {
    const supabase = this.supabase;
    const { data, error } = await supabase
      .from("sales")
      .select("total, amount_paid")
      .eq("customer_id", customerId)
      .neq("status", "CANCELLED");

    if (error) throw new Error(error.message);

    return (data || []).reduce((sum, sale) => {
      const debt = Number(sale.total) - Number(sale.amount_paid || 0);
      return sum + (debt > 0 ? debt : 0);
    }, 0);
  }

  async getSalesMetricsByCategory(
    startDate: string,
    endDate: string,
  ): Promise<{ category: string; quantity: number; revenue: number; profit: number }[]> {
    const supabase = this.supabase;
    const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
    const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

    const { data, error } = await supabase
      .from("sale_items")
      .select(
        `
        quantity,
        price,
        cost_price,
        sales!inner (
          status,
          created_at
        ),
        product_variants (
          products (
            category,
            categories (
              name
            )
          )
        )
      `,
      )
      .eq("sales.status", "COMPLETED")
      .gte("sales.created_at", start)
      .lte("sales.created_at", end);

    if (error) {
      throw new Error(`Failed to fetch sales metrics: ${error.message}`);
    }

    const metricsMap = new Map<string, { quantity: number; revenue: number; profit: number }>();

    for (const row of data as unknown as DbSalesMetricRow[]) {
      const pv = row.product_variants;
      const productObj = Array.isArray(pv) ? pv[0]?.products : pv?.products;
      const firstProduct = Array.isArray(productObj) ? productObj[0] : productObj;

      const categoryName =
        firstProduct?.categories?.name || firstProduct?.category || "Sin Categoría";

      const quantity = Number(row.quantity);
      const revenue = quantity * Number(row.price);
      const cost = quantity * Number(row.cost_price || 0);
      const profit = revenue - cost;

      const existing = metricsMap.get(categoryName) || { quantity: 0, revenue: 0, profit: 0 };
      existing.quantity += quantity;
      existing.revenue += revenue;
      existing.profit += profit;

      metricsMap.set(categoryName, existing);
    }

    return Array.from(metricsMap.entries())
      .map(([category, stats]) => ({
        category,
        quantity: stats.quantity,
        revenue: stats.revenue,
        profit: stats.profit,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }

  async getSalesOverview(
    startDate: string,
    endDate: string,
  ): Promise<{
    transactionCount: number;
    totalDiscounts: number;
    byPaymentMethod: { method: string; count: number; revenue: number }[];
    byTag: { tag: string; count: number; revenue: number }[];
    dailyTrend: { date: string; revenue: number; transactions: number }[];
  }> {
    const start = startDate.length === 10 ? `${startDate}T00:00:00-04:00` : startDate;
    const end = endDate.length === 10 ? `${endDate}T23:59:59.999-04:00` : endDate;

    const { data, error } = await this.supabase
      .from("sales")
      .select("id, total, discount, payment_method, tags, created_at")
      .eq("status", "COMPLETED")
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(`Failed to fetch sales overview: ${error.message}`);

    let transactionCount = 0;
    let totalDiscounts = 0;
    const methodMap = new Map<string, { method: string; count: number; revenue: number }>();
    const tagMap = new Map<string, { tag: string; count: number; revenue: number }>();
    const trendMap = new Map<string, { date: string; revenue: number; transactions: number }>();

    for (const row of data as {
      id: string;
      total: number;
      discount: number | null;
      payment_method: string | null;
      tags: string[] | null;
      created_at: string;
    }[]) {
      transactionCount++;
      totalDiscounts += Number(row.discount || 0);
      const total = Number(row.total);
      const method = row.payment_method || "Otro";

      const m = methodMap.get(method) || { method, count: 0, revenue: 0 };
      m.count++;
      m.revenue += total;
      methodMap.set(method, m);

      for (const tag of row.tags || []) {
        const t = tagMap.get(tag) || { tag, count: 0, revenue: 0 };
        t.count++;
        t.revenue += total;
        tagMap.set(tag, t);
      }

      const dateKey = formatInTimeZone(new Date(row.created_at), TIMEZONE, "yyyy-MM-dd");
      const d = trendMap.get(dateKey) || { date: dateKey, revenue: 0, transactions: 0 };
      d.revenue += total;
      d.transactions++;
      trendMap.set(dateKey, d);
    }

    return {
      transactionCount,
      totalDiscounts,
      byPaymentMethod: Array.from(methodMap.values()).sort((a, b) => b.revenue - a.revenue),
      byTag: Array.from(tagMap.values()).sort((a, b) => b.revenue - a.revenue),
      dailyTrend: Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    };
  }
}
