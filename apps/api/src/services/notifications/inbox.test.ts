import { beforeEach, describe, expect, it, vi } from "vitest";

import { recordGenerationNotification } from "./inbox";

const query = vi.hoisted(() =>
  vi.fn<[sql: string, params: unknown[]], Promise<{ rows: unknown[][] }>>(),
);

vi.mock("../../db", async () => {
  const { drizzle } = await import("drizzle-orm/pg-proxy");
  return { db: drizzle((sql, params) => query(sql, params)) };
});

const input = {
  jobId: "411c34e0-3116-450f-95fd-d07cdbe9e8cf",
  projectId: "65db6b02-cc34-41c2-ae5c-ca12b853c88a",
  userId: "notification-account",
};

describe("terminal generation notification", () => {
  beforeEach(() => query.mockReset());

  it("records a single account result keyed by the generation job", async () => {
    query
      .mockResolvedValueOnce({ rows: [["Library prototype", null]] })
      .mockResolvedValueOnce({ rows: [] });

    await recordGenerationNotification({ ...input, status: "completed" });

    const [insertSql, insertParams] = query.mock.calls[1];
    expect(insertSql).toContain('on conflict ("id") do nothing');
    expect(insertParams).toEqual(
      expect.arrayContaining([
        input.jobId,
        input.userId,
        "Blueprint ready",
        "“Library prototype” is ready to review.",
        `/dashboard/projects/${input.projectId}`,
      ]),
    );
  });

  it("honors the account's generation notification preference", async () => {
    query.mockResolvedValueOnce({
      rows: [["Library prototype", { generationComplete: false }]],
    });

    await recordGenerationNotification({ ...input, status: "failed" });

    expect(query).toHaveBeenCalledTimes(1);
  });

  it("points an interrupted generation to the project's retry screen", async () => {
    query
      .mockResolvedValueOnce({ rows: [["Library prototype", {}]] })
      .mockResolvedValueOnce({ rows: [] });

    await recordGenerationNotification({ ...input, status: "failed" });

    expect(query.mock.calls[1]?.[1]).toEqual(
      expect.arrayContaining([
        "Blueprint generation stopped",
        `/dashboard/projects/new?project=${input.projectId}`,
      ]),
    );
  });
});
