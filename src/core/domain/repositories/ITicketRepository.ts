export type TicketType = "BUG" | "FEATURE" | "SUPPORT";
export type TicketPriority = "LOW" | "NORMAL" | "HIGH";

export interface Ticket {
  title: string;
  description: string;
  type: TicketType;
  priority: TicketPriority;
  metadata?: {
    userName?: string;
    path?: string;
  };
}

export interface ITicketRepository {
  create(ticket: Ticket): Promise<{ id: string; url: string }>;
}
