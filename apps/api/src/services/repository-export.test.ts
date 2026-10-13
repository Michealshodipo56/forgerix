import { describe, expect, it } from "vitest";

import { buildRepositoryFiles, sanitizeRepositoryName } from "./repository-export";

describe("repository export", () => {
  it("creates a provider-safe repository name", () => {
    expect(sanitizeRepositoryName("  My Amazing App!  ")).toBe("My-Amazing-App");
    expect(sanitizeRepositoryName("***")).toBe("promptforge-project");
    expect(sanitizeRepositoryName("a".repeat(120))).toHaveLength(100);
  });

  it("builds a README, document files, and metadata", () => {
    const files = buildRepositoryFiles(
      { id: "project-1", title: "My App", description: "A useful app." },
      [{ title: "Product Requirements", documentType: "prd", content: "The requirements", version: 2 }],
    );
    expect(files.map((file) => file.path)).toEqual([
      "README.md",
      "docs/01-product-requirements.md",
      "promptforge.json",
    ]);
    expect(files[0].content).toContain("[Product Requirements](docs/01-product-requirements.md)");
    expect(files[1].content).toContain("The requirements");
    expect(JSON.parse(files[2].content)).toMatchObject({ projectId: "project-1", documents: [{ type: "prd", version: 2 }] });
  });
});
