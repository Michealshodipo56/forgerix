/** Free-tier limits while on EvoMap (temporary; swap for real billing later). */
export const FREE_TIER = {
  id: "free",
  name: "Free",
  providerLabel: "EvoMap",
  maxProjects: 999,
  monthlyTokens: 5_000_000,
} as const;

export type ChartPeriod = "week" | "month" | "year";

export const CHART_PERIOD_LABELS: Record<ChartPeriod, string> = {
  week: "Weekly",
  month: "Monthly",
  year: "Yearly",
};
