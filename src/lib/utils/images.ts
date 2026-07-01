/**
 * Espera a que todas las imágenes dadas terminen de decodificarse.
 * Las imágenes que ya terminaron de cargar (con éxito o con error) se omiten;
 * si una imagen todavía no completa falla al decodificar, el error se ignora
 * para no bloquear al resto.
 */
export async function ensureImagesLoaded(images: ArrayLike<DecodableImage>): Promise<void> {
  const list = Array.from(images);
  await Promise.all(
    list.map((img) => (img.complete ? Promise.resolve() : img.decode().catch(() => undefined))),
  );
}

interface DecodableImage {
  complete: boolean;
  decode: () => Promise<void>;
}
