import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workspaces = ["packages/shared", "apps/api", "apps/web"];

export async function collectLintErrors(cwd = root) {
  const snapshots = [];
  for (const workspace of workspaces) {
    // Match npm's workspace working directory so ESLint resolves tsconfig aliases
    // the same way as strict lint. Treat any CLI/configuration failure as fatal.
    const directory = resolve(cwd, workspace);
    const require = createRequire(resolve(directory, "package.json"));
    const cli = resolve(require.resolve("eslint/package.json"), "../bin/eslint.js");
    let output;
    try {
      ({ stdout: output } = await promisify(execFile)(
        process.execPath, [cli, "--format", "json", "--quiet", "src/"],
        { cwd: directory, maxBuffer: 24 * 1024 * 1024 },
      ));
    } catch (error) {
      if (error.code !== 1 || !error.stdout) throw error;
      output = error.stdout;
    }
    snapshots.push(JSON.parse(output));
  }
  const errors = snapshots.flat().flatMap(({ filePath, messages }) => {
    const file = relative(cwd, filePath).split(sep).join("/");
    return messages.filter(({ severity }) => severity === 2).map((diagnostic) => ({
      file,
      fingerprint: `${diagnostic.ruleId ?? "parser"}: ${diagnostic.message}`,
      line: diagnostic.line,
      column: diagnostic.column,
      fatal: diagnostic.fatal ?? false,
    }));
  });
  return errors.sort((a, b) => a.file.localeCompare(b.file) ||
    a.fingerprint.localeCompare(b.fingerprint) || a.line - b.line);
}

export function toBaseline(errors) {
  const byFile = Object.create(null);
  for (const { file, fingerprint, fatal } of errors) {
    if (fatal) throw new Error(`Cannot baseline a parsing failure in ${file}`);
    const fileCounts = byFile[file] ??= Object.create(null);
    fileCounts[fingerprint] = (fileCounts[fingerprint] ?? 0) + 1;
  }
  return byFile;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--snapshot") {
    const baselineRoot = process.argv[3] ? resolve(process.argv[3]) : root;
    process.stdout.write(JSON.stringify(toBaseline(await collectLintErrors(baselineRoot)), null, 2) + "\n");
  } else {
    const path = new URL("./eslint-baseline.json", import.meta.url);
    const baseline = JSON.parse(await readFile(path, "utf8"));
    const errors = await collectLintErrors();
    const counted = Object.create(null);
    let newCount = 0;
    for (const { file, line, column, fingerprint, fatal } of errors) {
      const fileCounts = counted[file] ??= Object.create(null);
      const seen = fileCounts[fingerprint] = (fileCounts[fingerprint] ?? 0) + 1;
      if (fatal || seen > (baseline[file]?.[fingerprint] ?? 0)) {
        console.error(`${file}:${line}:${column} ${fingerprint}`);
        newCount++;
      }
    }
    console.log(`${newCount} new ESLint errors; ${errors.length - newCount} existing errors matched the baseline.`);
    if (newCount) process.exitCode = 1;
  }
}
