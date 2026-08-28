"use client";

import { useEffect, useState } from "react";
import type { ForeignCurrency } from "@/core/domain/repositories/IExchangeRateProvider";

interface ExchangeRatePrefill {
  suggestedRate: number | null;
  isLoading: boolean;
  error: string | null;
}

export function useExchangeRatePrefill(
  currency: ForeignCurrency | undefined | null,
): ExchangeRatePrefill {
  const [suggestedRate, setSuggestedRate] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!currency) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting derived state when the prop clears, not reacting to an external event
      setSuggestedRate(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetch(`/api/exchange-rate?from=${currency}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "No se pudo obtener la tasa de cambio");
        return data as { rate: number };
      })
      .then((data) => {
        if (!cancelled) setSuggestedRate(data.rate);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setSuggestedRate(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currency]);

  return { suggestedRate, isLoading, error };
}
