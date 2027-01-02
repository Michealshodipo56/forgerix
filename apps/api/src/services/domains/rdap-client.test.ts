import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("authoritative RDAP checks", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("only accepts a matching domain object or genuine RDAP 404", async () => {
    vi.stubGlobal("fetch", vi.fn((input: string) => {
      if (input.includes("data.iana.org")) return new Response(JSON.stringify({ services: [] }));
      if (input.endsWith("/example.com")) return new Response(JSON.stringify({
        objectClassName: "domain", ldhName: "EXAMPLE.COM",
      }));
      if (input.endsWith("/available.com")) return new Response(JSON.stringify({ errorCode: 404 }), { status: 404 });
      if (input.endsWith("/gateway.com")) return new Response("<h1>Not found</h1>", { status: 404 });
      if (input.endsWith("/wrong.com")) return new Response(JSON.stringify({ objectClassName: "domain", ldhName: "other.com" }));
      return new Response("Too Many Requests", { status: 429 });
    }));
    const { checkDomainsAvailability } = await import("./rdap-client");
    const results = await checkDomainsAvailability(["example.com", "available.com", "gateway.com", "wrong.com", "limited.com", "unsupported.invalid"]);
    expect(results.map(x => x.status)).toEqual(["registered", "available", "unverified", "unverified", "unverified", "unverified"]);
  });

  it("does not infer subdomain or invalid-name availability", async () => {
    const { isSearchDomain } = await import("./rdap-client");
    expect(isSearchDomain("example.com")).toBe(true);
    expect(isSearchDomain(" sub.example.com ")).toBe(false);
    expect(isSearchDomain("-invalid.com")).toBe(false);
    expect(isSearchDomain("invalid-.com")).toBe(false);
    expect(isSearchDomain("a".repeat(64) + ".com")).toBe(false);
  });

  it("does not guess unsupported registry endpoints", async () => {
    const fetch = vi.fn(() => new Response(JSON.stringify({ services: [] })));
    vi.stubGlobal("fetch", fetch);
    const { checkDomainsAvailability } = await import("./rdap-client");
    const results = await checkDomainsAvailability(["example.io","example.co"]);
    expect(results.map(x => x.status)).toEqual(["unverified","unverified"]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
