import { describe, it, expect, vi, beforeEach } from "vitest";
import { OpenExchangeRateProvider } from "./OpenExchangeRateProvider";

describe("OpenExchangeRateProvider", () => {
  let provider: OpenExchangeRateProvider;

  beforeEach(() => {
    provider = new OpenExchangeRateProvider();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("fetches the USD->BOB rate from the open.er-api.com endpoint", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ rates: { BOB: 6.96 } }),
    } as Response);

    const rate = await provider.getRate("USD");

    expect(fetch).toHaveBeenCalledWith(
      "https://open.er-api.com/v6/latest/USD",
      expect.objectContaining({ next: expect.objectContaining({ revalidate: 3600 }) }),
    );
    expect(rate).toBeCloseTo(6.96);
  });

  it("throws when the request fails", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false } as Response);

    await expect(provider.getRate("EUR")).rejects.toThrow("No se pudo obtener la tasa de cambio");
  });

  it("throws when BOB is missing from the response", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ rates: {} }),
    } as Response);

    await expect(provider.getRate("EUR")).rejects.toThrow("Tasa de cambio no disponible para BOB");
  });
});
