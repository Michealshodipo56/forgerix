import { readFile } from "node:fs/promises";
import { create, openSync, type Font } from "fontkit";
import { lexer, type Token, type Tokens } from "marked";
import PDFDocument from "pdfkit";
import { decompress } from "wawoff2";

import type { DocumentExportData, ExportOptions, ProjectExportData } from "./types";

// These bounds are intentionally independent of AI quotas. Oversized projects
// fail clearly, rather than returning partial exports or exhausting a small host.
export const MAX_PDF_SOURCE_BYTES = 750_000;
const MAX_PDF_PAGES = 300;
const MAX_PDF_BYTES = 20 * 1024 * 1024;
const MAX_DOCUMENTS = 64;
const MAX_NESTING = 12;
const FONT_PATHS = {
  Body: require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans.ttf"),
  Bold: require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf"),
  Italic: require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Oblique.ttf"),
  Code: require.resolve("dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf"),
  Emoji: require.resolve("@fontsource/noto-emoji/files/noto-emoji-emoji-400-normal.woff2"),
  Symbols: require.resolve("@fontsource/noto-sans-symbols-2/files/noto-sans-symbols-2-symbols-400-normal.woff2"),
} as const;

type FontName = keyof typeof FONT_PATHS;
type Pdf = PDFKit.PDFDocument;
const fontCache = new Map<FontName, Font>();
const decodedFonts = new Map<FontName, Buffer>();
async function prepareFonts(): Promise<void> {
  // Embed ordinary TrueType outlines. The packaged WOFF2 files remain
  // immutable; decoding occurs locally, once per process, with no network.
  for (const name of ["Emoji", "Symbols"] as const) {
    if (!decodedFonts.has(name)) {
      decodedFonts.set(name, Buffer.from(await decompress(await readFile(FONT_PATHS[name]))));
    }
  }
}
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function fontInfo(name: FontName): Font {
  const cached = fontCache.get(name);
  if (cached) return cached;
  const buffer = decodedFonts.get(name);
  const font = buffer ? create(buffer) : openSync(FONT_PATHS[name]);
  if (!("hasGlyphForCodePoint" in font)) throw new Error("Invalid PDF font configuration.");
  fontCache.set(name, font);
  return font;
}

function supports(name: FontName, grapheme: string): boolean {
  const font = fontInfo(name);
  return [...grapheme].every(character => {
    const cp = character.codePointAt(0) ?? 0;
    // Newlines, tabs, combining variation selectors and joiners shape or
    // position adjacent glyphs rather than displaying independently.
    return cp === 9 || cp === 10 || cp === 13 || cp === 0x200d ||
      cp === 0xfe0e || cp === 0xfe0f || font.hasGlyphForCodePoint(cp);
  });
}

interface FontRun { font: FontName; text: string }
function fontRuns(text: string, preferred: FontName): FontRun[] {
  const runs: FontRun[] = [];
  // A grapheme cluster stays together (including emoji sequences and accent
  // marks). If a character cannot be represented, fail rather than silently
  // drop it. Markdown/ZIP remain exact, font-independent export options.
  const candidates: FontName[] = [...new Set<FontName>([preferred, "Body", "Emoji", "Symbols"])];
  for (const { segment } of segmenter.segment(text)) {
    const font = candidates.find(name => supports(name, segment));
    if (!font) {
      const value = [...segment].map(ch => "U+" + (ch.codePointAt(0) ?? 0).toString(16).toUpperCase()).join(" ");
      throw new Error(`PDF font cannot represent ${value}. Export Markdown or ZIP for exact source text.`);
    }
    const previous = runs.at(-1);
    if (previous?.font === font) previous.text += segment;
    else runs.push({ font, text: segment });
  }
  return runs;
}

function margin(value?: string): number {
  if (!value) return 54;
  const match = /^([\d.]+)\s*(in|cm|mm|pt|px)?$/i.exec(value.trim());
  if (!match) throw new Error("Invalid PDF margin. Use a measurement such as 0.75in or 54pt.");
  const amount = Number(match[1]);
  const unit = (match[2] || "pt").toLowerCase();
  const factor = { in: 72, cm: 72 / 2.54, mm: 72 / 25.4, px: 0.75, pt: 1 }[unit] ?? 1;
  const points = amount * factor;
  if (!Number.isFinite(points) || points < 28 || points > 110) {
    throw new Error("PDF margins must be between 28 and 110 points.");
  }
  return points;
}

function sourceBytes(data: ProjectExportData): number {
  return Buffer.byteLength(data.project.title + data.project.description + JSON.stringify(data.project.techPreferences ?? {})) +
    data.documents.reduce((total, doc) => total + Buffer.byteLength(doc.title + doc.content + doc.type), 0);
}

// Marked escapes inline token text for HTML. Decode once before rendering
// into our own safe output format (which performs its own escaping).
function decodeInlineText(value: string): string {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'" };
  return value.replace(/&(amp|lt|gt|quot|#39|apos);/g, (entity, key: string) => entities[key] ?? entity);
}
type TokenRecord = Token & { text?: string; tokens?: Token[]; href?: string; raw?: string };
function inline(tokens: Token[] | undefined, fallback = ""): string {
  if (!tokens?.length) return fallback;
  return tokens.map(item => {
    const token = item as TokenRecord;
    switch (token.type) {
      case "br": return "\n";
      case "link": {
        const label = inline(token.tokens, token.text);
        return token.href && label !== token.href ? `${label} (${token.href})` : label;
      }
      case "image": return `[Image: ${token.text ?? ""}${token.href ? " (" + token.href + ")" : ""}]`;
      case "html": return token.raw ?? token.text ?? "";
      default: return token.tokens?.length ? inline(token.tokens, token.text ?? "") : decodeInlineText(token.text ?? token.raw ?? "");
    }
  }).join("");
}

class ProjectPdfLayout {
  private pages = 0;
  private readonly dark: boolean;
  private readonly ink: string;
  private readonly muted: string;
  private readonly accent: string;
  private readonly border: string;
  private readonly panel: string;
  constructor(private readonly pdf: Pdf, options: ExportOptions) {
    this.dark = options.theme === "dark";
    this.ink = this.dark ? "#e6ebf5" : "#253244";
    this.muted = this.dark ? "#b6c4d9" : "#59677d";
    this.accent = this.dark ? "#a3c0ff" : "#284e91";
    this.border = this.dark ? "#43516b" : "#d1d9e5";
    this.panel = this.dark ? "#26334a" : "#eff3f9";
    for (const name of Object.keys(FONT_PATHS) as FontName[]) pdf.registerFont(name, decodedFonts.get(name) ?? FONT_PATHS[name]);
    pdf.on("pageAdded", () => {
      if (++this.pages > MAX_PDF_PAGES) throw new Error("PDF has too many pages. Export fewer documents or use ZIP.");
      if (this.dark) pdf.save().rect(0, 0, pdf.page.width, pdf.page.height).fill("#111827").restore();
      pdf.fillColor(this.ink);
    });
    pdf.addPage();
  }

  private width(indent = 0): number {
    return this.pdf.page.width - this.pdf.page.margins.left - this.pdf.page.margins.right - indent;
  }

  private pageSpace(): number {
    return this.pdf.page.height - this.pdf.page.margins.bottom - this.pdf.y;
  }

  private ensure(height: number): void {
    if (this.pageSpace() < height) this.pdf.addPage();
  }

  private text(text: string, font: FontName = "Body", size = 10.5, indent = 0, color = this.ink, gap = 0.55): void {
    if (!text) return;
    const runs = fontRuns(text.replace(/\t/g, "    "), font);
    const x = this.pdf.page.margins.left + indent;
    this.pdf.x = x;
    this.pdf.fillColor(color).fontSize(size);
    for (let i = 0; i < runs.length; i++) {
      const run = runs[i];
      this.pdf.font(run.font).text(run.text, { width: this.width(indent), lineGap: size * 0.2, continued: i < runs.length - 1 });
    }
    this.pdf.x = this.pdf.page.margins.left;
    if (gap) this.pdf.moveDown(gap);
  }

  private heading(text: string, size: number, indent = 0): void {
    this.ensure(size * 2.8 + 35);
    this.text(text, "Bold", size, indent, this.accent, 0.55);
  }

  private line(indent = 0): void {
    this.ensure(14);
    const x = this.pdf.page.margins.left + indent;
    this.pdf.save().moveTo(x, this.pdf.y).lineTo(x + this.width(indent), this.pdf.y)
      .lineWidth(0.65).strokeColor(this.border).stroke().restore();
    this.pdf.y += 11;
  }

  private table(token: Tokens.Table, indent: number): void {
    const headers = token.header.map(cell => inline(cell.tokens, cell.text));
    const rows = token.rows.map(row => row.map(cell => inline(cell.tokens, cell.text)));
    const cellWidth = this.width(indent) / Math.max(1, headers.length);
    const tableAsFields = (cells: string[]) => {
      this.ensure(25);
      cells.forEach((cell, index) => {
        this.text(`${headers[index] || "Column " + (index + 1)}: ${cell}`, "Body", 10, indent + 8, this.ink, 0.2);
      });
      this.line(indent);
    };
    const allCells = [headers, ...rows].flat();
    // Wide tables, exceptionally tall cells, or mixed-script text need flexible
    // flow. Preserve every field and make it readable instead of clipping it.
    if (cellWidth < 65 || allCells.some(cell => fontRuns(cell, "Body").some(run => run.font !== "Body"))) {
      this.text("Table: " + headers.join(" | "), "Bold", 10.5, indent, this.accent, 0.2);
      rows.forEach(tableAsFields);
      return;
    }
    const pad = 6;
    const height = (cells: string[], header: boolean) => {
      this.pdf.font(header ? "Bold" : "Body").fontSize(9);
      return Math.max(14, ...cells.map(cell => this.pdf.heightOfString(cell || " ", { width: cellWidth - 2 * pad, lineGap: 1.8 }))) + 2 * pad;
    };
    const headerHeight = height(headers, true);
    const maxRow = this.pdf.page.height - this.pdf.page.margins.top - this.pdf.page.margins.bottom - headerHeight;
    if (headerHeight > maxRow || rows.some(row => height(row, false) > maxRow)) {
      this.text("Table: " + headers.join(" | "), "Bold", 10.5, indent, this.accent, 0.2);
      rows.forEach(tableAsFields);
      return;
    }
    const drawRow = (cells: string[], header: boolean) => {
      const rowHeight = height(cells, header);
      const x = this.pdf.page.margins.left + indent;
      const y = this.pdf.y;
      for (let index = 0; index < headers.length; index++) {
        this.pdf.save().rect(x + index * cellWidth, y, cellWidth, rowHeight);
        if (header) this.pdf.fillAndStroke(this.panel, this.border);
        else this.pdf.lineWidth(0.5).stroke(this.border);
        this.pdf.restore();
        this.pdf.font(header ? "Bold" : "Body").fontSize(9).fillColor(this.ink)
          .text(cells[index] || " ", x + index * cellWidth + pad, y + pad, { width: cellWidth - 2 * pad, lineGap: 1.8 });
      }
      this.pdf.y = y + rowHeight;
      this.pdf.x = x;
    };
    this.ensure(headerHeight + (rows.length ? height(rows[0], false) : 0));
    drawRow(headers, true);
    for (const row of rows) {
      if (this.pageSpace() < height(row, false)) {
        this.pdf.addPage();
        drawRow(headers, true);
      }
      drawRow(row, false);
    }
    this.pdf.x = this.pdf.page.margins.left;
    this.pdf.moveDown(1);
  }

  private blocks(tokens: Token[], indent = 0, depth = 0): void {
    if (depth > MAX_NESTING) throw new Error("PDF content is nested too deeply. Export Markdown or ZIP.");
    const nest = Math.min(indent + 12, 60);
    for (const item of tokens) {
      const token = item as TokenRecord;
      switch (token.type) {
        case "space": this.pdf.moveDown(0.15); break;
        case "heading": {
          const heading = token as Tokens.Heading;
          this.heading(inline(heading.tokens, heading.text), [20, 16, 13, 11.5, 11, 10.5][Math.min(heading.depth, 6) - 1], indent);
          break;
        }
        case "paragraph":
        case "text": this.text(inline(token.tokens, token.text ?? token.raw), "Body", 10.5, indent); break;
        case "hr": this.line(indent); break;
        case "code": {
          const code = token as Tokens.Code;
          if (code.lang) this.text(code.lang, "Bold", 8.5, indent, this.accent, 0.1);
          this.text(code.text, "Code", 9, indent + 7, this.ink, 0.8);
          break;
        }
        case "blockquote": {
          const quote = token as Tokens.Blockquote;
          this.text("Quote", "Italic", 9, indent, this.muted, 0.1);
          this.blocks(quote.tokens, nest, depth + 1);
          break;
        }
        case "list": {
          const list = token as Tokens.List;
          let index = Number(list.start) || 1;
          for (const entry of list.items) {
            const prefix = list.ordered ? `${index++}.` : "•";
            const task = entry.task ? (entry.checked ? "[x] " : "[ ] ") : "";
            this.ensure(18);
            const [first, ...remaining] = entry.tokens;
            if (first && ["text", "paragraph"].includes(first.type)) {
              const content = first as TokenRecord;
              this.text(`${prefix} ${task}${inline(content.tokens, content.text ?? content.raw)}`, "Body", 10.5, nest, this.ink, 0.2);
              this.blocks(remaining, nest, depth + 1);
            } else {
              this.text(prefix + " " + task, "Body", 10.5, nest, this.ink, 0.2);
              this.blocks(entry.tokens, nest, depth + 1);
            }
          }
          this.pdf.moveDown(0.35);
          break;
        }
        case "table": this.table(token as Tokens.Table, indent); break;
        default: this.text(token.raw ?? token.text ?? "", "Body", 10.5, indent);
      }
    }
  }

  renderSingle(document: DocumentExportData): void {
    const tokens = lexer(document.content, { gfm: true });
    const first = tokens.find(token => token.type !== "space");
    if (first?.type !== "heading" || (first as Tokens.Heading).depth !== 1) this.heading(document.title, 24);
    this.blocks(tokens);
  }

  render(data: ProjectExportData, options: ExportOptions): void {
    this.heading(data.project.title || "Untitled project", 24);
    this.line();
    this.text(data.project.description);
    if (options.includeMeta !== false) {
      this.text(`Scale: ${data.project.scaleTarget}  |  Created: ${new Date(data.project.createdAt).toISOString().slice(0, 10)}`, "Body", 9, 0, this.muted);
      if (Object.keys(data.project.techPreferences ?? {}).length) {
        this.text("Technical preferences", "Bold", 11, 0, this.accent);
        this.text(JSON.stringify(data.project.techPreferences, null, 2), "Code", 9, 7);
      }
    }
    for (const document of data.documents) {
      this.ensure(145);
      this.heading(document.title, 18);
      if (options.includeMeta !== false) {
        this.text(`Type: ${document.type}  |  Created: ${new Date(document.createdAt).toISOString().slice(0, 10)}`, "Body", 9, 0, this.muted);
      }
      // Lexer only: no DOM, executable HTML, fetch, network, browser or scripts.
      this.blocks(lexer(document.content, { gfm: true }));
      this.line();
    }
    if (options.includeMeta !== false) {
      this.text(`Generated by Forgerix on ${new Date(data.metadata.exportedAt).toISOString().slice(0, 10)}`, "Italic", 9, 0, this.muted);
    }
  }
}

let exporting = false;
/** Browser-free, bounded PDF generation. Nothing is saved unless all pages
 * and glyphs have rendered successfully; Markdown source is never fetched. */
export async function renderProjectPdf(data: ProjectExportData, options: ExportOptions): Promise<Buffer> {
  if (data.documents.length > MAX_DOCUMENTS || sourceBytes(data) > MAX_PDF_SOURCE_BYTES) {
    throw new Error("PDF is too large. Export fewer documents or use Markdown or ZIP.");
  }
  return renderPdf(data.project.title, options, layout => layout.render(data, options));
}

/** Export exactly the saved document, not its entire project or metadata. */
export async function renderDocumentPdf(document: DocumentExportData): Promise<Buffer> {
  if (Buffer.byteLength(document.title + document.content) > MAX_PDF_SOURCE_BYTES) throw new Error("PDF is too large. Download the Markdown source or Word document.");
  return renderPdf(document.title, { format: "pdf", paperSize: "A4", includeMeta: false }, layout => layout.renderSingle(document));
}

async function renderPdf(title: string, options: ExportOptions, render: (layout: ProjectPdfLayout) => void): Promise<Buffer> {
  if (exporting) throw new Error("Another PDF export is currently being prepared. Please retry shortly.");
  exporting = true;
  try {
    await prepareFonts();
    const pdf = new PDFDocument({
      size: options.paperSize ?? "A4", autoFirstPage: false, bufferPages: false,
      margins: {
        top: margin(options.margins?.top), bottom: margin(options.margins?.bottom),
        left: margin(options.margins?.left), right: margin(options.margins?.right),
      },
      info: { Title: title, Author: "Forgerix" },
    });
    let bytes = 0;
    const chunks: Buffer[] = [];
    const complete = new Promise<Buffer>((resolve, reject) => {
      pdf.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > MAX_PDF_BYTES) {
          pdf.destroy(new Error("PDF output exceeds the size limit. Export fewer documents."));
          return;
        }
        chunks.push(chunk);
      });
      pdf.once("error", reject);
      pdf.once("end", () => resolve(Buffer.concat(chunks)));
    });
    try {
      render(new ProjectPdfLayout(pdf, options));
      pdf.end();
      return await complete;
    } catch (error) {
      pdf.destroy();
      // The PDF is intentionally discarded. No partial file is returned.
      void complete.catch(() => undefined);
      throw error;
    }
  } finally {
    exporting = false;
  }
}
