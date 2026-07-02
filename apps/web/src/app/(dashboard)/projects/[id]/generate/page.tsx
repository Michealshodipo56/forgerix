"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import GenerationLogs from "@/components/GenerationLogs";
import GenerationProgress from "@/components/GenerationProgress";

import styles from "./page.module.css";

export default function GeneratePage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [jobId, setJobId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);

  const startGeneration = async () => {
    try {
      setIsGenerating(true);
      setError(null);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const response = await fetch(`${apiUrl}/api/v1/generation/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          projectId,
          projectName: "Sample Project", // TODO: Get from project data
          projectDescription: "A sample project description", // TODO: Get from project data
          aiProvider: "openai",
          aiModel: "gpt-4",
          scaleTarget: "medium",
          techPreferences: {},
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to start generation");
      }

      const data = await response.json();
      setJobId(data.data.jobId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start generation");
      setIsGenerating(false);
    }
  };

  const handleComplete = () => {
    setIsGenerating(false);
    // Optionally redirect to workspace or show success message
  };

  const handleError = (errorMessage: string) => {
    setError(errorMessage);
    setIsGenerating(false);
  };

  const cancelGeneration = async () => {
    if (!jobId) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      await fetch(`${apiUrl}/api/v1/generation/${jobId}/cancel`, {
        method: "POST",
      });

      setIsGenerating(false);
      setJobId(null);
    } catch (err) {
      console.error("Failed to cancel generation:", err);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Generate Project Blueprint</h1>
          <p className={styles.description}>
            Start the AI generation pipeline to create a complete engineering blueprint for your project.
          </p>
        </div>

        <button
          onClick={() => router.back()}
          className={styles.backButton}
        >
          ← Back
        </button>
      </div>

      {!jobId && (
        <div className={styles.startSection}>
          <div className={styles.infoCard}>
            <h3>What will be generated?</h3>
            <ul>
              <li>Business Analysis</li>
              <li>Product Requirements Document (PRD)</li>
              <li>User Stories & Personas</li>
              <li>System Architecture</li>
              <li>Database Schema</li>
              <li>Backend Architecture</li>
              <li>Frontend Architecture</li>
              <li>API Specification</li>
              <li>Security Architecture</li>
              <li>Implementation Roadmap</li>
              <li>AI Coding Assistant Prompts</li>
              <li>Quality Validation</li>
            </ul>
          </div>

          <button
            onClick={startGeneration}
            disabled={isGenerating}
            className={styles.startButton}
          >
            {isGenerating ? "Starting..." : "Start Generation"}
          </button>
        </div>
      )}

      {error && (
        <div className={styles.errorBanner}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {jobId && (
        <>
          <div className={styles.controls}>
            <div className={styles.tabs}>
              <button
                onClick={() => setShowLogs(false)}
                className={!showLogs ? styles.tabActive : styles.tab}
              >
                Progress
              </button>
              <button
                onClick={() => setShowLogs(true)}
                className={showLogs ? styles.tabActive : styles.tab}
              >
                Logs
              </button>
            </div>

            {isGenerating && (
              <button
                onClick={cancelGeneration}
                className={styles.cancelButton}
              >
                Cancel Generation
              </button>
            )}
          </div>

          <div className={styles.content}>
            {!showLogs ? (
              <GenerationProgress
                jobId={jobId}
                onComplete={handleComplete}
                onError={handleError}
              />
            ) : (
              <GenerationLogs jobId={jobId} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
