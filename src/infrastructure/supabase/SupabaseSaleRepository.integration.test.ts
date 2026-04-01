import { describe, it, expect, beforeAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseSaleRepository } from "./SupabaseSaleRepository";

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
    // --- PASO 1: PREPARACIÓN ---
    // Definimos los datos de un cliente que no existe en el seed.sql
    const newCustomer = {
      name: "Maria Integración",
      phone: "77009988",
      email: "maria@test.com",
      note: "Cliente creado durante test de integración",
    };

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
      phone: "77009988", // Mismo teléfono que el anterior
    };

    // Esperamos que el repositorio capture el error "23505" de Postgres
    // y lo convierta en nuestro mensaje amigable.
    await expect(repository.createCustomer(duplicateCustomer)).rejects.toThrow(
      "Ya existe un cliente con este número de teléfono.",
    );
  });
});
