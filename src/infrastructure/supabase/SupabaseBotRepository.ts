import { type SupabaseClient } from "@supabase/supabase-js";
import { IBotRepository, DateRange } from "@/core/domain/repositories/IBotRepository";
import { BotStats } from "@/core/domain/entities/BotAnalytics";

export class SupabaseBotRepository implements IBotRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async getBotStats(range: DateRange): Promise<BotStats> {
    const start = this.toTimestamp(range.startDate, "start");
    const end = this.toTimestamp(range.endDate, "end");

    const [
      totalConversations,
      totalBotMessages,
      eventCounts,
      adDrivenConversations,
      topQueriedProducts,
      dailyTrend,
    ] = await Promise.all([
      this.fetchConversationCount(start, end),
      this.fetchBotMessageCount(start, end),
      this.fetchEventCounts(start, end),
      this.fetchAdDrivenConversations(start, end),
      this.fetchTopQueriedProducts(start, end),
      this.fetchDailyTrend(start, end),
    ]);

    const checkoutsStarted = eventCounts["checkout_started"] ?? 0;
    const humanHandoffs = eventCounts["human_requested"] ?? 0;
    const safeTotal = totalConversations > 0 ? totalConversations : 1;

    return {
      totalConversations,
      totalBotMessages,
      checkoutsStarted,
      conversionRate: (checkoutsStarted / safeTotal) * 100,
      humanHandoffs,
      handoffRate: (humanHandoffs / safeTotal) * 100,
      adDrivenConversations,
      topQueriedProducts,
      dailyTrend,
    };
  }

  private toTimestamp(date: string, position: "start" | "end"): string {
    if (date.length !== 10) return date;
    return position === "start" ? `${date}T00:00:00-04:00` : `${date}T23:59:59.999-04:00`;
  }

  private async fetchConversationCount(start: string, end: string): Promise<number> {
    const { data, error } = await this.supabase
      .from("chat_history")
      .select("session_id")
      .eq("role", "model")
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);
    const unique = new Set((data ?? []).map((r: { session_id: string }) => r.session_id));
    return unique.size;
  }

  private async fetchBotMessageCount(start: string, end: string): Promise<number> {
    const { count, error } = await this.supabase
      .from("chat_history")
      .select("*", { count: "exact", head: true })
      .eq("role", "model")
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);
    return count ?? 0;
  }

  private async fetchEventCounts(start: string, end: string): Promise<Record<string, number>> {
    const { data, error } = await this.supabase
      .from("bot_events")
      .select("event_type")
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);

    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      counts[row.event_type] = (counts[row.event_type] ?? 0) + 1;
    }
    return counts;
  }

  private async fetchAdDrivenConversations(start: string, end: string): Promise<number> {
    const { data, error } = await this.supabase
      .from("bot_events")
      .select("session_id")
      .eq("event_type", "ad_interaction")
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);
    const unique = new Set((data ?? []).map((r: { session_id: string }) => r.session_id));
    return unique.size;
  }

  private async fetchTopQueriedProducts(
    start: string,
    end: string,
  ): Promise<{ productName: string; count: number }[]> {
    const { data, error } = await this.supabase
      .from("bot_events")
      .select("metadata")
      .eq("event_type", "product_queried")
      .gte("created_at", start)
      .lte("created_at", end);

    if (error) throw new Error(error.message);

    const tally: Record<string, number> = {};
    for (const row of data ?? []) {
      const name = (row.metadata as Record<string, string>)?.product_name;
      if (name) tally[name] = (tally[name] ?? 0) + 1;
    }

    return Object.entries(tally)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([productName, count]) => ({ productName, count }));
  }

  private async fetchDailyTrend(
    start: string,
    end: string,
  ): Promise<{ date: string; conversations: number }[]> {
    const { data, error } = await this.supabase
      .from("chat_history")
      .select("session_id, created_at")
      .eq("role", "model")
      .gte("created_at", start)
      .lte("created_at", end)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);

    const dailyMap: Record<string, Set<string>> = {};
    for (const row of data ?? []) {
      const date = (row.created_at as string).slice(0, 10);
      if (!dailyMap[date]) dailyMap[date] = new Set();
      dailyMap[date].add(row.session_id as string);
    }

    return Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, sessions]) => ({ date, conversations: sessions.size }));
  }
}
