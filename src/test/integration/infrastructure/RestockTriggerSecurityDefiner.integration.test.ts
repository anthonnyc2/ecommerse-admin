import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";

// Regression guard for the RLS bug where receiving a purchase order as the
// authenticated role failed with:
//   "new row violates row-level security policy for table 'inventory_lots'".
//
// Root cause: the BEFORE UPDATE trigger process_purchase_order_restock()
// inserts into public.inventory_lots, but inventory_lots has RLS enabled
// with only a SELECT policy for `authenticated`. The fix is to mark the
// trigger function SECURITY DEFINER so it runs as the function owner
// (postgres) and bypasses the SELECT-only RLS.
//
// This test asserts the SECURITY DEFINER flag is still set on the function.
// Without the migration, prosecdef is FALSE and the test fails. With the
// migration, prosecdef is TRUE.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

describe("process_purchase_order_restock() trigger function", () => {
  it("is declared SECURITY DEFINER so the inner INSERT into inventory_lots bypasses RLS for authenticated callers", async () => {
    const { data, error } = await supabase.rpc("is_function_security_definer", {
      p_schema: "public",
      p_name: "process_purchase_order_restock",
    });

    expect(error).toBeNull();
    expect(data).toBe(true);
  });
});