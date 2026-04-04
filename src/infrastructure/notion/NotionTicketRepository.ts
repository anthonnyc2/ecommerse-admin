import { Ticket, ITicketRepository } from "@/core/domain/repositories/ITicketRepository";
import notion from "./NotionClient";

export class NotionTicketRepository implements ITicketRepository {
  async create(ticket: Ticket): Promise<{ id: string; url: string }> {
    const databaseId = process.env.NOTION_DATABASE_ID;
    if (!databaseId) {
      throw new Error("NOTION_DATABASE_ID is not configured");
    }

    // Mapping priorities and types to Notion's Select options
    // These must match exactly the column names in your Notion DB
    const response = await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Título: {
          title: [
            {
              text: {
                content: ticket.title,
              },
            },
          ],
        },
        Tipo: {
          select: {
            name:
              ticket.type === "BUG" ? "Error" : ticket.type === "FEATURE" ? "Mejora" : "Soporte",
          },
        },
        Prioridad: {
          select: {
            name:
              ticket.priority === "HIGH" ? "Alta" : ticket.priority === "NORMAL" ? "Media" : "Baja",
          },
        },
        Descripción: {
          rich_text: [
            {
              text: {
                content: ticket.description,
              },
            },
          ],
        },
        ...(ticket.metadata?.path && {
          Origen: {
            rich_text: [
              {
                text: {
                  content: ticket.metadata.path,
                },
              },
            ],
          },
        }),
      },
    });

    const page = response as { url: string };
    return {
      id: response.id,
      url: page.url || "",
    };
  }
}
