export type BotEventType =
  | "checkout_started"
  | "human_requested"
  | "product_queried"
  | "recommendation_shown"
  | "ad_interaction";

export interface BotEvent {
  id: string;
  sessionId: string;
  remoteJid: string;
  eventType: BotEventType;
  metadata: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface BotStats {
  totalConversations: number;
  totalBotMessages: number;
  checkoutsStarted: number;
  conversionRate: number;
  humanHandoffs: number;
  handoffRate: number;
  adDrivenConversations: number;
  topQueriedProducts: { productName: string; count: number }[];
  dailyTrend: { date: string; conversations: number }[];
}
