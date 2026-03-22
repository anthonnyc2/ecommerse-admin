"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  XMarkIcon,
  CloudArrowUpIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { importCustomersCsvAction } from "./actions";

// Basic CSV Parser that handles commas inside quotes
function parseCSV(str: string) {
  const arr: string[][] = [];
  let quote = false;
  let row = 0,
    col = 0;
  for (let c = 0; c < str.length; c++) {
    const cc = str[c],
      nc = str[c + 1];
    arr[row] = arr[row] || [];
    arr[row][col] = arr[row][col] || "";
    if (cc === '"' && quote && nc === '"') {
      arr[row][col] += cc;
      ++c;
      continue;
    }
    if (cc === '"') {
      quote = !quote;
      continue;
    }
    if (cc === "," && !quote) {
      ++col;
      continue;
    }
    if (cc === "\r" && nc === "\n" && !quote) {
      ++row;
      col = 0;
      ++c;
      continue;
    }
    if (cc === "\n" && !quote) {
      ++row;
      col = 0;
      continue;
    }
    if (cc === "\r" && !quote) {
      ++row;
      col = 0;
      continue;
    }
    arr[row][col] += cc;
  }
  return arr;
}

export type ParsedCustomer = {
  name: string;
  email: string | null;
  phone: string;
  note: string | null;
};

export default function CustomerCsvImport({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [csvText, setCsvText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<ParsedCustomer[]>([]);

  const handleParse = () => {
    setError(null);
    if (!csvText.trim()) {
      setError("Por favor, pega el contenido del CSV o sube un archivo.");
      return;
    }

    try {
      const rows = parseCSV(csvText.trim());
      if (rows.length < 2) {
        setError("El CSV debe tener encabezados y al menos una fila de datos.");
        return;
      }

      const headers = rows[0].map(h => h.trim());
      const firstNameIdx = headers.indexOf("First Name");
      const middleNameIdx = headers.indexOf("Middle Name");
      const lastNameIdx = headers.indexOf("Last Name");
      const emailIdx = headers.indexOf("E-mail 1 - Value");
      const phone1Idx = headers.indexOf("Phone 1 - Value");
      const phone2Idx = headers.indexOf("Phone 2 - Value");
      const phone3Idx = headers.indexOf("Phone 3 - Value");
      const notesIdx = headers.indexOf("Notes");

      if (firstNameIdx === -1 && lastNameIdx === -1 && phone1Idx === -1) {
        setError("Las columnas no coinciden con el formato de Google Contacts (First Name, Last Name, Phone 1 - Value).");
        return;
      }

      const parsed: ParsedCustomer[] = [];
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length === 0) continue;

        const fn = firstNameIdx !== -1 ? (row[firstNameIdx] || "") : "";
        const mn = middleNameIdx !== -1 ? (row[middleNameIdx] || "") : "";
        const ln = lastNameIdx !== -1 ? (row[lastNameIdx] || "") : "";

        const rawName = `${fn} ${mn} ${ln}`.replace(/\s+/g, " ").trim();
        const finalName = rawName.replace(/[^a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]/g, "").trim();

        let finalPhone = "";
        const p1 = phone1Idx !== -1 ? (row[phone1Idx] || "") : "";
        const p2 = phone2Idx !== -1 ? (row[phone2Idx] || "") : "";
        const p3 = phone3Idx !== -1 ? (row[phone3Idx] || "") : "";
        
        const phones = [p1, p2, p3].filter(Boolean);
        for (const p of phones) {
          if (p.trim()) {
            finalPhone = p.split(":::")[0].trim();
            // Remove parenthesis, spaces, and hyphens
            finalPhone = finalPhone.replace(/[\(\)\s-]/g, "");
            break;
          }
        }

        // Require name and phone to be valid
        if (!finalName || !finalPhone) continue;

        const email = emailIdx !== -1 ? (row[emailIdx] || null) : null;
        let note = notesIdx !== -1 ? (row[notesIdx] || "") : "";
        note = note ? `Importado CSV. ${note}` : "Importado desde CSV";

        parsed.push({
          name: finalName,
          email: email || null,
          phone: finalPhone,
          note,
        });
      }

      if (parsed.length === 0) {
        setError("No se encontraron clientes válidos en el archivo (se requiere nombre y teléfono).");
        return;
      }

      setPreviewData(parsed);
      setStep(2);
    } catch (err) {
      setError("Ocurrió un error al procesar el archivo CSV.");
      console.error(err);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvText(text);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    setError(null);
    startTransition(async () => {
      const res = await importCustomersCsvAction(previewData);
      if (res?.error) {
        setError(res.error);
      } else {
        setStep(3);
        router.refresh();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-background border border-card-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-card-border/50 bg-card">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500">
              <CloudArrowUpIcon className="w-5 h-5 stroke-[2]" />
            </div>
            <div>
              <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                Importar Clientes CSV
              </h3>
              <p className="text-xs font-medium text-muted mt-0.5">
                {step === 1 ? "Cargar CSV" : step === 2 ? "Vista Previa" : "¡Listo!"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 -mr-2 text-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-all"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Errors */}
        {error && (
          <div className="mx-6 mt-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-red-700 dark:text-red-400">
              {error}
            </p>
          </div>
        )}

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {step === 1 && (
            <div className="space-y-6">
              <p className="text-sm text-muted">
                Este importador está preparado para recibir archivos exportados desde <strong>Google Contacts</strong>. Asegúrate de que tu archivo mantenga las cabeceras originales.
              </p>
              
              <div className="flex items-center justify-center w-full">
                <label
                  htmlFor="dropzone-file"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-card-border rounded-2xl cursor-pointer bg-neutral-50 dark:bg-neutral-800/30 hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition-all hover:border-orange-500/50"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <CloudArrowUpIcon className="w-8 h-8 mb-3 text-muted" />
                    <p className="mb-2 text-sm font-bold text-foreground">
                      Haz clic para subir un archivo
                    </p>
                    <p className="text-xs text-muted">CSV (.csv)</p>
                  </div>
                  <input
                    id="dropzone-file"
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>

              <div className="relative flex justify-center">
                <span className="bg-background px-3 text-xs text-muted font-bold">o pega el contenido aquí</span>
              </div>

              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="First Name,Last Name,Phone 1 - Value..."
                className="w-full h-32 bg-card border border-card-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-foreground transition-all font-mono whitespace-pre"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-foreground">
                  Se encontraron <span className="text-orange-500">{previewData.length}</span> clientes válidos.
                </p>
                <p className="text-xs text-muted">
                  Los duplicados por teléfono se ignorarán automáticamente.
                </p>
              </div>

              <div className="rounded-xl border border-card-border overflow-hidden bg-card">
                <div className="overflow-x-auto max-h-[300px]">
                  <table className="w-full text-left text-sm text-muted">
                    <thead className="text-xs uppercase bg-neutral-100 dark:bg-neutral-900 text-foreground sticky top-0 z-10 shadow-sm border-b border-card-border">
                      <tr>
                        <th className="px-4 py-3 font-black tracking-widest">Nombre</th>
                        <th className="px-4 py-3 font-black tracking-widest whitespace-nowrap">Teléfono</th>
                        <th className="px-4 py-3 font-black tracking-widest">Email</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-card-border/50">
                      {previewData.slice(0, 5).map((row, i) => (
                        <tr key={i} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">{row.name}</td>
                          <td className="px-4 py-3 whitespace-nowrap font-mono">{row.phone}</td>
                          <td className="px-4 py-3 whitespace-nowrap">{row.email || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {previewData.length > 5 && (
                  <div className="px-4 py-3 border-t border-card-border bg-neutral-50 dark:bg-neutral-900/50 text-center">
                    <p className="text-xs font-medium text-muted">
                      y {previewData.length - 5} clientes más...
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="py-12 flex flex-col items-center justify-center text-center animate-in zoom-in duration-500">
              <div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mb-6">
                <CheckCircleIcon className="w-10 h-10 stroke-[2]" />
              </div>
              <h4 className="text-2xl font-black uppercase tracking-tight text-foreground mb-2">
                ¡Importación Exitosa!
              </h4>
              <p className="text-muted max-w-sm">
                Se han importado los clientes a tu base de datos correctamente. Puedes cerrar esta ventana.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-card-border/50 bg-neutral-50 dark:bg-neutral-900/20 flex justify-end gap-3 mt-auto">
          {step < 3 && (
            <button
              onClick={onClose}
              disabled={isPending}
              className="px-6 py-3 rounded-xl text-sm font-bold text-foreground bg-card border border-card-border shadow-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all uppercase tracking-widest"
            >
              Cancelar
            </button>
          )}

          {step === 1 && (
            <button
              onClick={handleParse}
              className="px-6 py-3 rounded-xl text-sm font-black text-background bg-foreground shadow-lg hover:opacity-90 active:scale-95 transition-all uppercase tracking-widest"
            >
              Continuar
            </button>
          )}

          {step === 2 && (
            <button
              onClick={handleImport}
              disabled={isPending}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-background bg-orange-500 shadow-lg shadow-orange-500/20 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all uppercase tracking-widest"
            >
              {isPending && (
                <div className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
              )}
              {isPending ? "Importando..." : "Confirmar e Importar"}
            </button>
          )}

          {step === 3 && (
            <button
              onClick={onClose}
              className="px-6 py-3 rounded-xl text-sm font-black text-background bg-foreground shadow-lg hover:opacity-90 active:scale-95 transition-all uppercase tracking-widest"
            >
              Cerrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
