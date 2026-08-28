import { describe, it, expect, vi, beforeEach } from "vitest";
import { GetExchangeRate } from "./GetExchangeRate";
import { IExchangeRateProvider } from "../domain/repositories/IExchangeRateProvider";

describe("GetExchangeRate Use Case", () => {
  let getExchangeRate: GetExchangeRate;
  let mockProvider: IExchangeRateProvider;

  beforeEach(() => {
    mockProvider = {
      getRate: vi.fn(),
    } as unknown as IExchangeRateProvider;

    getExchangeRate = new GetExchangeRate(mockProvider);
  });

  it("delegates to the provider with the given currency and returns its result", async () => {
    vi.mocked(mockProvider.getRate).mockResolvedValue(6.96);

    const result = await getExchangeRate.execute("USD");

    expect(mockProvider.getRate).toHaveBeenCalledWith("USD");
    expect(result).toBeCloseTo(6.96);
  });

  it("propagates provider errors", async () => {
    vi.mocked(mockProvider.getRate).mockRejectedValue(new Error("Tasa de cambio no disponible"));

    await expect(getExchangeRate.execute("EUR")).rejects.toThrow("Tasa de cambio no disponible");
  });
});
