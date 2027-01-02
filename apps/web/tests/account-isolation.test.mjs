import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  accountStorageKey, readAccountValue, writeAccountValue,
} from "../src/lib/accountStorage.ts";

test("device storage is keyed to a signed-in account and never adopts legacy values", () => {
  const local = new Map([["watchlist", JSON.stringify(["private-a.example"])]]);
  const session = new Map();
  const storage = (map) => ({
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
  });
  globalThis.window = { localStorage: storage(local), sessionStorage: storage(session) };
  try {
    assert.equal(readAccountValue("local", "watchlist", "A"), null);
    assert.equal(readAccountValue("local", "watchlist", "B"), null);
    assert.equal(accountStorageKey("watchlist", null), null);
    writeAccountValue("local", "watchlist", "A", "saved A");
    writeAccountValue("local", "watchlist", "B", "saved B");
    writeAccountValue("local", "watchlist", undefined, "anonymous");
    writeAccountValue("session", "running", "A", "job A");
    assert.equal(readAccountValue("local", "watchlist", "A"), "saved A");
    assert.equal(readAccountValue("local", "watchlist", "B"), "saved B");
    assert.equal(readAccountValue("session", "running", "B"), null);
    assert.equal(readAccountValue("session", "running", "A"), "job A");
    assert.equal(local.get("watchlist"), JSON.stringify(["private-a.example"]));
  } finally {
    delete globalThis.window;
  }
});

test("private project detail cannot fall back to a global browser cache", async () => {
  const source = await readFile(new URL("../src/app/(dashboard)/dashboard/projects/[id]/page.tsx", import.meta.url), "utf8");
  assert.ok(!source.includes("promptforge_projects"));
});

test("legacy device-wide API keys are never adopted by the next signed-in account", async () => {
  const source = await readFile(new URL("../src/lib/accountAiKey.ts", import.meta.url), "utf8");
  assert.ok(!source.includes("promptforge_api_keys"));
  assert.ok(!source.includes("localStorage"));
});
