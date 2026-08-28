import {
  ForeignCurrency,
  IExchangeRateProvider,
} from "@/core/domain/repositories/IExchangeRateProvider";

const EXCHANGE_RATE_CACHE_SECONDS = 3600;

export class OpenExchangeRateProvider implements IExchangeRateProvider {
  async getRate(from: ForeignCurrency): Promise<number> {
    const response = await fetch(`https://open.er-api.com/v6/latest/${from}`, {
      next: { revalidate: EXCHANGE_RATE_CACHE_SECONDS },
    });

    if (!response.ok) {
      throw new Error("No se pudo obtener la tasa de cambio");
    }

    const data = await response.json();
    const rate = data?.rates?.BOB;

    if (typeof rate !== "number") {
      throw new Error("Tasa de cambio no disponible para BOB");
    }

    return rate;
  }
}
