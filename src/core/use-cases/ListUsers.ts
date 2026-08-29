import { AdminUser, IUserRepository } from "../domain/repositories/IUserRepository";

export class ListUsers {
  constructor(private userRepository: IUserRepository) {}

  async execute(): Promise<AdminUser[]> {
    return this.userRepository.listUsers();
  }
}
