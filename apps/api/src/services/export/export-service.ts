import fs from "fs/promises";
import path from "path";

import { and, eq } from "drizzle-orm";
import JSZip from "jszip";
import { Marked, Renderer } from "marked";
import { nanoid } from "nanoid";
import puppeteer, { type Browser, type Page } from "puppeteer";

import { db } from "../../db";
import { projects, documents, exportJobs } from "../../db/schema";
import { documentStore } from "../documents";

import type { 
  ExportOptions, 
  ExportResult, 
  ProjectExportData, 
  DocumentExportData 
} from "./types";

function escapeHtml(text: unknown): string {
  return String(text ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

// PDF generation renders text/formatting only. External images, links and raw
// HTML must not cause network requests or run code on the export worker.
const pdfRenderer = new Renderer();
pdfRenderer.html = (html) => escapeHtml(html);
pdfRenderer.image = (_href, _title, text) => escapeHtml(text);
pdfRenderer.link = (_href, _title, text) => text;
const safeMarkdown = new Marked({ renderer: pdfRenderer });

export class ExportService {
  private async assertProjectOwner(projectId: string, userId: string): Promise<void> {
    const [project] = await db.select({ id: projects.id }).from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId))).limit(1);
    if (!project) throw new Error("Project not found");
  }

  private browser: Browser | null = null;

  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    }
    return this.browser;
  }

  async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Export a project in the specified format
   */
  async exportProject(
    projectId: string,
    userId: string,
    options: ExportOptions
  ): Promise<ExportResult> {
    try {
      await this.assertProjectOwner(projectId, userId);
      // Create export job only after validating project ownership.
      const [job] = await db
        .insert(exportJobs)
        .values({
          projectId,
          userId,
          format: options.format,
          status: "pending",
          options: options as any,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        })
        .returning();

      // Start export process (could be moved to a queue in production)
      this.processExport(job.id).catch(console.error);

      return {
        success: true,
        jobId: job.id,
      };
    } catch (error) {
      console.error("Export failed:", error);
      return {
        success: false,
        jobId: "",
        error: error instanceof Error ? error.message : "Export failed",
      };
    }
  }

  /**
   * Process export job
   */
  private async processExport(jobId: string): Promise<void> {
    try {
      // Update job status to processing
      await db
        .update(exportJobs)
        .set({
          status: "processing",
          startedAt: new Date(),
        })
        .where(eq(exportJobs.id, jobId));

      // Get job details
      const [job] = await db
        .select()
        .from(exportJobs)
        .where(eq(exportJobs.id, jobId))
        .limit(1);

      if (!job) {
        throw new Error("Export job not found");
      }

      // Collect project data
      const projectData = await this.collectProjectData(
        job.projectId, job.userId,
        job.options as ExportOptions
      );

      // Generate export file based on format
      let filePath: string;
      let downloadUrl: string;

      switch (job.format) {
        case "json":
          filePath = await this.generateJsonExport(projectData, jobId);
          break;
        case "markdown":
          filePath = await this.generateMarkdownExport(projectData, jobId);
          break;
        case "pdf":
          filePath = await this.generatePdfExport(projectData, jobId, job.options as ExportOptions);
          break;
        case "zip":
          filePath = await this.generateZipExport(projectData, jobId);
          break;
        default:
          throw new Error(`Unsupported export format: ${job.format}`);
      }

      downloadUrl = `/api/v1/exports/${jobId}/download`;

      // Update job as completed
      await db
        .update(exportJobs)
        .set({
          status: "completed",
          filePath,
          downloadUrl,
          completedAt: new Date(),
        })
        .where(eq(exportJobs.id, jobId));

    } catch (error) {
      console.error("Export processing failed:", error);
      
      // Update job as failed
      await db
        .update(exportJobs)
        .set({
          status: "failed",
          errorMessage: error instanceof Error ? error.message : "Unknown error",
          completedAt: new Date(),
        })
        .where(eq(exportJobs.id, jobId));
    }
  }

  /**
   * Collect project data for export
   */
  private async collectProjectData(
    projectId: string,
    userId: string,
    options: ExportOptions
  ): Promise<ProjectExportData> {
    // Get project details
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
      .limit(1);

    if (!project) {
      throw new Error("Project not found");
    }

    // Get documents
    let projectDocuments = await documentStore.getDocumentsForProject(projectId);

    // Filter documents if specific ones are requested
    if (options.includeDocuments && options.includeDocuments.length > 0) {
      projectDocuments = projectDocuments.filter(doc => 
        options.includeDocuments.includes(doc.id)
      );
    }

    // Transform documents for export
    const documents: DocumentExportData[] = projectDocuments.map(doc => ({
      id: doc.id,
      title: doc.title,
      content: doc.content,
      type: doc.documentType,
      createdAt: doc.createdAt.toISOString(),
      metadata: options.includeMeta ? doc.metadata : undefined,
    }));

    return {
      project: {
        id: project.id,
        title: project.title,
        description: project.description,
        techPreferences: project.techPreferences as Record<string, any>,
        scaleTarget: project.scaleTarget,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
      },
      documents,
      metadata: {
        exportedAt: new Date().toISOString(),
        exportedBy: project.userId,
        version: "1.0.0",
        format: options.format,
      },
    };
  }

  /**
   * Generate JSON export
   */
  private async generateJsonExport(
    data: ProjectExportData,
    jobId: string
  ): Promise<string> {
    const exportDir = path.join(process.cwd(), "exports");
    await fs.mkdir(exportDir, { recursive: true });

    const filename = `${data.project.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${jobId}.json`;
    const filePath = path.join(exportDir, filename);

    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");

    return filePath;
  }

  /**
   * Generate Markdown export
   */
  private async generateMarkdownExport(
    data: ProjectExportData,
    jobId: string
  ): Promise<string> {
    const exportDir = path.join(process.cwd(), "exports");
    await fs.mkdir(exportDir, { recursive: true });

    let markdown = `# ${data.project.title}\n\n`;
    markdown += `**Description:** ${data.project.description}\n\n`;
    markdown += `**Scale Target:** ${data.project.scaleTarget}\n\n`;
    markdown += `**Created:** ${new Date(data.project.createdAt).toLocaleDateString()}\n\n`;

    if (Object.keys(data.project.techPreferences).length > 0) {
      markdown += `## Technical Preferences\n\n`;
      markdown += "```json\n";
      markdown += JSON.stringify(data.project.techPreferences, null, 2);
      markdown += "\n```\n\n";
    }

    markdown += `---\n\n`;

    // Add each document
    for (const doc of data.documents) {
      markdown += `# ${doc.title}\n\n`;
      markdown += `**Type:** ${doc.type}\n`;
      markdown += `**Created:** ${new Date(doc.createdAt).toLocaleDateString()}\n\n`;
      markdown += `${doc.content}\n\n`;
      markdown += `---\n\n`;
    }

    // Add footer
    markdown += `\n---\n\n`;
    markdown += `*Generated by PromptForge on ${new Date(data.metadata.exportedAt).toLocaleDateString()}*\n`;

    const filename = `${data.project.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${jobId}.md`;
    const filePath = path.join(exportDir, filename);

    await fs.writeFile(filePath, markdown, "utf-8");

    return filePath;
  }

  /**
   * Generate PDF export
   */
  private async generatePdfExport(
    data: ProjectExportData,
    jobId: string,
    options: ExportOptions
  ): Promise<string> {
    const exportDir = path.join(process.cwd(), "exports");
    await fs.mkdir(exportDir, { recursive: true });

    // Generate HTML content
    const html = this.generateHtmlForPdf(data, options);

    // Launch browser and generate PDF
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      await page.setJavaScriptEnabled(false);
      await page.setRequestInterception(true);
      page.on("request", request => { void request.abort(); });
      await page.setContent(html, { waitUntil: "domcontentloaded", timeout: 15000 });

    const filename = `${data.project.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${jobId}.pdf`;
    const filePath = path.join(exportDir, filename);

    await page.pdf({
      path: filePath,
      format: (options.paperSize || "A4") as any,
      margin: options.margins || {
        top: "1in",
        bottom: "1in",
        left: "1in",
        right: "1in",
      },
      printBackground: true,
    });

      return filePath;
    } finally {
      await page.close();
    }
  }

  /**
   * Generate HTML for PDF conversion
   */
  private generateHtmlForPdf(data: ProjectExportData, options: ExportOptions): string {
    const theme = options.theme || "light";
    const isDark = theme === "dark";

    let html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
    <title>${escapeHtml(data.project.title)} - PromptForge Export</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            line-height: 1.6;
            color: ${isDark ? "#e5e7eb" : "#1f2937"};
            background-color: ${isDark ? "#111827" : "#ffffff"};
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        h1 { color: ${isDark ? "#f9fafb" : "#111827"}; border-bottom: 3px solid #3b82f6; padding-bottom: 10px; }
        h2 { color: ${isDark ? "#f3f4f6" : "#1f2937"}; border-bottom: 1px solid #d1d5db; padding-bottom: 5px; }
        h3 { color: ${isDark ? "#e5e7eb" : "#374151"}; }
        .project-meta { background: ${isDark ? "#1f2937" : "#f9fafb"}; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .document { margin: 30px 0; padding: 20px; border: 1px solid ${isDark ? "#374151" : "#e5e7eb"}; border-radius: 8px; }
        .document-header { background: ${isDark ? "#374151" : "#f3f4f6"}; padding: 10px; margin: -20px -20px 15px -20px; border-radius: 7px 7px 0 0; }
        .document-type { font-size: 0.875rem; color: ${isDark ? "#9ca3af" : "#6b7280"}; }
        pre { background: ${isDark ? "#1f2937" : "#f3f4f6"}; padding: 15px; border-radius: 6px; overflow-wrap: break-word; white-space: pre-wrap; }
        code { background: ${isDark ? "#374151" : "#e5e7eb"}; padding: 2px 4px; border-radius: 3px; }
        .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid ${isDark ? "#374151" : "#d1d5db"}; color: ${isDark ? "#9ca3af" : "#6b7280"}; font-size: 0.875rem; }
    </style>
</head>
<body>`;

    // Project header
    html += `<h1>${escapeHtml(data.project.title)}</h1>`;
    
    html += `<div class="project-meta">`;
    html += `<p><strong>Description:</strong> ${escapeHtml(data.project.description)}</p>`;
    html += `<p><strong>Scale Target:</strong> ${escapeHtml(data.project.scaleTarget)}</p>`;
    html += `<p><strong>Created:</strong> ${new Date(data.project.createdAt).toLocaleDateString()}</p>`;
    
    if (Object.keys(data.project.techPreferences).length > 0) {
      html += `<p><strong>Technical Preferences:</strong></p>`;
      html += `<pre><code>${escapeHtml(JSON.stringify(data.project.techPreferences, null, 2))}</code></pre>`;
    }
    html += `</div>`;

    // Add documents
    for (const doc of data.documents) {
      html += `<div class="document">`;
      html += `<div class="document-header">`;
      html += `<h2>${escapeHtml(doc.title)}</h2>`;
      html += `<div class="document-type">Type: ${escapeHtml(doc.type)} | Created: ${new Date(doc.createdAt).toLocaleDateString()}</div>`;
      html += `</div>`;
      
      // Convert markdown content to HTML
      const contentHtml = safeMarkdown.parse(doc.content, { async: false });
      html += contentHtml;
      
      html += `</div>`;
    }

    // Footer
    html += `<div class="footer">`;
    html += `Generated by PromptForge on ${new Date(data.metadata.exportedAt).toLocaleDateString()}`;
    html += `</div>`;

    html += `</body></html>`;

    return html;
  }

  /**
   * Generate ZIP export with all documents as separate files
   */
  private async generateZipExport(
    data: ProjectExportData,
    jobId: string
  ): Promise<string> {
    const exportDir = path.join(process.cwd(), "exports");
    await fs.mkdir(exportDir, { recursive: true });

    const zip = new JSZip();

    // Add project metadata
    const projectInfo = {
      project: data.project,
      metadata: data.metadata,
    };
    zip.file("project-info.json", JSON.stringify(projectInfo, null, 2));

    // Add README
    let readme = `# ${data.project.title}\n\n`;
    readme += `${data.project.description}\n\n`;
    readme += `## Documents Included\n\n`;
    for (const doc of data.documents) {
      readme += `- **${doc.title}** (${doc.type})\n`;
    }
    readme += `\n## Export Information\n\n`;
    readme += `- Exported: ${new Date(data.metadata.exportedAt).toLocaleDateString()}\n`;
    readme += `- Format: ${data.metadata.format}\n`;
    readme += `- Version: ${data.metadata.version}\n`;

    zip.file("README.md", readme);

    // Add each document as a separate markdown file
    const documentsFolder = zip.folder("documents");
    if (documentsFolder) {
      for (const doc of data.documents) {
        const filename = `${doc.type}_${doc.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.md`;
        let content = `# ${doc.title}\n\n`;
        content += `**Type:** ${doc.type}\n`;
        content += `**Created:** ${new Date(doc.createdAt).toLocaleDateString()}\n\n`;
        content += `---\n\n`;
        content += doc.content;
        
        documentsFolder.file(filename, content);
      }
    }

    // Generate zip file
    const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });
    
    const filename = `${data.project.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${jobId}.zip`;
    const filePath = path.join(exportDir, filename);

    await fs.writeFile(filePath, zipBuffer);

    return filePath;
  }

  /**
   * Get export job status
   */
  async getExportStatus(jobId: string, userId: string) {
    const [job] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.id, jobId))
      .limit(1);

    if (!job) {
      throw new Error("Export job not found");
    }

    if (job.userId !== userId) {
      throw new Error("Unauthorized");
    }
    await this.assertProjectOwner(job.projectId, userId);

    return {
      id: job.id,
      status: job.status,
      format: job.format,
      downloadUrl: job.status === "completed" ? job.downloadUrl : null,
      errorMessage: job.errorMessage,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
      expiresAt: job.expiresAt,
    };
  }

  /**
   * Download exported file
   */
  async downloadExport(jobId: string, userId: string): Promise<{ filePath: string; filename: string }> {
    const [job] = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.id, jobId))
      .limit(1);

    if (!job) {
      throw new Error("Export job not found");
    }

    if (job.userId !== userId) {
      throw new Error("Unauthorized");
    }
    await this.assertProjectOwner(job.projectId, userId);

    if (job.status !== "completed" || !job.filePath) {
      throw new Error("Export not ready for download");
    }

    if (job.expiresAt && job.expiresAt < new Date()) {
      throw new Error("Download link has expired");
    }

    return {
      filePath: job.filePath,
      filename: path.basename(job.filePath),
    };
  }

  /**
   * Cleanup expired export files
   */
  async cleanupExpiredExports(): Promise<void> {
    const expiredJobs = await db
      .select()
      .from(exportJobs)
      .where(eq(exportJobs.status, "completed"));

    for (const job of expiredJobs) {
      if (job.expiresAt && job.expiresAt < new Date() && job.filePath) {
        try {
          await fs.unlink(job.filePath);
          await db
            .update(exportJobs)
            .set({ filePath: null, downloadUrl: null })
            .where(eq(exportJobs.id, job.id));
        } catch (error) {
          console.error(`Failed to cleanup export file: ${job.filePath}`, error);
        }
      }
    }
  }
}