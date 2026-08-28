export type ForeignCurrency = "USD" | "EUR";

export interface IExchangeRateProvider {
  getRate(from: ForeignCurrency): Promise<number>;
}
