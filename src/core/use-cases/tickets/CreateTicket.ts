import { ITicketRepository, Ticket } from "../../domain/repositories/ITicketRepository";

export class CreateTicket {
  constructor(private ticketRepository: ITicketRepository) {}

  async execute(ticket: Ticket): Promise<{ id: string; url: string }> {
    if (!ticket.title.trim()) {
      throw new Error("El título es obligatorio");
    }

    if (!ticket.description.trim()) {
      throw new Error("La descripción es obligatoria");
    }

    return await this.ticketRepository.create(ticket);
  }
}
