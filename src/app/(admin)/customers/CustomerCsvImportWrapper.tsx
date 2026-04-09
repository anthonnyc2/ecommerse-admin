"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import CustomerCsvImport from "./CustomerCsvImport";
import { DocumentArrowUpIcon } from "@heroicons/react/24/outline";

export default function CustomerCsvImportWrapper() {
  const [showImport, setShowImport] = useState(false);

  return (
    <>
      <Button
        variant="warning"
        isUppercase={false}
        tracking="normal"
        onClick={() => setShowImport(true)}
        leftIcon={<DocumentArrowUpIcon className="w-5 h-5 stroke-[2]" />}
      >
        Importar CSV
      </Button>

      {showImport && <CustomerCsvImport onClose={() => setShowImport(false)} />}
    </>
  );
}
