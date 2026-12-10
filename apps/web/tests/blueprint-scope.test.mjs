import assert from "node:assert/strict";
import test from "node:test";

import { resolveBlueprintScope } from "../src/lib/agentPipeline.ts";

test("quick scope creates only the three planning documents", () => {
  assert.deepEqual(resolveBlueprintScope("quick", ["api", "architecture", "testing"]), [
    "analyzer", "business_analysis", "prd",
  ]);
});

test("configured scope preserves the selection and includes exactly one initial analysis", () => {
  assert.deepEqual(resolveBlueprintScope("configured", ["architecture", "prd"]), [
    "analyzer", "architecture", "prd",
  ]);
  assert.deepEqual(resolveBlueprintScope("configured", ["analyzer", "testing"]), [
    "analyzer", "testing",
  ]);
  assert.deepEqual(resolveBlueprintScope("configured", []), []);
});
