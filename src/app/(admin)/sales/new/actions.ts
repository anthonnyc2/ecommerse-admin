'use server';

import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { RegisterSale } from "@/core/use-cases/RegisterSale";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/** Action specific for POS that returns the created customer object */
export async function fastCreateCustomerAction(
  prevState: unknown,
  formData: FormData,
) {
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = (formData.get("email") as string) || null;
  const note = (formData.get("note") as string) || null;

  if (!name?.trim()) return { error: "El nombre es obligatorio." };
  if (!phone?.trim()) return { error: "El teléfono es obligatorio." };

  try {
    const repository = new SupabaseSaleRepository();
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

export async function processSaleAction(
  prevState: unknown,
  formData: FormData,
) {
  try {
    const customerId = formData.get('customerId') as string | null;
    const itemsJson = formData.get('items') as string;
    const discountStr = formData.get('discount') as string | null;
    const shippingStr = formData.get('shipping') as string | null;
    const tagsJson = formData.get('tags') as string | null;
    const paymentMethod = formData.get('paymentMethod') as string || 'Otro';
    const isCredit = formData.get('isCredit') === 'true';
    const amountPaidStr = formData.get('amountPaid') as string | null;
    const note = formData.get('note') as string | null;
    
    if (!itemsJson) throw new Error('No items provided');
    
    const items = JSON.parse(itemsJson) as { variantId: string, quantity: number, price: number }[];
    
    if (items.length === 0) throw new Error('Sale must contain at least one item');

    const discount = discountStr ? parseFloat(discountStr) : 0;
    const shipping = shippingStr ? parseFloat(shippingStr) : 0;
    const tags = tagsJson ? JSON.parse(tagsJson) as string[] : [];
    const amountPaid = parseFloat(amountPaidStr || '0') || 0;
    
    const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const total = subtotal - discount + shipping;

    // Determine payment status
    let paymentStatus: 'PAID' | 'PARTIAL' | 'PENDING' = 'PAID';
    if (isCredit) {
      if (amountPaid <= 0) paymentStatus = 'PENDING';
      else if (amountPaid < total) paymentStatus = 'PARTIAL';
      else paymentStatus = 'PAID';
    }
    
    if (discount > subtotal) {
      throw new Error('El descuento no puede superar el subtotal de los productos.');
    }

    const repository = new SupabaseSaleRepository();
    const inventoryRepo = new SupabaseInventoryRepository();
    const useCase = new RegisterSale(repository, inventoryRepo);

    await useCase.execute(
      { 
        customerId: customerId || null, 
        total, 
        discount, 
        shipping, 
        tags, 
        paymentMethod, 
        paymentStatus,
        amountPaid: isCredit ? amountPaid : total,
        note 
      }, 
      items
    );

  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath('/sales');
  revalidatePath('/inventory'); // Inventory gets affected by sales via trigger or repository logic
  redirect('/sales');
}
