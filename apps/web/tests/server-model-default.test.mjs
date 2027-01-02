import assert from "node:assert/strict";
import test from "node:test";
import { pickDefaultModel, providerForModel } from "../src/lib/agentModels.ts";
import { resolveGenerationModels } from "../src/lib/agentPipeline.ts";

const options = { aiProvider: "evomap", enabledAgents: ["analyzer", "prd"], agentModels: {} };
const glm = { id: "server:evomap:evomap-glm-5.1", provider: "evomap", source: "server", modelId: "evomap-glm-5.1" };
const flash = { id: "server:deepseek:deepseek-flash", provider: "deepseek", source: "server", modelId: "deepseek-flash" };
const personal = { id: "account:fixture:personal-model", provider: "openrouter", source: "account", modelId: "personal-model" };
const spoof = { id: "server:evomap:deepseek-flash-preview-unknown", provider: "evomap", source: "server", modelId: "deepseek-flash-preview-unknown" };

test("new project uses the verified platform catalog order, not local guesses", () => {
  assert.equal(resolveGenerationModels([personal, flash, glm], options).aiModel, flash.id);
  assert.equal(resolveGenerationModels([glm, spoof], options).aiModel, glm.id);
  assert.equal(resolveGenerationModels([], options).aiModel, undefined);
  assert.equal(pickDefaultModel([glm.id, spoof.id]), glm.id);
  assert.equal(pickDefaultModel([]), "");
  assert.equal(providerForModel(flash.id), "deepseek");
  assert.equal(providerForModel(personal.id, personal.provider), "openrouter");
});

test("explicit personal and per-agent choices survive platform preference changes", () => {
  const preferred = resolveGenerationModels([personal, flash, glm], {
    ...options, aiModel: personal.id, agentModels: { analyzer: glm.id, prd: personal.id },
  });
  assert.equal(preferred.aiModel, personal.id);
  assert.equal(preferred.aiProvider, personal.provider);
  assert.deepEqual(preferred.agentModels, { analyzer: glm.id, prd: personal.id });
});
