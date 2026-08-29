"use client";

import { useActionState, useState } from "react";
import { PlusIcon, UserCircleIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatDate } from "@/lib/utils/date";
import type { AdminUser } from "@/core/domain/repositories/IUserRepository";
import { createUserAction, updateUserRoleAction } from "./actions";

const SELECT_CLASS =
  "rounded-xl border border-card-border bg-card px-3 py-2 text-foreground text-sm font-medium focus:ring-2 focus:ring-foreground focus:border-foreground outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed";

interface UsersClientProps {
  users: AdminUser[];
  currentUserId: string | null;
}

function UserRow({ user, isSelf }: { user: AdminUser; isSelf: boolean }) {
  const [state, formAction, pending] = useActionState(
    updateUserRoleAction,
    null as { success?: boolean; error?: string } | null,
  );

  return (
    <tr className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors">
      <td className="px-5 py-4">
        <div className="flex items-center gap-2">
          <UserCircleIcon className="h-5 w-5 text-muted shrink-0" />
          <span className="font-bold text-foreground text-sm">{user.email}</span>
          {isSelf && (
            <span className="text-[10px] font-black uppercase text-muted tracking-widest">
              (tú)
            </span>
          )}
        </div>
      </td>
      <td className="px-5 py-4 text-sm text-muted">{formatDate(user.createdAt)}</td>
      <td className="px-5 py-4">
        <form action={formAction} className="flex items-center gap-2">
          <input type="hidden" name="userId" value={user.id} />
          <select
            name="role"
            defaultValue={user.role}
            disabled={isSelf || pending}
            className={SELECT_CLASS}
            aria-label={`Rol de ${user.email}`}
          >
            <option value="admin">Admin</option>
            <option value="employee">Employee</option>
          </select>
          {!isSelf && (
            <Button type="submit" variant="secondary" size="sm" disabled={pending}>
              {pending ? "Guardando…" : "Guardar"}
            </Button>
          )}
        </form>
        {state?.error && (
          <p className="mt-1.5 text-[10px] font-bold text-red-500 uppercase tracking-widest">
            {state.error}
          </p>
        )}
        {state?.success && (
          <p className="mt-1.5 text-[10px] font-bold text-green-600 uppercase tracking-widest">
            ✓ Rol actualizado
          </p>
        )}
      </td>
    </tr>
  );
}

function CreateUserForm({ onClose }: { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(
    createUserAction,
    null as { success?: boolean; error?: string } | null,
  );

  if (state?.success) {
    onClose();
  }

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-card-border p-6 space-y-4 bg-card shadow-xl animate-in zoom-in-95 duration-200"
    >
      {state?.error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3 text-[11px] text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50">
          {state.error}
        </div>
      )}

      <Input label="Email *" type="email" name="email" id="new-user-email" required />
      <Input
        label="Contraseña temporal *"
        type="text"
        name="password"
        id="new-user-password"
        required
        minLength={8}
        description="Mínimo 8 caracteres. Comunícasela al empleado por fuera de la app."
      />

      <div>
        <label
          htmlFor="new-user-role"
          className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
        >
          Rol *
        </label>
        <select
          id="new-user-role"
          name="role"
          defaultValue="employee"
          className={`${SELECT_CLASS} w-full`}
        >
          <option value="employee">Employee</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Creando…" : "Crear usuario"}
        </Button>
      </div>
    </form>
  );
}

export default function UsersClient({ users, currentUserId }: UsersClientProps) {
  const [isCreating, setIsCreating] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Usuarios</h1>
          <p className="mt-1 text-sm text-muted">
            Crea empleados y administra sus roles de acceso al panel.
          </p>
        </div>
        {!isCreating && (
          <Button
            className="mt-4 sm:mt-0"
            leftIcon={<PlusIcon className="h-5 w-5" />}
            onClick={() => setIsCreating(true)}
          >
            Nuevo Usuario
          </Button>
        )}
      </div>

      {isCreating && <CreateUserForm onClose={() => setIsCreating(false)} />}

      <div className="bg-card rounded-2xl border border-card-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-neutral-50 dark:bg-neutral-900/50 text-[10px] font-black uppercase tracking-widest text-muted">
                <th className="px-5 py-4">Usuario</th>
                <th className="px-5 py-4">Creado</th>
                <th className="px-5 py-4">Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/50">
              {users.map((user) => (
                <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-sm text-neutral-500">
                    No hay usuarios registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
