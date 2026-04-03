"use client";

import { useState, useTransition } from "react";
import {
  XMarkIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  DevicePhoneMobileIcon,
} from "@heroicons/react/24/outline";
import { createAccountAction } from "../actions";

type AccountModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

const ACCOUNT_TYPES = [
  { id: "BANK", label: "Banco", icon: BuildingLibraryIcon },
  { id: "CASH", label: "Efectivo", icon: BanknotesIcon },
  { id: "DIGITAL_WALLET", label: "Billetera Digital", icon: DevicePhoneMobileIcon },
];

const CURRENCIES = ["BOB", "USD", "EUR"];

const PRESET_COLORS = [
  { id: "blue", hex: "#3B82F6", label: "Azul" },
  { id: "green", hex: "#10B981", label: "Verde" },
  { id: "amber", hex: "#F59E0B", label: "Ámbar" },
  { id: "red", hex: "#EF4444", label: "Rojo" },
  { id: "purple", hex: "#8B5CF6", label: "Púrpura" },
  { id: "pink", hex: "#EC4899", label: "Rosa" },
  { id: "indigo", hex: "#6366F1", label: "Índigo" },
  { id: "gray", hex: "#6B7280", label: "Gris" },
];

export default function AccountModal({ isOpen, onClose, onSuccess }: AccountModalProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedType, setSelectedType] = useState("BANK");
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0].hex);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("color", selectedColor);

    startTransition(async () => {
      try {
        const res = await createAccountAction(formData);
        if (res.success) {
          if (onSuccess) onSuccess();
          else window.location.reload();
          onClose();
        } else {
          alert(res.error || "Error al crear la cuenta.");
        }
      } catch {
        alert("Ocurrió un error inesperado.");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-card-border/50 animate-in zoom-in-95 duration-200 my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-card-border/50">
          <h3 className="font-bold text-lg text-foreground tracking-tight uppercase">
            Nueva Cuenta
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 text-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="p-6 space-y-5">
          {/* Nombre */}
          <div>
            <label
              htmlFor="name"
              className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
            >
              Nombre de la Cuenta *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-semibold focus:ring-2 focus:ring-foreground transition-all"
              placeholder="Ej: Banco Mercantil, Caja Fuerte, Meru..."
            />
          </div>

          {/* Tipo e Icono Preview */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                Tipo de Cuenta
              </label>
              <div className="flex gap-2">
                {ACCOUNT_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = selectedType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedType(t.id)}
                      className={`flex-1 flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                        isSelected
                          ? "bg-foreground text-background border-foreground shadow-lg scale-[1.02]"
                          : "bg-neutral-50 dark:bg-neutral-900 border-card-border text-muted hover:border-foreground/50 hover:text-foreground"
                      }`}
                    >
                      <input
                        type="radio"
                        name="type"
                        value={t.id}
                        checked={isSelected}
                        className="hidden"
                        readOnly
                      />
                      <Icon className="w-5 h-5 mb-1" />
                      <span className="text-[9px] font-black uppercase tracking-tighter">
                        {t.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Moneda */}
            <div>
              <label
                htmlFor="currency"
                className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
              >
                Moneda
              </label>
              <select
                name="currency"
                id="currency"
                required
                className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {/* Saldo Inicial */}
            <div>
              <label
                htmlFor="initialBalance"
                className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
              >
                Saldo Inicial
              </label>
              <input
                type="number"
                id="initialBalance"
                step="0.01"
                name="initialBalance"
                min="0"
                defaultValue="0"
                className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
              Color de Identificación
            </label>
            <div className="flex flex-wrap gap-2 p-3 bg-neutral-50 dark:bg-neutral-900 rounded-xl border border-card-border">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedColor(c.hex)}
                  className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                    selectedColor === c.hex ? "border-foreground p-0.5" : "border-transparent"
                  }`}
                  title={c.label}
                >
                  <div className="w-full h-full rounded-full" style={{ backgroundColor: c.hex }} />
                </button>
              ))}
            </div>
          </div>

          {/* Default Toggle (Hidden or simplified for now) */}
          <input type="hidden" name="isDefault" value="false" />

          {/* Botón */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={isPending}
              className="w-full justify-center flex items-center gap-2 px-4 py-4 bg-foreground text-background text-sm font-bold uppercase tracking-widest rounded-xl hover:scale-[1.02] transition-transform disabled:opacity-50 shadow-xl"
            >
              {isPending ? "Creando..." : "Crear Cuenta"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
