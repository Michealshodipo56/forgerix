import type { Project } from "@/lib/projects";

export type ActivitySliceId =
  | "projects"
  | "documents"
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
  documents: { label: "Document generated", color: "#10b981" },
  others: { label: "Draft / failed", color: "#94a3b8" },
};

/**
 * Builds workspace activity counts from real project data:
 * - Project created → number of projects
 * - Document generated → real generated document count per project
 * - Draft / failed → projects that haven't completed a successful generation
 */
export function buildActivitySlices(projects: Project[]): {
  slices: ActivitySlice[];
  total: number;
} {
  const projectCreated = projects.length;

  const documentsGenerated = projects.reduce(
    (sum, p) => sum + (p.documentsCount || 0),
    0,
  );

  const others = projects.filter(
    (p) => p.status === "draft" || p.status === "failed",
  ).length;

  const raw: ActivitySlice[] = [
    {
      id: "projects",
      label: SLICE_META.projects.label,
      count: projectCreated,
      color: SLICE_META.projects.color,
    },
    {
      id: "documents",
      label: SLICE_META.documents.label,
      count: documentsGenerated,
      color: SLICE_META.documents.color,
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
