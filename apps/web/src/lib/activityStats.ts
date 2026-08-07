import type { UserProject } from "@/context/ProjectsContext";

export type ActivitySliceId =
  | "projects"
  | "prompts"
  | "domains"
  | "others";

export interface ActivitySlice {
  id: ActivitySliceId;
  label: string;
  count: number;
  color: string;
}

const SLICE_META: Record<
  ActivitySliceId,
  { label: string; color: string }
> = {
  projects: { label: "Project created", color: "#4f46e5" },
  prompts: { label: "Prompt generated", color: "#10b981" },
  domains: { label: "Domain searched", color: "#8b5cf6" },
  others: { label: "Others", color: "#94a3b8" },
};

/**
 * Builds workspace activity counts from real project data:
 * - Project created → number of projects
 * - Prompt generated → ready/generated blueprint documents
 * - Domain searched → domain suggestions saved with projects
 * - Others → drafts, failures, and extra regenerations
 */
export function buildActivitySlices(projects: UserProject[]): {
  slices: ActivitySlice[];
  total: number;
} {
  const projectCreated = projects.length;

  const promptGenerated = projects.reduce(
    (sum, p) =>
      sum +
      p.documents.filter(
        (d) => d.status === "ready" || d.status === "generating",
      ).length,
    0,
  );

  const domainSearched = projects.reduce(
    (sum, p) => sum + (p.domains?.length ?? 0),
    0,
  );

  const others = projects.reduce((sum, p) => {
    let n = 0;
    if (p.status === "draft" || p.status === "failed") n += 1;
    if (p.generationCount > 1) n += p.generationCount - 1;
    n += p.documents.filter((d) => d.status === "pending").length;
    return sum + n;
  }, 0);

  const raw: ActivitySlice[] = [
    {
      id: "projects",
      label: SLICE_META.projects.label,
      count: projectCreated,
      color: SLICE_META.projects.color,
    },
    {
      id: "prompts",
      label: SLICE_META.prompts.label,
      count: promptGenerated,
      color: SLICE_META.prompts.color,
    },
    {
      id: "domains",
      label: SLICE_META.domains.label,
      count: domainSearched,
      color: SLICE_META.domains.color,
    },
    {
      id: "others",
      label: SLICE_META.others.label,
      count: others,
      color: SLICE_META.others.color,
    },
  ];

  const total = raw.reduce((sum, s) => sum + s.count, 0);
  return { slices: raw, total };
}

export function formatActivityCount(n: number): string {
  return n.toLocaleString();
}

export function activityPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}
