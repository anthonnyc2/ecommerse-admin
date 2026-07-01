import { describe, it, expect, vi } from "vitest";
import { ensureImagesLoaded } from "./images";

type MockImage = Pick<HTMLImageElement, "complete" | "naturalWidth" | "decode">;

function makeMockImage(
  options: Partial<{ complete: boolean; naturalWidth: number; decode: () => Promise<void> }> = {},
): MockImage {
  return {
    complete: options.complete ?? false,
    naturalWidth: options.naturalWidth ?? 0,
    decode: options.decode ?? (() => Promise.resolve()),
  };
}

describe("ensureImagesLoaded", () => {
  it("no llama a decode() para imágenes que ya están completas y cargadas", async () => {
    const decode = vi.fn(() => Promise.resolve());
    const img = makeMockImage({ complete: true, naturalWidth: 200, decode });

    await ensureImagesLoaded([img]);

    expect(decode).not.toHaveBeenCalled();
  });

  it("llama a decode() para imágenes que aún no están completas", async () => {
    const decode = vi.fn(() => Promise.resolve());
    const img = makeMockImage({ complete: false, decode });

    await ensureImagesLoaded([img]);

    expect(decode).toHaveBeenCalledTimes(1);
  });

  it("no llama a decode() para imágenes rotas (naturalWidth === 0 aunque complete=true)", async () => {
    const decode = vi.fn(() => Promise.resolve());
    const img = makeMockImage({ complete: true, naturalWidth: 0, decode });

    await ensureImagesLoaded([img]);

    expect(decode).not.toHaveBeenCalled();
  });

  it("espera a que TODAS las imágenes decodifiquen, no solo la primera", async () => {
    const order: number[] = [];
    const img1 = makeMockImage({
      decode: () =>
        new Promise((resolve) =>
          setTimeout(() => {
            order.push(1);
            resolve();
          }, 20),
        ),
    });
    const img2 = makeMockImage({
      decode: () =>
        new Promise((resolve) =>
          setTimeout(() => {
            order.push(2);
            resolve();
          }, 5),
        ),
    });
    const img3 = makeMockImage({
      decode: () =>
        new Promise((resolve) =>
          setTimeout(() => {
            order.push(3);
            resolve();
          }, 10),
        ),
    });

    await ensureImagesLoaded([img1, img2, img3]);

    expect(order).toEqual(expect.arrayContaining([1, 2, 3]));
    expect(order.length).toBe(3);
  });

  it("no rechaza si la decodificación de una imagen falla", async () => {
    const failingImg = makeMockImage({
      decode: () => Promise.reject(new Error("decode failed")),
    });
    const goodImg = makeMockImage({ decode: () => Promise.resolve() });

    await expect(ensureImagesLoaded([failingImg, goodImg])).resolves.toBeUndefined();
  });

  it("resuelve inmediatamente con una colección vacía", async () => {
    await expect(ensureImagesLoaded([])).resolves.toBeUndefined();
  });

  it("acepta un ArrayLike (p. ej. HTMLCollection de document.images)", async () => {
    const decode = vi.fn(() => Promise.resolve());
    const collection: ArrayLike<MockImage> = {
      0: makeMockImage({ decode }),
      1: makeMockImage({ complete: true, naturalWidth: 100 }),
      length: 2,
    };

    await ensureImagesLoaded(collection);

    expect(decode).toHaveBeenCalledTimes(1);
  });
});
