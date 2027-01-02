import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDirectDomainSearch } from "../src/lib/directDomainSearch.ts";

test("checks the exact typed domain instead of mutating its name", () => {
  const full = parseDirectDomainSearch(" Example.COM ", ".io");
  assert.equal(full.domains[0], "example.com");
  assert.equal(full.tld, ".com");
  assert.equal(full.domains.length, 6);
  assert.equal(new Set(full.domains).size, 6);
  assert.equal(parseDirectDomainSearch("google", ".dev").domains[0], "google.dev");
});

test("does not silently turn invalid or unsupported input into a different domain", () => {
  for (const input of ["https://example.com", "sub.example.com", "foo bar", "-invalid", "name.invalid", "a".repeat(64)]) {
    assert.equal(parseDirectDomainSearch(input, ".com"), null);
  }
});
