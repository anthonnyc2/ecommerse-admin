import { IInventoryRepository } from "../domain/repositories/IInventoryRepository";

export class GetAllStock {
  constructor(private inventoryRepository: IInventoryRepository) {}

  async execute() {
    return this.inventoryRepository.getAllStock();
  }
}
