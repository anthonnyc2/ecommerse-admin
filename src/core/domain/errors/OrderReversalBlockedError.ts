import { ConsumedLotInfo } from "../entities/Collection";

export class OrderReversalBlockedError extends Error {
  constructor(
    orderId: string,
    public readonly consumedLots: ConsumedLotInfo[],
  ) {
    const detail = consumedLots
      .map((lot) => `${lot.variantSku}: ${lot.consumedQuantity} unidad(es) ya consumida(s)`)
      .join("; ");
    super(
      `No se puede revertir el pedido ${orderId}: hay unidades ya consumidas — ${detail}. Resuelve esas ventas/ajustes primero.`,
    );
    this.name = "OrderReversalBlockedError";
  }
}
