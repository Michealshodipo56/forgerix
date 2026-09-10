import fs from "fs";
import path from "path";

function findAgentPromptDir(): string | null {
  const candidates = new Set<string>();

  candidates.add(process.cwd());
  candidates.add(path.resolve(process.cwd(), ".."));
  candidates.add(path.resolve(process.cwd(), "../.."));
  candidates.add(path.resolve(process.cwd(), "../../.."));

  candidates.add(__dirname);
  candidates.add(path.resolve(__dirname, ".."));
  candidates.add(path.resolve(__dirname, "../.."));
  candidates.add(path.resolve(__dirname, "../../.."));
  candidates.add(path.resolve(__dirname, "../../../.."));
  candidates.add(path.resolve(__dirname, "../../../../.."));
  candidates.add(path.resolve(__dirname, "../../../../../.."));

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
 * Accepts the filename with or without its extension — tries an exact
 * match first, then falls back to appending ".md".
 */
export function loadAgentPrompt(fileName: string): string | null {
  const promptDir = findAgentPromptDir();
  if (!promptDir) return null;

  const candidates = [fileName];
  if (!path.extname(fileName)) {
    candidates.push(`${fileName}.md`);
  }

  for (const candidate of candidates) {
    const promptPath = path.join(promptDir, candidate);
    if (fs.existsSync(promptPath)) {
      return fs.readFileSync(promptPath, "utf-8");
    }
  }

  return null;
}
