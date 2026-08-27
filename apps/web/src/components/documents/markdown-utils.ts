export interface TocItem {
  id: string;
  level: number;
  text: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function uniqueId(base: string, used: Map<string, number>): string {
  const slug = base || "section";
  const count = used.get(slug) ?? 0;
  used.set(slug, count + 1);
  return count === 0 ? slug : `${slug}-${count}`;
}

function applyInlineFormatting(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, "<code>$1</code>");
}

function highlightSearch(text: string, query: string): string {
  if (!query.trim()) return text;

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  return text.replace(regex, '<mark class="search-highlight">$1</mark>');
}

export function extractToc(content: string): TocItem[] {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();
  let inCodeBlock = false;

  for (const line of content.split("\n")) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = line.match(/^(#{1,4})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const text = match[2].replace(/\*\*|\*/g, "").replace(/`/g, "").trim();
      const id = uniqueId(slugify(text), used);
      toc.push({ id, level, text });
    }
  }

  return toc;
}

export function countSearchMatches(content: string, query: string): number {
  if (!query.trim()) return 0;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "gi");
  return (content.match(regex) ?? []).length;
}

export function renderMarkdown(
  content: string,
  options: { searchQuery?: string; toc?: TocItem[] } = {},
): string {
  const { searchQuery = "", toc = extractToc(content) } = options;
  const tocByIndex = [...toc];
  let tocIndex = 0;

  let inCodeBlock = false;
  const htmlParts: string[] = [];
  let listOpen = false;

  const closeList = () => {
    if (listOpen) {
      htmlParts.push("</ul>");
      listOpen = false;
    }
  };

  for (const rawLine of content.split("\n")) {
    const line = rawLine;

    if (line.trim().startsWith("```")) {
      closeList();
      if (!inCodeBlock) {
        htmlParts.push("<pre><code>");
        inCodeBlock = true;
      } else {
        htmlParts.push("</code></pre>");
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      htmlParts.push(`${escapeHtml(line)}\n`);
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      const rawText = headingMatch[2];
      const item = tocByIndex[tocIndex];
      tocIndex += 1;
      const id = item?.id ?? uniqueId(slugify(rawText), new Map());
      let formatted = applyInlineFormatting(rawText);
      if (searchQuery) formatted = highlightSearch(formatted, searchQuery);
      htmlParts.push(`<h${level} id="${id}">${formatted}</h${level}>`);
      continue;
    }

    const blockquoteMatch = line.match(/^>\s+(.+)$/);
    if (blockquoteMatch) {
      closeList();
      let formatted = applyInlineFormatting(blockquoteMatch[1]);
      if (searchQuery) formatted = highlightSearch(formatted, searchQuery);
      htmlParts.push(`<blockquote>${formatted}</blockquote>`);
      continue;
    }

    const bulletMatch = line.match(/^[*-]\s+(.+)$/);
    if (bulletMatch) {
      if (!listOpen) {
        htmlParts.push("<ul>");
        listOpen = true;
      }
      let formatted = applyInlineFormatting(bulletMatch[1]);
      if (searchQuery) formatted = highlightSearch(formatted, searchQuery);
      htmlParts.push(`<li>${formatted}</li>`);
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (!listOpen) {
        htmlParts.push("<ul>");
        listOpen = true;
      }
      let formatted = applyInlineFormatting(orderedMatch[1]);
      if (searchQuery) formatted = highlightSearch(formatted, searchQuery);
      htmlParts.push(`<li>${formatted}</li>`);
      continue;
    }

    if (line.trim() === "") {
      closeList();
      continue;
    }

    closeList();
    let formatted = applyInlineFormatting(line);
    if (searchQuery) formatted = highlightSearch(formatted, searchQuery);
    htmlParts.push(`<p>${formatted}</p>`);
  }

  closeList();
  if (inCodeBlock) htmlParts.push("</code></pre>");

  return htmlParts.join("");
}

export function highlightRawContent(content: string, query: string): string {
  const escaped = escapeHtml(content);
  if (!query.trim()) return escaped;

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  return escaped.replace(regex, '<mark class="search-highlight">$1</mark>');
}
