"use client";

import { useState, useTransition, Fragment } from "react";
import { Dialog, DialogPanel, Transition, TransitionChild } from "@headlessui/react";
import { XMarkIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import CustomerSearch from "@/components/CustomerSearch";
import { updateSaleCustomerAction } from "./actions";
import { Button } from "@/components/ui/Button";

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface ChangeCustomerModalProps {
  saleId: string;
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  currentCustomerId?: string | null;
  isLoading?: boolean;
}

export default function ChangeCustomerModal({
  saleId,
  isOpen,
  onClose,
  customers,
  currentCustomerId,
  isLoading = false,
}: ChangeCustomerModalProps) {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(currentCustomerId || "");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const hasChanged = selectedCustomerId !== (currentCustomerId || "");

  const handleSave = () => {
    if (!hasChanged) return;
    setError(null);
    startTransition(async () => {
      const result = await updateSaleCustomerAction(saleId, selectedCustomerId || null);

      if (result.error) {
        setError(result.error);
      } else {
        onClose();
      }
    });
  };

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
              <DialogPanel className="relative transform overflow-hidden rounded-2xl bg-card p-6 text-left shadow-2xl border border-card-border transition-all sm:my-8 sm:w-full sm:max-w-md animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-card-border/50 pb-4 mb-6">
                  <div>
                    <h3 className="text-sm font-black uppercase text-foreground tracking-widest">
                      Cambiar Cliente
                    </h3>
                    <p className="text-[10px] font-bold text-muted uppercase tracking-tighter mt-0.5">
                      Asigna esta venta a un cliente diferente
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    className="h-8 w-8 text-muted hover:text-foreground"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </Button>
                </div>

                <div className="space-y-6">
                  {error && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-700 text-xs font-bold">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-black uppercase text-muted mb-4 tracking-widest ml-1">
                      Seleccionar Cliente
                    </label>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-foreground"></div>
                      </div>
                    ) : (
                      <CustomerSearch
                        customers={customers}
                        selectedId={selectedCustomerId}
                        onSelect={setSelectedCustomerId}
                      />
                    )}
                  </div>

                  <div className="bg-neutral-50 dark:bg-neutral-900/50 p-4 rounded-xl border border-dashed border-card-border">
                    <p className="text-[10px] text-muted leading-relaxed italic text-center">
                      * El cambio de cliente se reflejará inmediatamente en el recibo y en el
                      historial de compras de ambos clientes.
                    </p>
                  </div>

                  <div className="flex justify-end gap-3 pt-6 border-t border-card-border/50">
                    <Button type="button" variant="secondary" onClick={onClose} className="px-6">
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      disabled={!hasChanged}
                      isLoading={isPending}
                      onClick={handleSave}
                      leftIcon={<UserPlusIcon className="h-3.5 w-3.5" />}
                      className="px-8"
                    >
                      Confirmar Cambio
                    </Button>
                  </div>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
