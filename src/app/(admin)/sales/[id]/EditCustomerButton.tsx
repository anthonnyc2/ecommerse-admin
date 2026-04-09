"use client";

import { useState } from "react";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import ChangeCustomerModal from "./ChangeCustomerModal";
import { Button } from "@/components/ui/Button";

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface EditCustomerButtonProps {
  saleId: string;
  customers: Customer[];
  currentCustomerId?: string | null;
  saleStatus?: string;
}

export default function EditCustomerButton({
  saleId,
  customers,
  currentCustomerId,
  saleStatus,
}: EditCustomerButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Don't allow changing customer of a cancelled sale
  if (saleStatus === "CANCELLED") return null;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(true)}
        className="ml-2 h-8 w-8 text-muted hover:text-foreground print:hidden"
        title="Cambiar Cliente"
      >
        <PencilSquareIcon className="h-4 w-4" />
      </Button>

      <ChangeCustomerModal
        saleId={saleId}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        customers={customers}
        currentCustomerId={currentCustomerId}
      />
    </>
  );
}
