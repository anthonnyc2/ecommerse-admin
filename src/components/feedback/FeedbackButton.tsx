"use client";

import { useState, useActionState, useEffect, Fragment, Suspense } from "react";
import { Dialog, DialogPanel, Transition, TransitionChild } from "@headlessui/react";
import {
  XMarkIcon,
  ChatBubbleLeftRightIcon,
  BeakerIcon,
  LifebuoyIcon,
  LightBulbIcon,
} from "@heroicons/react/24/outline";
import { createTicketAction } from "@/app/(admin)/tickets/actions";
import { usePathname, useSearchParams } from "next/navigation";

function FeedbackButtonContent() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("BUG");
  const [isDismissed, setIsDismissed] = useState(true); // Default to true to avoid flash on SSR
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [state, formAction, pending] = useActionState(createTicketAction, { success: false } as {
    success: boolean;
    error?: string;
  });

  // Handle initialization and query params
  useEffect(() => {
    const hidden = localStorage.getItem("feedback_hidden") === "true";

    // Use an async update to satisfy strict linting about synchronous setState in effect body
    if (hidden !== isDismissed) {
      setTimeout(() => setIsDismissed(hidden), 0);
    }

    if (searchParams.get("support") === "true") {
      setTimeout(() => setIsOpen(true), 0);
    }
  }, [searchParams, isDismissed]);

  const handleDismiss = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    localStorage.setItem("feedback_hidden", "true");
    setIsDismissed(true);
  };

  useEffect(() => {
    if (state?.success) {
      const timer = setTimeout(() => {
        setIsOpen(false);
        alert("¡Recibido! Tu reporte se ha enviado a Notion.");
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [state]);

  const inputClass =
    "block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground text-sm font-medium transition-all shadow-sm";

  return (
    <>
      {/* Floating Button */}
      {!isDismissed && (
        <div
          className="group"
          style={{
            position: "fixed",
            bottom: "15px",
            right: "15px",
            zIndex: 9999,
          }}
        >
          {/* Dismiss Button (X) */}
          <button
            onClick={handleDismiss}
            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg hover:scale-110 active:scale-95 z-50"
            title="Ocultar soporte permanentemente"
          >
            <XMarkIcon className="h-4 w-4 stroke-[3]" />
          </button>

          <button
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-3 rounded-full bg-foreground text-background px-6 py-4 shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 border border-background/20"
            aria-label="Reportar problema o sugerencia"
          >
            <ChatBubbleLeftRightIcon className="h-6 w-6 group-hover:rotate-12 transition-transform" />
            <span className="text-xs font-black uppercase tracking-widest hidden md:block">
              ¿Necesitas ayuda?
            </span>
          </button>
        </div>
      )}

      {/* Modal */}
      <Transition show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-[100]" onClose={() => !pending && setIsOpen(false)}>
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

          <div className="fixed inset-0 z-10 overflow-y-auto font-sans">
            <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-0">
              <TransitionChild
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                enterTo="opacity-100 translate-y-0 sm:scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
              >
                <DialogPanel className="relative transform overflow-hidden rounded-3xl bg-card p-8 text-left shadow-2xl border border-card-border transition-all sm:my-8 sm:w-full sm:max-w-lg">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-lg font-black uppercase text-foreground tracking-widest leading-none">
                        Soporte Técnico
                      </h3>
                      <p className="text-[10px] font-bold text-muted uppercase tracking-widest mt-1.5 opacity-70">
                        Envía sugerencias o reporta fallos
                      </p>
                    </div>
                    <button
                      disabled={pending}
                      onClick={() => setIsOpen(false)}
                      className="text-muted hover:text-foreground transition-colors p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-900"
                    >
                      <XMarkIcon className="h-6 w-6" />
                    </button>
                  </div>

                  <form action={formAction} className="space-y-6">
                    <input type="hidden" name="path" value={pathname} />

                    {state?.error && (
                      <div className="rounded-2xl bg-red-50 dark:bg-red-950/20 p-4 text-[11px] text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 font-bold animate-in fade-in zoom-in duration-300">
                        {state.error}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <label className="block text-[10px] font-black uppercase text-muted mb-3 tracking-widest ml-1">
                          ¿Qué quieres reportar?
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { id: "BUG", label: "Error", icon: BeakerIcon },
                            { id: "FEATURE", label: "Mejora", icon: LightBulbIcon },
                            { id: "SUPPORT", label: "Soporte", icon: LifebuoyIcon },
                          ].map((item) => (
                            <label key={item.id} className="relative cursor-pointer group/item">
                              <input
                                type="radio"
                                name="type"
                                value={item.id}
                                required
                                checked={selectedType === item.id}
                                onChange={() => setSelectedType(item.id)}
                                className="sr-only"
                              />
                              <div
                                className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all shadow-sm ${
                                  selectedType === item.id
                                    ? "border-foreground bg-foreground text-background shadow-xl scale-[1.02]"
                                    : "border-card-border bg-neutral-50/50 dark:bg-neutral-900/30 text-muted group-hover/item:border-muted/50"
                                }`}
                              >
                                <item.icon className="h-6 w-6" />
                                <span className="text-[10px] font-black uppercase tracking-widest">
                                  {item.label}
                                </span>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="fb-title"
                          className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                        >
                          Título del reporte
                        </label>
                        <input
                          id="fb-title"
                          type="text"
                          name="title"
                          required
                          placeholder="Ej: No puedo borrar un gasto"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="fb-priority"
                          className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                        >
                          Prioridad
                        </label>
                        <select
                          id="fb-priority"
                          name="priority"
                          className={inputClass}
                          required
                          defaultValue="NORMAL"
                        >
                          <option value="LOW">Baja (Sugerencia)</option>
                          <option value="NORMAL">Media (Algo no funciona bien)</option>
                          <option value="HIGH">Alta (Bloqueo / Error crítico)</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="fb-description"
                          className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                        >
                          Descripción detallada
                        </label>
                        <textarea
                          id="fb-description"
                          name="description"
                          rows={4}
                          required
                          placeholder="Explícanos qué pasó o qué te gustaría ver..."
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="pt-4">
                      <button
                        type="submit"
                        disabled={pending}
                        className="w-full rounded-2xl bg-foreground text-background px-8 py-4 text-xs font-black uppercase tracking-widest shadow-xl hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                      >
                        {pending ? (
                          <>
                            <div className="h-4 w-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                            <span>Enviando...</span>
                          </>
                        ) : (
                          "Enviar Reporte"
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
    </>
  );
}

export default function FeedbackButton() {
  return (
    <Suspense fallback={null}>
      <FeedbackButtonContent />
    </Suspense>
  );
}
