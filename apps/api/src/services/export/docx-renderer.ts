import JSZip from "jszip";
import { lexer, type Token, type Tokens } from "marked";

const MAX_SOURCE_BYTES = 750_000;
const MAX_NESTING = 12;
const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const REL = "http://schemas.openxmlformats.org/package/2006/relationships";
const OFFICE_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const CONTENT = "http://schemas.openxmlformats.org/package/2006/content-types";
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function escapeXml(value: string): string {
  if (Array.from(value).some(character => { const code = character.charCodeAt(0); return code < 32 && code !== 9 && code !== 10 && code !== 13; })) throw new Error("Document contains characters that Word cannot represent. Download the Markdown source instead.");
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
// Marked escapes inline token text for HTML. Decode once before rendering
// into our own safe output format (which performs its own escaping).
function decodeInlineText(value: string): string {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'" };
  return value.replace(/&(amp|lt|gt|quot|#39|apos);/g, (entity, key: string) => entities[key] ?? entity);
}
type TextToken = Token & { text?: string; raw?: string; tokens?: Token[]; href?: string };
interface RunStyle { bold?: boolean; italic?: boolean; strike?: boolean; code?: boolean }
function run(text: string, style: RunStyle = {}): string {
  const props = [style.bold ? "<w:b/>" : "", style.italic ? "<w:i/>" : "", style.strike ? "<w:strike/>" : "", style.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:color w:val="354C83"/>' : ""].join("");
  const content = text.split(/(\n|\t)/).map(part => part === "\n" ? "<w:br/>" : part === "\t" ? "<w:tab/>" : `<w:t xml:space="preserve">${escapeXml(part)}</w:t>`).join("");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${content}</w:r>`;
}
function inline(tokens: Token[] | undefined, text = "", style: RunStyle = {}, depth = 0): string {
  if (depth > MAX_NESTING) throw new Error("Document formatting is nested too deeply. Download Markdown instead.");
  if (!tokens?.length) return run(text, style);
  return tokens.map(item => { const token = item as TextToken;
    switch (token.type) {
      case "strong": return inline(token.tokens, token.text, { ...style, bold: true }, depth+1);
      case "em": return inline(token.tokens, token.text, { ...style, italic: true }, depth+1);
      case "del": return inline(token.tokens, token.text, { ...style, strike: true }, depth+1);
      case "codespan": return run(decodeInlineText(token.text ?? ""), { ...style, code: true });
      case "br": return run("\n", style);
      case "link": return inline(token.tokens, token.text, style, depth+1) + (token.href && token.href !== token.text ? run(` (${token.href})`, style) : "");
      case "image": return run(`[Image: ${token.text ?? ""}${token.href ? ` (${token.href})` : ""}]`, style);
      default: return token.tokens ? inline(token.tokens, token.text, style, depth+1) : run(token.type === "html" ? token.raw ?? token.text ?? "" : decodeInlineText(token.text ?? token.raw ?? ""), style);
    }
  }).join("");
}
function paragraph(content: string, style = "Normal", indent = 0): string {
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/>${indent ? `<w:ind w:left="${indent}"/>` : ""}</w:pPr>${content}</w:p>`;
}
function table(token: Tokens.Table): string {
  const cols = Math.max(1, token.header.length); const width = Math.floor(9746 / cols);
  const row = (cells: Tokens.TableCell[], header: boolean) => `<w:tr>${header ? "<w:trPr><w:tblHeader/></w:trPr>" : ""}${cells.map(cell => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${header ? '<w:shd w:fill="E8EEF8"/>' : ""}</w:tcPr>${paragraph(inline(cell.tokens, cell.text, { bold: header }))}</w:tc>`).join("")}</w:tr>`;
  return `<w:tbl><w:tblPr><w:tblStyle w:val="DocumentTable"/><w:tblW w:w="9746" w:type="dxa"/><w:tblLayout w:type="autofit"/></w:tblPr><w:tblGrid>${Array.from({ length: cols }, () => `<w:gridCol w:w="${width}"/>`).join("")}</w:tblGrid>${row(token.header, true)}${token.rows.map(cells => row(cells, false)).join("")}</w:tbl>`;
}
function blocks(tokens: Token[], depth = 0): string {
  if (depth > MAX_NESTING) throw new Error("Document formatting is nested too deeply. Download Markdown instead.");
  return tokens.map(item => { const token = item as TextToken;
    switch (token.type) {
      case "space": return "";
      case "heading": { const heading = token as Tokens.Heading; return paragraph(inline(heading.tokens, heading.text), `Heading${Math.min(6, heading.depth)}`); }
      case "paragraph": case "text": return paragraph(inline(token.tokens, token.text ?? token.raw));
      case "code": return paragraph(run(token.text ?? "", { code: true }), "Code");
      case "blockquote": return paragraph(run((token as Tokens.Blockquote).text ?? ""), "Quote");
      case "hr": return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/></w:pBdr></w:pPr></w:p>';
      case "table": return table(token as Tokens.Table);
      case "list": {
        const list = token as Tokens.List; let index = Number(list.start) || 1;
        return list.items.map(entry => {
          const prefix = (list.ordered ? `${index++}. ` : "• ") + (entry.task ? (entry.checked ? "[x] " : "[ ] ") : "");
          const [first, ...rest] = entry.tokens;
          if (first && (first.type === "text" || first.type === "paragraph")) {
            const value = first as TextToken;
            return paragraph(run(prefix) + inline(value.tokens, value.text ?? value.raw), "ListParagraph", (depth+1)*320) + blocks(rest, depth+1);
          }
          return paragraph(run(prefix), "ListParagraph", (depth+1)*320) + blocks(entry.tokens, depth+1);
        }).join("");
      }
      default: return paragraph(run(token.raw ?? token.text ?? ""));
    }
  }).join("");
}
function style(id: string, name: string, p: string, r: string): string { return `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:pPr>${p}</w:pPr><w:rPr>${r}</w:rPr></w:style>`; }
const styles = `${XML}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="22"/><w:color w:val="253244"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${[40,30,26,24,23,22].map((size,i)=>style(`Heading${i+1}`,`heading ${i+1}`,`<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="${i}"/>`,`<w:b/><w:sz w:val="${size}"/><w:color w:val="284E91"/>`)).join("")}${style("ListParagraph","List Paragraph",'<w:spacing w:after="80"/>',"")}${style("Code","Code",'<w:shd w:fill="F1F4F8"/><w:spacing w:after="140"/>','<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="19"/>')}${style("Quote","Quote",'<w:ind w:left="400"/><w:spacing w:after="140"/>','<w:i/><w:color w:val="59677D"/>')}<w:style w:type="table" w:styleId="DocumentTable"><w:name w:val="Document Table"/><w:tblPr><w:tblBorders>${["top","left","bottom","right","insideH","insideV"].map(edge=>`<w:${edge} w:val="single" w:sz="4" w:color="CBD5E1"/>`).join("")}</w:tblBorders><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>`;

/** Creates an editable Word Open XML document entirely from the saved source. No AI, browser, remote assets or conversion service. */
export async function renderDocumentDocx(title: string, markdown: string): Promise<Buffer> {
  if (Buffer.byteLength(title + markdown) > MAX_SOURCE_BYTES) throw new Error("Word document is too large. Download Markdown instead.");
  const tokens = lexer(markdown, { gfm: true });
  const first = tokens.find(token => token.type !== "space");
  const heading = first?.type === "heading" && (first as Tokens.Heading).depth === 1 ? "" : paragraph(run(title), "Heading1");
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `${XML}<Types xmlns="${CONTENT}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
  zip.file("_rels/.rels", `${XML}<Relationships xmlns="${REL}"><Relationship Id="rId1" Type="${OFFICE_REL}/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file("word/_rels/document.xml.rels", `${XML}<Relationships xmlns="${REL}"><Relationship Id="rId1" Type="${OFFICE_REL}/styles" Target="styles.xml"/></Relationships>`);
  zip.file("word/styles.xml", styles);
  zip.file("word/document.xml", `${XML}<w:document xmlns:w="${W}"><w:body>${heading}${blocks(tokens)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 4 } });
}

/** Bundle all ready documents with collision-safe filenames and bounded work. */
export async function renderDocumentWordZip(documents: { title: string; content: string }[]): Promise<Buffer> {
  if (!documents.length || documents.length > 64 || documents.reduce((total, doc) => total + Buffer.byteLength(doc.title + doc.content), 0) > MAX_SOURCE_BYTES) {
    throw new Error("Word archive is empty or too large. Download individual documents instead.");
  }
  const zip = new JSZip();
  const used = new Set<string>();
  for (const [index, doc] of documents.entries()) {
    const basename = doc.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 96) || `document-${index+1}`;
    let name = `${basename}.docx`; let suffix = 2;
    while (used.has(name.toLowerCase())) name = `${basename}-${suffix++}.docx`;
    used.add(name.toLowerCase());
    zip.file(name, await renderDocumentDocx(doc.title, doc.content));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "STORE" });
}
