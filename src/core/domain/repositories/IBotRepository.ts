import { BotStats } from "../entities/BotAnalytics";

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface IBotRepository {
  getBotStats(range: DateRange): Promise<BotStats>;
}
