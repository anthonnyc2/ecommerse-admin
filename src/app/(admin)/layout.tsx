import AdminSidebar from "./AdminSidebar";
import { createClient } from "@/infrastructure/supabase/server";
import { getCurrentRole } from "@/lib/auth/role";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const role = await getCurrentRole(supabase);

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <AdminSidebar role={role} />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-background">
        {/* Spacer so content doesn't hide under the fixed mobile header */}
        <div className="md:hidden h-16 shrink-0 print:hidden" />

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">{children}</div>
      </main>
    </div>
  );
}
