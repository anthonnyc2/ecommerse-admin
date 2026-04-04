import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import { NotionTicketRepository } from "./NotionTicketRepository";
import { Ticket } from "@/core/domain/repositories/ITicketRepository";
import notion from "./NotionClient";

// Mock del cliente de Notion
vi.mock("./NotionClient", () => ({
  default: {
    pages: {
      create: vi.fn(),
    },
  },
}));

describe("NotionTicketRepository", () => {
  const repository = new NotionTicketRepository();

  beforeEach(() => {
    vi.clearAllMocks();
    // Forzamos el ID de la base de datos para el test
    process.env.NOTION_DATABASE_ID = "test-db-id";
  });

  it("debe lanzar un error si NOTION_DATABASE_ID no está configurado", async () => {
    process.env.NOTION_DATABASE_ID = "";
    const ticket: Ticket = { title: "T", description: "D", type: "BUG", priority: "NORMAL" };

    await expect(repository.create(ticket)).rejects.toThrow("NOTION_DATABASE_ID is not configured");
  });

  it("debe mapear correctamente el ticket al formato de Notion API", async () => {
    const ticket: Ticket = {
      title: "Error de UI",
      description: "El botón no se ve",
      type: "BUG",
      priority: "HIGH",
      metadata: { path: "/home" },
    };

    const mockResponse = { id: "page-123", url: "http://notion.url" };
    (notion.pages.create as Mock).mockResolvedValue(mockResponse);

    const result = await repository.create(ticket);

    expect(notion.pages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: { database_id: "test-db-id" },
        properties: expect.objectContaining({
          Título: { title: [{ text: { content: ticket.title } }] },
          Tipo: { select: { name: "Error" } },
          Prioridad: { select: { name: "Alta" } },
          Descripción: { rich_text: [{ text: { content: ticket.description } }] },
          Origen: { rich_text: [{ text: { content: ticket.metadata?.path } }] },
        }),
      }),
    );

    expect(result).toEqual({ id: "page-123", url: "http://notion.url" });
  });
});
