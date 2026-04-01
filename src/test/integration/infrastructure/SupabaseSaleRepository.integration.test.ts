import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseSaleRepository } from "../../../infrastructure/supabase/SupabaseSaleRepository";
import { Customer } from "@/core/domain/entities/Sale";
import { MESSAGES } from "@/lib/messages";

/**
 * TEST DE INTEGRACIÓN: Registro de Clientes
 *
 * ¿Qué está pasando aquí?
 * A diferencia de los Unit Tests, aquí NO usamos mocks (simulaciones).
 * Conectamos con el Supabase real que corre en tu máquina (localhost:54321).
 */
describe("SupabaseSaleRepository (Integración)", () => {
  let repository: SupabaseSaleRepository;
  let supabase: ReturnType<typeof createClient>;
  // --- PASO 1: PREPARACIÓN ---
  // Definimos los datos de un cliente que no existe en el seed.sql
  const newCustomer = {
    name: "Maria Integración",
    phone: "77009988",
    email: "maria@test.com",
    note: "Cliente creado durante test de integración",
  };

  // beforeAll se ejecuta UNA VEZ antes de todos los tests de este archivo.
  beforeAll(() => {
    // 1. Inicializamos el cliente real de Supabase usando las variables de .env.test
    // Vitest carga automáticamente .env.test si NODE_ENV=test
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, // Usamos SERVICE_ROLE para tener permisos totales en los tests
    );

    // 2. Creamos una instancia del repositorio REAL pasando el cliente REAL
    repository = new SupabaseSaleRepository(supabase);
  });

  it("debería insertar un nuevo cliente en la base de datos real", async () => {
    // --- PASO 2: EJECUCIÓN ---
    // Llamamos al método que queremos probar
    const result = await repository.createCustomer(newCustomer);

    // --- PASO 3: VERIFICACIÓN (ASSERT) ---
    // Verificamos que el objeto devuelto por el repositorio tenga lo esperado
    expect(result.id).toBeDefined();
    expect(result.name).toBe(newCustomer.name);
    expect(result.phone).toBe(newCustomer.phone);

    // --- PASO 4: DOBLE VERIFICACIÓN (A NIVEL DE BD) ---
    // Esta es la "magia" del test de integración.
    // Consultamos la tabla directamente para ver si el dato REALMENTE está ahí.
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("id", result.id)
      .single();

    expect(error).toBeNull();
    expect(data).not.toBeNull();
    // Usamos un tipo específico para evitar el error de 'any' de ESLint
    const dbCustomer = data as unknown as { name: string; phone: string };
    expect(dbCustomer.name).toBe(newCustomer.name);
    expect(dbCustomer.phone).toBe(newCustomer.phone);
  });

  it("debería fallar si intentamos registrar un teléfono duplicado", async () => {
    // Este test prueba que nuestras validaciones en el repositorio
    // y los errores de PostgreSQL (UNIQUE constraint) funcionen juntos.

    const duplicateCustomer = {
      name: "Otro Nombre",
      phone: newCustomer.phone, // Mismo teléfono que el anterior
    };

    // Esperamos que el repositorio capture el error "23505" de Postgres
    // y lo convierta en nuestro mensaje amigable.
    await expect(repository.createCustomer(duplicateCustomer)).rejects.toThrow(
      MESSAGES.ERRORS.DUPLICATE_CUSTOMER,
    );
  });

  it("debería fallar si intentamos registrar un email duplicado", async () => {
    // Este test prueba que nuestras validaciones en el repositorio
    // y los errores de PostgreSQL (UNIQUE constraint) funcionen juntos.

    const duplicateCustomer = {
      name: "Otro Nombre",
      phone: "",
      email: newCustomer.email, // Mismo email que el anterior
    };

    // Esperamos que el repositorio capture el error "23505" de Postgres
    // y lo convierta en nuestro mensaje amigable.
    await expect(repository.createCustomer(duplicateCustomer)).rejects.toThrow(
      MESSAGES.ERRORS.DUPLICATE_CUSTOMER,
    );
  });

  it("debería fallar si faltan campos obligatorios (ej: nombre)", async () => {
    // En este test, forzamos un error de base de datos (NOT NULL violation)
    // Usamos 'as unknown as Omit<...>' para simular el envío de datos incompletos.
    const incompleteCustomer = {
      phone: "99887766",
    } as unknown as Omit<Customer, "id" | "createdAt">;

    // Esperamos que falle con el mensaje directo de la base de datos
    await expect(repository.createCustomer(incompleteCustomer)).rejects.toThrow();
  });

  it("debería fallar si falta el teléfono (campo obligatorio)", async () => {
    const incompleteCustomer = {
      name: "Juan Sin Telefono",
    } as unknown as Omit<Customer, "id" | "createdAt">;

    await expect(repository.createCustomer(incompleteCustomer)).rejects.toThrow();
  });

  describe("updateSaleCustomer", () => {
    // Usamos IDs que ya existen en el seed.sql
    const saleId = "e5ecdb16-a2c2-4f11-8df2-96833095fd21";
    const customerB = "af4592a3-6850-4bcd-a3f7-bb720af2edd3";

    it("puedo cambiar el cliente de una venta existente", async () => {
      // 1. Ejecutar cambio
      await repository.updateSaleCustomer(saleId, customerB);

      // 2. Verificar vía Supabase directa
      const { data } = await supabase.from("sales").select("customer_id").eq("id", saleId).single();
      const dbSale = data as unknown as { customer_id: string | null };
      expect(dbSale.customer_id).toBe(customerB);
    });

    it("puedo desasignar un cliente de una venta (null)", async () => {
      // 1. Ejecutar desasignación
      await repository.updateSaleCustomer(saleId, null);

      // 2. Verificar
      const { data } = await supabase.from("sales").select("customer_id").eq("id", saleId).single();
      const dbSale = data as unknown as { customer_id: string | null };
      expect(dbSale.customer_id).toBeNull();
    });

    it("falla si intento asignar un cliente que no existe (Integridad Referencial)", async () => {
      const nonExistentCustomerId = "00000000-0000-0000-0000-000000000000";

      // 1. Intentamos actualizar con un ID fantasma
      // 2. Esperamos que la base de datos (Postgres) lance el error
      await expect(repository.updateSaleCustomer(saleId, nonExistentCustomerId)).rejects.toThrow();
    });
  });
});
