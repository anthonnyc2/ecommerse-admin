import { describe, it, expect, vi, afterEach } from "vitest";
import { getCurrentMonthRange } from "./date";

describe("getCurrentMonthRange", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("usa el mes calendario en Bolivia (UTC-4), no el del reloj UTC del servidor", () => {
    // 2026-09-01T00:30:00Z = 2026-08-31 20:30 en Bolivia — el servidor ya
    // está en septiembre en UTC, pero localmente sigue siendo agosto.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-01T00:30:00Z"));

    const range = getCurrentMonthRange();

    expect(range.start).toBe("2026-08-01");
    expect(range.end).toBe("2026-08-31");
  });

  it("devuelve el mes correcto en un horario sin ambigüedad de zona horaria", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-15T12:00:00Z"));

    const range = getCurrentMonthRange();

    expect(range.start).toBe("2026-08-01");
    expect(range.end).toBe("2026-08-31");
  });
});
