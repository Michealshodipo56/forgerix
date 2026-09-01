import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

function getModuleDirectory(): string | null {
  try {
    return path.dirname(fileURLToPath(import.meta.url));
  } catch {
    return typeof __dirname !== "undefined" ? __dirname : null;
  }
}

function findAgentPromptDir(): string | null {
  const candidates = new Set<string>();

  candidates.add(process.cwd());
  candidates.add(path.resolve(process.cwd(), ".."));
  candidates.add(path.resolve(process.cwd(), "../.."));
  candidates.add(path.resolve(process.cwd(), "../../.."));

  const moduleDir = getModuleDirectory();
  if (moduleDir) {
    candidates.add(moduleDir);
    candidates.add(path.resolve(moduleDir, ".."));
    candidates.add(path.resolve(moduleDir, "../.."));
    candidates.add(path.resolve(moduleDir, "../../.."));
    candidates.add(path.resolve(moduleDir, "../../../.."));
    candidates.add(path.resolve(moduleDir, "../../../../.."));
  }

  for (const base of candidates) {
    const promptDir = path.join(base, "AgentPrompt");
    if (fs.existsSync(promptDir) && fs.statSync(promptDir).isDirectory()) {
      return promptDir;
    }
  }

  return null;
}

/**
 * Load an agent system prompt from the repo-level AgentPrompt folder.
 */
export function loadAgentPrompt(fileName: string): string | null {
  const promptDir = findAgentPromptDir();
  if (!promptDir) return null;

  const promptPath = path.join(promptDir, fileName);
  if (!fs.existsSync(promptPath)) return null;

  return fs.readFileSync(promptPath, "utf-8");
}
