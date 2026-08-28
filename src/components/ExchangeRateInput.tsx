"use client";

import { useEffect, useState } from "react";
import { Input, InputProps } from "@/components/ui/Input";
import { useExchangeRatePrefill } from "@/lib/hooks/useExchangeRatePrefill";
import { RATE_DECIMALS } from "@/lib/exchange-rate-constants";
import type { ForeignCurrency } from "@/core/domain/repositories/IExchangeRateProvider";

interface ExchangeRateInputProps extends Omit<
  InputProps,
  "value" | "onChange" | "type" | "defaultValue"
> {
  currency: ForeignCurrency;
  defaultValue?: number | string | null;
}

export function ExchangeRateInput({
  currency,
  defaultValue,
  label,
  ...props
}: ExchangeRateInputProps) {
  const [value, setValue] = useState(defaultValue != null ? String(defaultValue) : "");
  const [touched, setTouched] = useState(false);
  const { suggestedRate, isLoading } = useExchangeRatePrefill(currency);
  const suggestedRateFormatted =
    suggestedRate !== null ? suggestedRate.toFixed(RATE_DECIMALS) : null;

  useEffect(() => {
    if (suggestedRateFormatted !== null && !touched && !value) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time prefill when the async suggestion arrives, only if the user hasn't typed
      setValue(suggestedRateFormatted);
    }
  }, [suggestedRateFormatted, touched, value]);

  const showSuggestion =
    !isLoading && suggestedRateFormatted !== null && value !== suggestedRateFormatted;

  return (
    <div>
      <Input
        label={label ?? `Tasa de Cambio (${currency} → Bs.)`}
        type="number"
        value={value}
        onChange={(e) => {
          setTouched(true);
          setValue(e.target.value);
        }}
        {...props}
      />
      {(isLoading || showSuggestion) && (
        <p className="mt-1.5 ml-1 text-[10px] text-muted">
          {isLoading ? (
            "Obteniendo tasa de cambio sugerida..."
          ) : (
            <>
              Sugerida: {suggestedRateFormatted}{" "}
              <button
                type="button"
                onClick={() => {
                  setValue(suggestedRateFormatted!);
                  setTouched(false);
                }}
                className="underline font-bold text-foreground"
              >
                Usar sugerida
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
}
