import { describe, it, expect, vi } from "vitest";
import { CreateTicket } from "./CreateTicket";
import { ITicketRepository, Ticket } from "../../domain/repositories/ITicketRepository";

describe("CreateTicket Use Case", () => {
  const mockRepository: ITicketRepository = {
    create: vi.fn().mockResolvedValue({ id: "notion-id", url: "http://notion.so/page" }),
  };

  const useCase = new CreateTicket(mockRepository);

  it("debe lanzar un error si el título está vacío", async () => {
    const ticket: Ticket = {
      title: "",
      description: "Alguna descripción",
      type: "BUG",
      priority: "NORMAL",
    };

    await expect(useCase.execute(ticket)).rejects.toThrow("El título es obligatorio");
  });

  it("debe lanzar un error si la descripción está vacía", async () => {
    const ticket: Ticket = {
      title: "Algún título",
      description: "   ",
      type: "FEATURE",
      priority: "HIGH",
    };

    await expect(useCase.execute(ticket)).rejects.toThrow("La descripción es obligatoria");
  });

  it("debe llamar al repositorio con los datos correctos y retornar éxito", async () => {
    const ticket: Ticket = {
      title: "Nuevo Error",
      description: "No carga la página",
      type: "BUG",
      priority: "HIGH",
      metadata: { path: "/sales" },
    };

    const result = await useCase.execute(ticket);

    expect(mockRepository.create).toHaveBeenCalledWith(ticket);
    expect(result).toEqual({ id: "notion-id", url: "http://notion.so/page" });
  });
});
