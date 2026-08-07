import type { ChartPeriod } from "./tier";

export interface DailyUsage {
  /** YYYY-MM-DD (UTC date key) */
  date: string;
  tokens: number;
  tasks: number;
}

export interface ChartPoint {
  label: string;
  tokens: number;
  tasks: number;
}

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, n: number): Date {
  const next = new Date(d);
  next.setUTCDate(next.getUTCDate() + n);
  return next;
}

function formatDayLabel(key: string): string {
  const d = new Date(`${key}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function formatMonthLabel(key: string): string {
  const d = new Date(`${key}-01T12:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}

/** Build ordered chart buckets for week / month / year from daily usage. */
export function buildPerformanceSeries(
  daily: DailyUsage[],
  period: ChartPeriod,
  now = new Date(),
): ChartPoint[] {
  const byDate = new Map(daily.map((d) => [d.date, d]));
  const today = startOfUtcDay(now);

  if (period === "week") {
    const points: ChartPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = addDays(today, -i);
      const key = toDateKey(day);
      const row = byDate.get(key);
      points.push({
        label: formatDayLabel(key),
        tokens: row?.tokens ?? 0,
        tasks: row?.tasks ?? 0,
      });
    }
    return points;
  }

  if (period === "month") {
    const points: ChartPoint[] = [];
    for (let i = 29; i >= 0; i--) {
      const day = addDays(today, -i);
      const key = toDateKey(day);
      const row = byDate.get(key);
      points.push({
        label: formatDayLabel(key),
        tokens: row?.tokens ?? 0,
        tasks: row?.tasks ?? 0,
      });
    }
    // Keep chart readable: sample ~7 evenly spaced labels via caller; return all 30 for path
    return points;
  }

  // year → 12 monthly aggregates ending this month
  const points: ChartPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const monthDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    const y = monthDate.getUTCFullYear();
    const m = monthDate.getUTCMonth();
    const prefix = `${y}-${String(m + 1).padStart(2, "0")}`;
    let tokens = 0;
    let tasks = 0;
    for (const row of daily) {
      if (row.date.startsWith(prefix)) {
        tokens += row.tokens;
        tasks += row.tasks;
      }
    }
    points.push({
      label: formatMonthLabel(prefix),
      tokens,
      tasks,
    });
  }
  return points;
}

/** X-axis labels — sparse for month so the UI stays clean. */
export function chartAxisLabels(points: ChartPoint[], period: ChartPeriod): string[] {
  if (period !== "month" || points.length <= 7) {
    return points.map((p) => p.label);
  }
  const indices = [0, 5, 10, 15, 20, 25, points.length - 1];
  return indices.map((i) => points[i]?.label ?? "");
}

export function formatTokenCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

export function estimateTokensFromText(text: string): number {
  // Rough chars→tokens; floor so empty content still counts a base agent cost
  return Math.max(800, Math.ceil(text.length / 4));
}

export interface SvgSeries {
  labels: string[];
  tokenPath: string;
  taskPath: string;
  tokenArea: string;
  taskArea: string;
  tokenDots: { x: number; y: number }[];
  taskDots: { x: number; y: number }[];
  leftAxis: string[];
  rightAxis: string[];
  isFlatDefault: boolean;
}

const CHART = {
  left: 150,
  right: 930,
  top: 40,
  bottom: 240,
  width: 780,
  height: 200,
};

function scaleY(value: number, max: number, invert = false): number {
  const ratio = max <= 0 ? 0.5 : Math.min(1, value / max);
  const y = CHART.bottom - ratio * CHART.height;
  return invert ? y : y;
}

/**
 * Build SVG paths for the performance card.
 * When both series are empty, draws flat mid lines so the card never feels blank.
 */
export function buildChartSvg(points: ChartPoint[], period: ChartPeriod): SvgSeries {
  const labels = chartAxisLabels(points, period);
  const n = points.length;
  if (n === 0) {
    const mid = CHART.top + CHART.height / 2;
    return {
      labels: [],
      tokenPath: `M${CHART.left},${mid} L${CHART.right},${mid}`,
      taskPath: `M${CHART.left},${mid} L${CHART.right},${mid}`,
      tokenArea: "",
      taskArea: "",
      tokenDots: [],
      taskDots: [],
      leftAxis: ["0", "0", "0", "0", "0"],
      rightAxis: ["0", "0", "0", "0", "0"],
      isFlatDefault: true,
    };
  }

  const maxTokens = Math.max(...points.map((p) => p.tokens), 0);
  const maxTasks = Math.max(...points.map((p) => p.tasks), 0);
  const isFlatDefault = maxTokens === 0 && maxTasks === 0;

  // Flat default: both lines sit mid-chart
  const tokenMax = isFlatDefault ? 1 : Math.max(maxTokens * 1.15, 1);
  const taskMax = isFlatDefault ? 1 : Math.max(maxTasks * 1.15, 1);

  const xs = points.map((_, i) =>
    n === 1 ? (CHART.left + CHART.right) / 2 : CHART.left + (i / (n - 1)) * CHART.width,
  );

  const tokenYs = points.map((p) =>
    isFlatDefault ? CHART.top + CHART.height * 0.55 : scaleY(p.tokens, tokenMax),
  );
  const taskYs = points.map((p) =>
    isFlatDefault ? CHART.top + CHART.height * 0.45 : scaleY(p.tasks, taskMax),
  );

  const linePath = (ys: number[]) =>
    ys.map((y, i) => `${i === 0 ? "M" : "L"}${xs[i]},${y}`).join(" ");

  const areaPath = (ys: number[]) => {
    const line = linePath(ys);
    return `${line} L${xs[n - 1]},${CHART.bottom} L${xs[0]},${CHART.bottom} Z`;
  };

  const formatAxis = (max: number, isTokens: boolean): string[] => {
    if (isFlatDefault) {
      return isTokens ? ["—", "—", "—", "—", "0"] : ["—", "—", "—", "—", "0"];
    }
    const steps = [1, 0.75, 0.5, 0.25, 0];
    return steps.map((s) => {
      const v = max * s;
      if (isTokens) return formatTokenCount(v);
      return v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(Math.round(v));
    });
  };

  // For month charts with many points, only show dots on sampled indices
  const dotIndices =
    period === "month" && n > 10
      ? [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4), n - 1]
      : points.map((_, i) => i);

  return {
    labels,
    tokenPath: linePath(tokenYs),
    taskPath: linePath(taskYs),
    tokenArea: isFlatDefault ? "" : areaPath(tokenYs),
    taskArea: isFlatDefault ? "" : areaPath(taskYs),
    tokenDots: dotIndices.map((i) => ({ x: xs[i], y: tokenYs[i] })),
    taskDots: dotIndices.map((i) => ({ x: xs[i], y: taskYs[i] })),
    leftAxis: formatAxis(tokenMax, true),
    rightAxis: formatAxis(taskMax, false),
    isFlatDefault,
  };
}

export function nextResetDate(from = new Date()): Date {
  return new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
}

export function formatResetDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
