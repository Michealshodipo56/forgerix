import fs from "fs";
import path from "path";

export function loadAgentPrompt(fileName: string): string | null {
  const bases = new Set<string>();
  // Compiled services live inside the active release. Prefer that release
  // over the service working directory, which may contain old prompt files.
  for (const origin of [__dirname, process.cwd()]) {
    let dir = origin;
    for (let depth = 0; depth <= 7; depth++) {
      bases.add(dir);
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  const names = path.extname(fileName) ? [fileName] : [fileName, fileName + ".md"];
  for (const base of bases) {
    for (const name of names) {
      const candidate = path.join(base, "AgentPrompt", name);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return fs.readFileSync(candidate, "utf-8");
      }
    }
  }
  return null;
}
