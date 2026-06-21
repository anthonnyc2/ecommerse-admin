import { IBotRepository } from "../domain/repositories/IBotRepository";
import { BotStats } from "../domain/entities/BotAnalytics";

export type { BotStats };

export class GetBotStats {
  constructor(private readonly botRepository: IBotRepository) {}

  async execute(startDate: string, endDate: string): Promise<BotStats> {
    return this.botRepository.getBotStats({ startDate, endDate });
  }
}
