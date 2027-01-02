import fs from "fs/promises";
import path from "path";

import { and, eq, isNotNull, lt } from "drizzle-orm";
import JSZip from "jszip";
import { nanoid } from "nanoid";

import { db } from "../../db";
import { projects, documents, exportJobs } from "../../db/schema";
import { documentStore } from "../documents";
import { renderProjectPdf } from "./pdf-renderer";

import type { 
  ExportOptions, 
  ExportResult, 
  ProjectExportData, 
  DocumentExportData 
} from "./types";

const exportDirectory = () => path.resolve(process.cwd(), "exports");

export function isLocalExportFile(filePath: string): boolean {
  return path.isAbsolute(filePath) && path.dirname(path.resolve(filePath)) === exportDirectory() &&
    /\.(pdf|zip|md|json)$/i.test(filePath);
}

/** Remove only a file in this host's export directory. A different fallback
 * host may own a DB file path; never resolve or delete arbitrary paths. */
export async function removeLocalExportFile(filePath: string): Promise<boolean> {
  if (!isLocalExportFile(filePath)) return false;
  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return true;
    throw error;
  }
}

function safeExportPart(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 100) || "project";
}

function exportFilename(title: string, jobId: string, extension: string): string {
  return `${safeExportPart(title)}_${jobId}.${extension}`;
}

let lastCleanupAt = 0;

export class ExportService {
  private async assertProjectOwner(projectId: string, userId: string): Promise<void> {
    const [project] = await db.select({ id: projects.id }).from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId))).limit(1);
    if (!project) throw new Error("Project not found");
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
      // Opportunistic cleanup only on real export requests; no idle polling.
      if (Date.now() - lastCleanupAt > 60 * 60 * 1000) {
        lastCleanupAt = Date.now();
        void this.cleanupExpiredExports().catch(() => console.warn("Could not clean expired exports"));
      }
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
    let createdFile: string | undefined;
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

      createdFile = filePath;
      // A project may have been deleted while PDF/ZIP generation was running.
      // Never leave an unreferenced local export in that case.
      const [completed] = await db
        .update(exportJobs)
        .set({
          status: "completed",
          filePath,
          downloadUrl,
          completedAt: new Date(),
        })
        .where(eq(exportJobs.id, jobId))
        .returning({ id: exportJobs.id });
      if (!completed) await removeLocalExportFile(createdFile);

    } catch (error) {
      if (createdFile) {
        await removeLocalExportFile(createdFile).catch(() => console.warn("Could not remove interrupted export"));
      }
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
    const exportDir = exportDirectory();
    await fs.mkdir(exportDir, { recursive: true });

    const filename = exportFilename(data.project.title, jobId, "json");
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
    const exportDir = exportDirectory();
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

    const filename = exportFilename(data.project.title, jobId, "md");
    const filePath = path.join(exportDir, filename);

    await fs.writeFile(filePath, markdown, "utf-8");

    return filePath;
  }

  /** Generate a real PDF with no Chromium, script execution or network requests. */
  private async generatePdfExport(
    data: ProjectExportData,
    jobId: string,
    options: ExportOptions,
  ): Promise<string> {
    const content = await renderProjectPdf(data, options);
    const exportDir = exportDirectory();
    await fs.mkdir(exportDir, { recursive: true });
    const filename = exportFilename(data.project.title, jobId, "pdf");
    const filePath = path.join(exportDir, filename);
    await fs.writeFile(filePath, content, { flag: "wx" });
    return filePath;
  }

  /**
   * Generate ZIP export with all documents as separate files
   */
  private async generateZipExport(
    data: ProjectExportData,
    jobId: string
  ): Promise<string> {
    const exportDir = exportDirectory();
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
      const used = new Set<string>();
      for (const doc of data.documents) {
        const base = `${safeExportPart(doc.type)}_${safeExportPart(doc.title)}`;
        let filename = base + ".md";
        let suffix = 2;
        while (used.has(filename.toLowerCase())) filename = `${base}_${suffix++}.md`;
        used.add(filename.toLowerCase());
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
    
    const filename = exportFilename(data.project.title, jobId, "zip");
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

    let available = job.status !== "completed";
    if (job.status === "completed" && job.filePath && isLocalExportFile(job.filePath) &&
        (!job.expiresAt || job.expiresAt >= new Date())) {
      available = await fs.access(job.filePath).then(() => true).catch(() => false);
    }
    return {
      id: job.id,
      status: available ? job.status : "failed",
      format: job.format,
      downloadUrl: available && job.status === "completed" ? job.downloadUrl : null,
      errorMessage: available ? job.errorMessage : "The export is unavailable on this host or expired. Generate another export.",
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
    if (!isLocalExportFile(job.filePath)) {
      throw new Error("The export is unavailable on this host. Generate another export.");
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
    const expiredJobs = await db.select({ id: exportJobs.id, filePath: exportJobs.filePath })
      .from(exportJobs).where(and(
        eq(exportJobs.status, "completed"), lt(exportJobs.expiresAt, new Date()), isNotNull(exportJobs.filePath),
      )).limit(100);
    for (const job of expiredJobs) {
      if (!job.filePath) continue;
      try {
        if (await removeLocalExportFile(job.filePath)) {
          await db.update(exportJobs).set({ filePath: null, downloadUrl: null }).where(eq(exportJobs.id, job.id));
        }
      } catch {
        console.warn("Could not clean a local expired export");
      }
    }
  }
}
