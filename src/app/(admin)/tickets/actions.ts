"use server";

import * as Sentry from "@sentry/nextjs";
import { NotionTicketRepository } from "@/infrastructure/notion/NotionTicketRepository";
import { CreateTicket } from "@/core/use-cases/tickets/CreateTicket";
import { TicketType, TicketPriority } from "@/core/domain/repositories/ITicketRepository";

export async function createTicketAction(
  state: { success: boolean; error?: string },
  formData: FormData,
) {
  try {
    const repository = new NotionTicketRepository();
    const useCase = new CreateTicket(repository);

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const type = formData.get("type") as TicketType;
    const priority = formData.get("priority") as TicketPriority;
    const path = formData.get("path") as string;

    await useCase.execute({
      title,
      description,
      type,
      priority,
      metadata: {
        path,
      },
    });

    return { success: true };
  } catch (error: unknown) {
    Sentry.captureException(error);
    const message = error instanceof Error ? error.message : "Error desconocido";
    console.error("Notion Ticket Error:", error);
    return { success: false, error: message };
  }
}
