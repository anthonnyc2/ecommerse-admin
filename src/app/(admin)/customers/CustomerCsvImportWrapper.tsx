"use client";

import { useState } from "react";
import CustomerCsvImport from "./CustomerCsvImport";
import { DocumentArrowUpIcon } from "@heroicons/react/24/outline";

export default function CustomerCsvImportWrapper() {
  const [showImport, setShowImport] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowImport(true)}
        className="inline-flex items-center justify-center rounded-2xl bg-orange-50 dark:bg-orange-500/10 px-6 py-3 text-sm font-bold text-orange-600 dark:text-orange-500 hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-all border border-orange-200 dark:border-orange-500/30 gap-2 hover:scale-[1.02] active:scale-[0.98]"
      >
        <DocumentArrowUpIcon className="w-5 h-5 stroke-[2]" />
        Importar CSV
      </button>

      {showImport && <CustomerCsvImport onClose={() => setShowImport(false)} />}
    </>
  );
}
