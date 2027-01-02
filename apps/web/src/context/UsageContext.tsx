"use client";

import { useAuth } from "@/lib/auth";
import { readAccountValue, writeAccountValue } from "@/lib/accountStorage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { FREE_TIER } from "@/lib/tier";
import {
  estimateTokensFromText,
  formatResetDate,
  nextResetDate,
  type DailyUsage,
} from "@/lib/usageStats";

const STORAGE_KEY = "promptforge_usage";

export interface RecordUsageParams {
  tokens: number;
  tasks: number;
  at?: string | Date;
}

interface UsageState {
  daily: DailyUsage[];
  /** Lifetime / cycle tokens — synced from daily for current month */
  tokensUsed: number;
  cycleMonth: string; // YYYY-MM
}

interface UsageContextType {
  isLoaded: boolean;
  tokensUsed: number;
  tokensLimit: number;
  tokensRemaining: number;
  usagePercent: number;
  planName: string;
  maxProjects: number;
  resetDateLabel: string;
  daily: DailyUsage[];
  recordUsage: (params: RecordUsageParams) => void;
  /** Seed / append usage from project generation text + task count */
  recordGeneration: (opts: {
    documentsText: string;
    taskCount: number;
    at?: string | Date;
  }) => void;
}

const UsageContext = createContext<UsageContextType | undefined>(undefined);

function currentCycleMonth(d = new Date()): string {
  return d.toISOString().slice(0, 7);
}

function toDateKey(at?: string | Date): string {
  const d = at ? new Date(at) : new Date();
  return d.toISOString().slice(0, 10);
}

function sumTokensForMonth(daily: DailyUsage[], month: string): number {
  return daily
    .filter((row) => row.date.startsWith(month))
    .reduce((sum, row) => sum + row.tokens, 0);
}

function loadState(accountId: string | undefined): UsageState {
  try {
    const raw = readAccountValue("local", STORAGE_KEY, accountId);
    if (!raw) {
      return { daily: [], tokensUsed: 0, cycleMonth: currentCycleMonth() };
    }
    const parsed = JSON.parse(raw) as UsageState;
    const month = currentCycleMonth();
    // Soft reset display when calendar month rolls
    const tokensUsed = sumTokensForMonth(parsed.daily ?? [], month);
    return {
      daily: parsed.daily ?? [],
      tokensUsed,
      cycleMonth: month,
    };
  } catch {
    return { daily: [], tokensUsed: 0, cycleMonth: currentCycleMonth() };
  }
}

function persist(accountId: string | undefined, state: UsageState) {
  try {
    writeAccountValue("local", STORAGE_KEY, accountId, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save usage", e);
  }
}

export function UsageProvider({ children }: { children: React.ReactNode }) {
  const accountId = useAuth().user?.id;
  const [state, setState] = useState<UsageState>({
    daily: [],
    tokensUsed: 0,
    cycleMonth: currentCycleMonth(),
  });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setState(loadState(accountId));
    setIsLoaded(true);
  }, [accountId]);

  const recordUsage = useCallback((params: RecordUsageParams) => {
    const key = toDateKey(params.at);
    const tokens = Math.max(0, Math.round(params.tokens));
    const tasks = Math.max(0, Math.round(params.tasks));
    if (tokens === 0 && tasks === 0) return;

    setState((prev) => {
      const month = currentCycleMonth();
      const existing = prev.daily.find((d) => d.date === key);
      const daily = existing
        ? prev.daily.map((d) =>
            d.date === key
              ? { ...d, tokens: d.tokens + tokens, tasks: d.tasks + tasks }
              : d,
          )
        : [...prev.daily, { date: key, tokens, tasks }];

      const next: UsageState = {
        daily,
        cycleMonth: month,
        tokensUsed: sumTokensForMonth(daily, month),
      };
      persist(accountId, next);
      return next;
    });
  }, [accountId]);

  const recordGeneration = useCallback(
    (opts: { documentsText: string; taskCount: number; at?: string | Date }) => {
      const tokens = estimateTokensFromText(opts.documentsText);
      recordUsage({
        tokens,
        tasks: Math.max(1, opts.taskCount),
        at: opts.at,
      });
    },
    [recordUsage],
  );

  const tokensLimit = FREE_TIER.monthlyTokens;
  const tokensRemaining = Math.max(0, tokensLimit - state.tokensUsed);
  const usagePercent =
    tokensLimit > 0
      ? Math.min(100, Math.round((state.tokensUsed / tokensLimit) * 100))
      : 0;

  const value = useMemo<UsageContextType>(
    () => ({
      isLoaded,
      tokensUsed: state.tokensUsed,
      tokensLimit,
      tokensRemaining,
      usagePercent,
      planName: FREE_TIER.name,
      maxProjects: FREE_TIER.maxProjects,
      resetDateLabel: formatResetDate(nextResetDate()),
      daily: state.daily,
      recordUsage,
      recordGeneration,
    }),
    [
      isLoaded,
      state.tokensUsed,
      state.daily,
      tokensLimit,
      tokensRemaining,
      usagePercent,
      recordUsage,
      recordGeneration,
    ],
  );

  return <UsageContext.Provider value={value}>{children}</UsageContext.Provider>;
}

export function useUsage() {
  const ctx = useContext(UsageContext);
  if (!ctx) throw new Error("useUsage must be used within a UsageProvider");
  return ctx;
}
