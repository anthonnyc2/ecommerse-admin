import {
  ForeignCurrency,
  IExchangeRateProvider,
} from "../domain/repositories/IExchangeRateProvider";

export class GetExchangeRate {
  constructor(private exchangeRateProvider: IExchangeRateProvider) {}

  async execute(from: ForeignCurrency): Promise<number> {
    return this.exchangeRateProvider.getRate(from);
  }
}
