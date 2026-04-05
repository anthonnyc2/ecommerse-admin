"use server";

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
    const err = error as Error;
    return { error: err.message };
  }
}

export async function processSaleAction(prevState: unknown, formData: FormData) {
  try {
    const customerId = formData.get("customerId") as string | null;
    const itemsJson = formData.get("items") as string;
    const discountStr = formData.get("discount") as string | null;
    const shippingStr = formData.get("shipping") as string | null;
    const tagsJson = formData.get("tags") as string | null;
    const paymentMethod = (formData.get("paymentMethod") as string) || "Otro";
    const isCredit = formData.get("isCredit") === "true";
    const amountPaidStr = formData.get("amountPaid") as string | null;
    const note = formData.get("note") as string | null;
    const createdAtStr = formData.get("createdAt") as string | null;

    let createdAt: string;
    if (createdAtStr && createdAtStr.length === 10) {
      // Configuramos la hora en mediodía UTC para evitar que el ajuste de zona horaria retrase la fecha al día anterior.
      createdAt = `${createdAtStr}T12:00:00.000Z`;
    } else if (createdAtStr) {
      createdAt = createdAtStr;
    } else {
      // Si el usuario no mandó fecha (dejó la de hoy), generamos el timestamp exacto actual en el servidor.
      // Esto evita que Supabase mande null a las columnas con restricciones.
      createdAt = new Date().toISOString();
    }

    if (!itemsJson) throw new Error("No items provided");

    const items = JSON.parse(itemsJson) as { variantId: string; quantity: number; price: number }[];
    const paymentsJson = formData.get("payments") as string | null;
    const payments = paymentsJson
      ? (JSON.parse(paymentsJson) as { method: string; amount: number; note?: string | null }[])
      : [];

    if (items.length === 0) throw new Error("Sale must contain at least one item");

    const discount = discountStr ? parseFloat(discountStr) : 0;
    const shipping = shippingStr ? parseFloat(shippingStr) : 0;
    const tags = tagsJson ? (JSON.parse(tagsJson) as string[]) : [];

    // If we have detailed payments, amountPaid is the sum of them
    const calculatedAmountPaid =
      payments.length > 0
        ? payments.reduce((acc, p) => acc + p.amount, 0)
        : parseFloat(amountPaidStr || "0") || 0;

    const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const total = subtotal - discount + shipping;

    // Determine payment status
    let paymentStatus: "PAID" | "PARTIAL" | "PENDING" = "PAID";
    if (isCredit) {
      if (calculatedAmountPaid <= 0) paymentStatus = "PENDING";
      else if (calculatedAmountPaid < total) paymentStatus = "PARTIAL";
      else paymentStatus = "PAID";
    }

    if (discount > subtotal) {
      throw new Error("El descuento no puede superar el subtotal de los productos.");
    }

    const supabase = await createClient();
    const repository = new SupabaseSaleRepository(supabase);
    const inventoryRepo = new SupabaseInventoryRepository(supabase);
    const financialRepo = new SupabaseFinancialRepository(supabase);
    const accounts = await financialRepo.getAccounts();

    const lookupAccount = async (method: string) => {
      // Si es Efectivo, buscamos específicamente esa cuenta
      if (method === "Efectivo") {
        const found = accounts.find((a: Account) => a.name.toLowerCase().includes("efectivo"));
        if (found) return found.id;
      }

      // Para cualquier otro método (QR, Transferencia, etc) o si no hay Efectivo, usamos la default
      const def = await financialRepo.getDefaultAccount("BOB");
      return def?.id || accounts[0]?.id || "";
    };

    const accountId = await lookupAccount(paymentMethod);

    const useCase = new RegisterSale(repository, inventoryRepo, financialRepo);

    await useCase.execute(
      {
        customerId: customerId || null,
        total,
        discount,
        shipping,
        tags,
        paymentMethod,
        paymentStatus,
        amountPaid: isCredit ? calculatedAmountPaid : total,
        note,
        accountId,
        currency: "BOB",
        shippingAccountId: await lookupAccount("DEFAULT_SHIPPING"),
        createdAt: createdAt || undefined,
      },
      items,
      payments
        ? await Promise.all(
            payments.map(async (p) => ({
              ...p,
              accountId: await lookupAccount(p.method),
              currency: "BOB" as CurrencyType,
            })),
          )
        : [],
    );
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath("/sales");
  revalidatePath("/inventory"); // Inventory gets affected by sales via trigger or repository logic
  redirect("/sales");
}
