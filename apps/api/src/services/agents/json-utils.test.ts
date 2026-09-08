import { describe, expect, it } from "vitest";

import { extractJsonObject, repairTruncatedJson } from "./json-utils";

describe("json-utils", () => {
  it("parses clean json", () => {
    const parsed = extractJsonObject(
      '{"project_type":"SaaS","target_users":["devs"]}',
    ) as { project_type: string };
    expect(parsed.project_type).toBe("SaaS");
  });

  it("parses fenced json", () => {
    const parsed = extractJsonObject(
      'Here you go:\n```json\n{"a":1}\n```\n',
    ) as { a: number };
    expect(parsed.a).toBe(1);
  });

  it("repairs truncated object", () => {
    const repaired = repairTruncatedJson(
      '{"project_type":"API","core_features":["Create accounts","Track',
    );
    const parsed = JSON.parse(repaired) as {
      project_type: string;
      core_features: string[];
    };
    expect(parsed.project_type).toBe("API");
    expect(parsed.core_features[0]).toBe("Create accounts");
  });

  it("extracts truncated json via repair", () => {
    const parsed = extractJsonObject(
      '{"description":"A stellar anchor","target_users":["fintech builders"',
    ) as { description: string; target_users: string[] };
    expect(parsed.description).toContain("stellar");
    expect(parsed.target_users.length).toBeGreaterThan(0);
  });
});
