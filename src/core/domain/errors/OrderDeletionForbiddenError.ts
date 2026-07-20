export class OrderDeletionForbiddenError extends Error {
  constructor(orderId: string, status: string) {
    super(`Order ${orderId} cannot be deleted while status is ${status}. Cancel it instead or remove attributed lots first.`);
    this.name = "OrderDeletionForbiddenError";
  }
}
