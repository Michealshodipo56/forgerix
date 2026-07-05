export interface ExportOptions {
  format: "markdown" | "pdf" | "json" | "zip";
  includeDocuments?: string[]; // Document IDs to include, if empty includes all
  includeMeta?: boolean; // Include project metadata
  theme?: "light" | "dark"; // For PDF generation
  paperSize?: "A4" | "Letter"; // For PDF generation
  margins?: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  };
}

export interface ExportResult {
  success: boolean;
  jobId: string;
  downloadUrl?: string;
  error?: string;
}

export interface DocumentExportData {
  id: string;
  title: string;
  content: string;
  type: string;
  createdAt: string;
  metadata?: Record<string, any>;
}

export interface ProjectExportData {
  project: {
    id: string;
    title: string;
    description: string;
    techPreferences: Record<string, any>;
    scaleTarget: string;
    createdAt: string;
    updatedAt: string;
  };
  documents: DocumentExportData[];
  metadata: {
    exportedAt: string;
    exportedBy: string;
    version: string;
    format: string;
  };
}