"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { RegisterSale } from "@/core/use-cases/RegisterSale";
import { CurrencyType, Account } from "@/core/domain/entities/Account";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/** Action specific for POS that returns the created customer object */
export async function fastCreateCustomerAction(prevState: unknown, formData: FormData) {
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = (formData.get("email") as string) || null;
  const note = (formData.get("note") as string) || null;

  if (!name?.trim()) return { error: "El nombre es obligatorio." };
  if (!phone?.trim()) return { error: "El teléfono es obligatorio." };

  try {
    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const customer = await repository.createCustomer({
      name: name.trim(),
      phone: phone.trim(),
      email: email,
      note: note,
    });
    return {
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
      },
    };
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }
}

export async function processSaleAction(prevState: unknown, formData: FormData) {
  try {
    const parsedData = parseSaleFormData(formData);
    const { items, payments, isCredit, total, amountPaid, createdAt } = parsedData;

    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const accounts = await financialRepo.getAccounts();

    const lookupAccount = async (method: string) => {
      if (method === "Efectivo") {
        const found = accounts.find((a: Account) => a.name.toLowerCase().includes("efectivo"));
        if (found) return found.id;
      }
      const def = await financialRepo.getDefaultAccount("BOB");
      return def?.id || accounts[0]?.id || "";
    };

    const accountId = await lookupAccount(parsedData.paymentMethod);
    const paymentStatus = getSalePaymentStatus(isCredit, amountPaid, total);

    const useCase = new RegisterSale(repository, inventoryRepo, financialRepo);

    await useCase.execute(
      {
        customerId: parsedData.customerId,
        total,
        discount: parsedData.discount,
        shipping: parsedData.shipping,
        tags: parsedData.tags,
        paymentMethod: parsedData.paymentMethod,
        paymentStatus,
        amountPaid: isCredit ? amountPaid : total,
        note: parsedData.note,
        accountId,
        currency: "BOB",
        shippingAccountId: await lookupAccount("DEFAULT_SHIPPING"),
        createdAt: createdAt || undefined,
      },
      items,
      await Promise.all(
        payments.map(async (p) => ({
          ...p,
          accountId: await lookupAccount(p.method),
          currency: "BOB" as CurrencyType,
        })),
      ),
    );
  } catch (error: unknown) {
    Sentry.captureException(error);
    return {
      error: error instanceof Error ? error.message : "Error desconocido al procesar la venta",
    };
  }

  revalidatePath("/sales");
  revalidatePath("/inventory");
  redirect("/sales");
}

function parseSaleFormData(formData: FormData) {
  const itemsJson = formData.get("items") as string;
  if (!itemsJson) throw new Error("No items provided");
  const items = JSON.parse(itemsJson) as { variantId: string; quantity: number; price: number }[];
  if (items.length === 0) throw new Error("Sale must contain at least one item");

  const paymentsJson = formData.get("payments") as string | null;
  const payments = paymentsJson
    ? (JSON.parse(paymentsJson) as { method: string; amount: number; note?: string | null }[])
    : [];

  const discount = parseFloat((formData.get("discount") as string) || "0");
  const shipping = parseFloat((formData.get("shipping") as string) || "0");
  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

  if (discount > subtotal) {
    throw new Error("El descuento no puede superar el subtotal de los productos.");
  }

  const isCredit = formData.get("isCredit") === "true";
  const amountPaid =
    payments.length > 0
      ? payments.reduce((acc, p) => acc + p.amount, 0)
      : parseFloat((formData.get("amountPaid") as string) || "0");

  return {
    customerId: (formData.get("customerId") as string) || null,
    items,
    payments,
    discount,
    shipping,
    total: subtotal - discount + shipping,
    amountPaid,
    paymentMethod: (formData.get("paymentMethod") as string) || "Otro",
    isCredit,
    note: formData.get("note") as string | null,
    tags: formData.get("tags") ? (JSON.parse(formData.get("tags") as string) as string[]) : [],
    createdAt: formatCreatedAt(formData.get("createdAt") as string | null),
  };
}

function formatCreatedAt(createdAtStr: string | null): string {
  if (createdAtStr && createdAtStr.length === 10) {
    return `${createdAtStr}T12:00:00.000Z`;
  }
  return createdAtStr || new Date().toISOString();
}

function getSalePaymentStatus(
  isCredit: boolean,
  amountPaid: number,
  total: number,
): "PAID" | "PARTIAL" | "PENDING" {
  if (!isCredit) return "PAID";
  if (amountPaid <= 0) return "PENDING";
  if (amountPaid < total) return "PARTIAL";
  return "PAID";
}
