import { lexer, type Token, type Tokens } from "marked";

export interface TocItem { id: string; level: number; text: string }
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function slugify(text: string): string { return text.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-"); }
function uniqueId(base: string, used: Map<string, number>): string {
  const slug = base || "section"; const count = used.get(slug) ?? 0; used.set(slug, count + 1); return count === 0 ? slug : `${slug}-${count}`;
}
const escapedRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Highlight only literal text before escaping it. Never rewrite HTML tags. */
function textHtml(text: string, query: string): string {
  if (!query.trim()) return escapeHtml(text);
  const regex = new RegExp(escapedRegex(query), "gi"); let end = 0; let html = "";
  for (const match of text.matchAll(regex)) { const index = match.index; html += escapeHtml(text.slice(end, index)) + `<mark class="search-highlight">${escapeHtml(match[0])}</mark>`; end = index + match[0].length; }
  return html + escapeHtml(text.slice(end));
}
// Marked escapes inline token text for HTML. Decode once before rendering
// into our own safe output format (which performs its own escaping).
function decodeInlineText(value: string): string {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'" };
  return value.replace(/&(amp|lt|gt|quot|#39|apos);/g, (entity, key: string) => entities[key] ?? entity);
}
type TextToken = Token & { text?: string; raw?: string; tokens?: Token[]; href?: string };
function plain(tokens: Token[] | undefined, fallback = ""): string {
  return tokens?.length ? tokens.map(item => { const token = item as TextToken; return token.tokens ? plain(token.tokens, token.text) : decodeInlineText(token.text ?? token.raw ?? ""); }).join("") : fallback;
}
function inline(tokens: Token[] | undefined, fallback: string, query: string): string {
  if (!tokens?.length) return textHtml(fallback, query);
  return tokens.map(item => { const token = item as TextToken; const body = () => token.tokens?.length ? inline(token.tokens, token.text ?? "", query) : textHtml(token.type === "html" ? token.raw ?? token.text ?? "" : decodeInlineText(token.text ?? token.raw ?? ""), query);
    switch (token.type) {
      case "strong": return `<strong>${body()}</strong>`;
      case "em": return `<em>${body()}</em>`;
      case "del": return `<del>${body()}</del>`;
      case "codespan": return `<code>${textHtml(decodeInlineText(token.text ?? ""), query)}</code>`;
      case "br": return "<br>";
      case "link": return token.href && /^https?:\/\//i.test(token.href) ? `<a href="${escapeHtml(token.href)}" target="_blank" rel="noopener noreferrer">${body()}</a>` : body();
      // Never fetch remote images or execute model-supplied HTML.
      case "image": return textHtml(`[Image: ${token.text ?? ""}${token.href ? ` (${token.href})` : ""}]`, query);
      default: return body();
    }
  }).join("");
}
function collectHeadings(tokens: Token[], result: TocItem[], used: Map<string, number>): void {
  for (const token of tokens) {
    if (token.type === "heading") {
      const heading = token as Tokens.Heading; const text = plain(heading.tokens, heading.text).trim();
      result.push({ id: uniqueId(slugify(text), used), level: heading.depth, text });
    } else if (token.type === "blockquote") collectHeadings((token as Tokens.Blockquote).tokens, result, used);
    else if (token.type === "list") for (const item of (token as Tokens.List).items) collectHeadings(item.tokens, result, used);
  }
}
export function extractToc(content: string): TocItem[] { const toc: TocItem[] = []; collectHeadings(lexer(content, { gfm: true }), toc, new Map()); return toc; }
export function countSearchMatches(content: string, query: string): number { return query.trim() ? (content.match(new RegExp(escapedRegex(query), "gi")) ?? []).length : 0; }

/** Parse GFM with a lexer, then emit only the known safe document tags. Raw
 * HTML is escaped; no script, remote image, styles or arbitrary attributes. */
export function renderMarkdown(content: string, options: { searchQuery?: string; toc?: TocItem[] } = {}): string {
  const tokens = lexer(content, { gfm: true }); const query = options.searchQuery ?? "";
  const toc = options.toc ?? extractToc(content); let index = 0;
  const used = new Map<string, number>();
  function blocks(items: Token[]): string {
    return items.map(item => { const token = item as TextToken;
      switch (token.type) {
        case "space": return "";
        case "heading": { const h = token as Tokens.Heading; const level = Math.min(6, h.depth); const id = toc[index++]?.id ?? uniqueId(slugify(plain(h.tokens, h.text)), used); return `<h${level} id="${escapeHtml(id)}">${inline(h.tokens, h.text, query)}</h${level}>`; }
        case "paragraph": case "text": return `<p>${inline(token.tokens, token.text ?? token.raw ?? "", query)}</p>`;
        case "code": return `<pre><code>${textHtml(token.text ?? "", query)}</code></pre>`;
        case "blockquote": return `<blockquote>${blocks((token as Tokens.Blockquote).tokens)}</blockquote>`;
        case "hr": return "<hr>";
        case "list": { const list = token as Tokens.List; const tag = list.ordered ? "ol" : "ul"; const start = list.ordered && typeof list.start === "number" && list.start !== 1 ? ` start="${list.start}"` : ""; return `<${tag}${start}>${list.items.map(entry=>`<li>${entry.task ? `<span aria-hidden="true">${entry.checked ? "☑" : "☐"}</span> ` : ""}${blocks(entry.tokens)}</li>`).join("")}</${tag}>`; }
        case "table": { const table = token as Tokens.Table; const row = (cells: Tokens.TableCell[], tag: "th"|"td") => `<tr>${cells.map(cell => `<${tag}${tag === "th" ? ' scope="col"' : ""}>${inline(cell.tokens, cell.text, query)}</${tag}>`).join("")}</tr>`; return `<div class="document-table-wrap" tabindex="0" role="region" aria-label="Document table"><table><thead>${row(table.header,"th")}</thead><tbody>${table.rows.map(cells=>row(cells,"td")).join("")}</tbody></table></div>`; }
        default: return `<p>${textHtml(token.raw ?? token.text ?? "", query)}</p>`;
      }
    }).join("");
  }
  return blocks(tokens);
}
export function highlightRawContent(content: string, query: string): string { return textHtml(content, query); }
