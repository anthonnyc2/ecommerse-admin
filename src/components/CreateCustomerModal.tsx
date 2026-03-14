"use client";

import { useActionState, useEffect } from "react";
import { fastCreateCustomerAction } from "@/app/(admin)/sales/new/actions";
import { Dialog, DialogPanel, Transition, TransitionChild } from "@headlessui/react";
import { Fragment } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface CreateCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (customer: Customer) => void;
}

export default function CreateCustomerModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateCustomerModalProps) {
  const [state, formAction, pending] = useActionState(
    fastCreateCustomerAction,
    null as { success?: boolean; error?: string; customer?: Customer } | null,
  );

  useEffect(() => {
    if (state?.success && state.customer) {
      onSuccess(state.customer);
      onClose();
    }
  }, [state, onSuccess, onClose]);

  const inputClass =
    "block w-full rounded-xl border border-card-border bg-card py-2.5 px-3 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all shadow-sm";

  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-[100]" onClose={onClose}>
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm transition-opacity" />
        </TransitionChild>

        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
              enterTo="opacity-100 translate-y-0 sm:scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 translate-y-0 sm:scale-100"
              leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            >
              <DialogPanel className="relative transform overflow-hidden rounded-2xl bg-card p-6 text-left shadow-2xl border border-card-border transition-all sm:my-8 sm:w-full sm:max-w-lg animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-card-border/50 pb-4 mb-6">
                  <div>
                    <h3 className="text-sm font-black uppercase text-foreground tracking-widest">
                      Nuevo Cliente
                    </h3>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-tighter mt-0.5">
                      Registro rápido para el POS
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-muted hover:text-foreground transition-colors p-1"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>

                <form action={formAction} className="space-y-5">
                  {state?.error && (
                    <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3 text-[11px] text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 font-bold">
                      {state.error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-5">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                        Nombre Completo *
                      </label>
                      <input
                        type="text"
                        name="name"
                        required
                        placeholder="Ej. Maria Garcia"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                        Teléfono / WhatsApp *
                      </label>
                      <input
                        type="text"
                        name="phone"
                        required
                        placeholder="78901234"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                        Email (Opcional)
                      </label>
                      <input
                        type="email"
                        name="email"
                        placeholder="maria@ejemplo.com"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                        Notas Internas
                      </label>
                      <textarea
                        name="note"
                        rows={2}
                        placeholder="Cliente de zona norte, prefiere talle M..."
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-card-border/50">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-6 py-2.5 text-[10px] font-black uppercase tracking-widest text-muted hover:text-foreground transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={pending}
                      className="rounded-xl bg-foreground text-background px-8 py-3 text-[10px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-95 flex items-center gap-2"
                    >
                      {pending ? (
                        <>
                          <div className="h-3 w-3 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                          <span>Guardando...</span>
                        </>
                      ) : (
                        "Registrar y Seleccionar"
                      )}
                    </button>
                  </div>
                </form>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
