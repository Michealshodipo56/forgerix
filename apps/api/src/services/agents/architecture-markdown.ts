/** Canonical Markdown contract; the older JSON transport has a separate schema. */
export const ARCHITECTURE_SECTIONS = [
  "Architecture Overview", "Architectural Drivers", "System Architecture", "Component Responsibilities",
  "System Data Flow", "Critical Runtime Flows", "Data Architecture", "Authentication & Authorization Architecture",
  "External Integrations", "API & Communication Architecture", "Asynchronous Processing", "Error & Failure Architecture",
  "Security Architecture", "Deployment Architecture", "Observability", "Scalability Considerations",
  "Architecture Decisions & Trade-offs", "Architecture Risks & Open Decisions", "Key Inputs for Downstream Planning",
] as const;

const handoffLabels = [
  "Architectural Style", "Core Components", "Component Responsibilities", "Data Stores", "Communication Patterns",
  "External Integrations", "Critical Runtime Flows", "Authentication & Authorization Model", "Asynchronous Processing",
  "Key Architecture Decisions", "Critical Technical Constraints", "Architecture Risks / Open Decisions",
] as const;

type Section = typeof ARCHITECTURE_SECTIONS[number];

function normalized(text: string): string {
  return text.trim().replace(/[*_#]/g, "").replace(/^\d{1,2}[.)\-:]\s*/, "")
    .replace(/[&/]/g, " and ").replace(/[-–—]/g, " ").replace(/trade\s*offs/gi, "trade offs").replace(/\s+/g, " ").trim().toLowerCase();
}

const sectionNames = new Map(ARCHITECTURE_SECTIONS.map(name => [normalized(name), name]));
const handoffNames = new Map(handoffLabels.map(name => [normalized(name), name]));

export class ArchitectureDocumentFormatError extends Error {
  constructor(readonly diagnostic: "missing-sections" | "empty-sections" | "missing-handoff-fields", readonly missing: readonly string[]) {
    // Only the fixed contract names are included; do not include provider text.
    super(`Architecture document missing or empty section: ${missing.join(", ")}`);
  }
}

/** Ignore fenced code headings while accepting normal ATX heading variants. */
function proseOnly(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  let fence: string | undefined;
  return lines.map(line => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = undefined;
      return " ".repeat(line.length);
    }
    return fence ? " ".repeat(line.length) : line;
  }).join("\n");
}

function substantive(body: string): boolean {
  const meaningful = proseOnly(body).split("\n").filter(line => !/^\s*#{1,6}\s/.test(line))
    .join(" ").replace(/[*_~|\-#`\s]/g, "").trim();
  return /[\p{L}\p{N}]/u.test(meaningful) && !/^(?:n\/?a|tbd|todo|\[.*\])$/i.test(meaningful);
}

export function readArchitectureSections(markdown: string): Map<Section, string> {
  const source = markdown.replace(/\r\n/g, "\n");
  const prose = proseOnly(source);
  const headings = [...prose.matchAll(/^[ \t]{0,3}#{1,4}[ \t]+(.+?)[ \t]*#*[ \t]*$/gm)]
    .flatMap(match => {
      const name = sectionNames.get(normalized(match[1]));
      return name && match.index !== undefined ? [{ name, start: match.index, bodyStart: match.index + match[0].length }] : [];
    });
  const result = new Map<Section, string>();
  headings.forEach((heading, index) => {
    const body = source.slice(heading.bodyStart, headings[index + 1]?.start ?? source.length).trim();
    if (!result.has(heading.name)) result.set(heading.name, body);
  });
  return result;
}

export function readArchitectureHandoff(section: string): Map<string, string> {
  const result = new Map<string, string>();
  let pending: typeof handoffLabels[number] | undefined;
  let value = "";
  const save = () => {
    if (pending && substantive(value)) result.set(pending, value.trim());
  };
  for (const raw of proseOnly(section).split("\n")) {
    const line = raw.trim().replace(/^[-*+]\s+/, "").replace(/^\d+[.)]\s+/, "");
    const table = line.match(/^\|\s*([^|]+)\|\s*([^|]+)\|?/);
    const labelled = line.match(/^(.+?):\s*(.*)$/);
    const match = table ?? labelled;
    const label = match && handoffNames.get(normalized(match[1]));
    if (label && match) {
      save();
      pending = label;
      value = match[2].replace(/^\*+\s*/, "").trim();
    } else if (pending && line) {
      value += "\n" + line;
    }
  }
  save();
  return result;
}

export function validateArchitectureMarkdown(markdown: string): void {
  const sections = readArchitectureSections(markdown);
  const missing = ARCHITECTURE_SECTIONS.filter(name => !sections.has(name));
  if (missing.length) throw new ArchitectureDocumentFormatError("missing-sections", missing);
  const empty = ARCHITECTURE_SECTIONS.filter(name => {
    const body = sections.get(name) ?? "";
    // A meaningful Mermaid flow can stand on its own in the data-flow section.
    return !substantive(body) && !(name === "System Data Flow" && /```mermaid[\s\S]+(?:-->|->>|---)[\s\S]+```/i.test(body));
  });
  if (empty.length) throw new ArchitectureDocumentFormatError("empty-sections", empty);
  const handoff = readArchitectureHandoff(sections.get("Key Inputs for Downstream Planning") ?? "");
  const absent = handoffLabels.filter(name => !handoff.has(name));
  if (absent.length) throw new ArchitectureDocumentFormatError("missing-handoff-fields", absent);
}
