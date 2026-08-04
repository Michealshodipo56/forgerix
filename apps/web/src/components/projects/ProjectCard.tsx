"use client";

import { Play, FileText, Calendar, Trash2, Copy } from "lucide-react";
import Link from "next/link";
import React from "react";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/data-display/Card";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import type { Project } from "@/lib/projects";

import styles from "./ProjectCard.module.css";

interface ProjectCardProps {
  project: Project;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onGenerate: (id: string) => void;
}

const statusConfig = {
  draft: { label: "Draft", variant: "secondary" as const },
  generating: { label: "Generating", variant: "warning" as const },
  completed: { label: "Completed", variant: "success" as const },
  failed: { label: "Failed", variant: "destructive" as const },
};

export function ProjectCard({ project, onDelete, onDuplicate, onGenerate }: ProjectCardProps) {
  const status = statusConfig[project.status];
  const canGenerate = project.status === "draft" || project.status === "failed";
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <Card className={styles.card}>
      <CardHeader className={styles.header}>
        <div className={styles.titleRow}>
          <Link href={`/dashboard/projects/${project.id}`} className={styles.titleLink}>
            <CardTitle className={styles.title}>{project.name}</CardTitle>
          </Link>
          <Badge 
            variant={
              status.variant === "secondary" ? "default" : 
              status.variant === "destructive" ? "error" : 
              status.variant
            }
          >{status.label}</Badge>
        </div>
        <CardDescription className={styles.description}>
          {project.description}
        </CardDescription>
      </CardHeader>
      
      <CardContent className={styles.content}>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <FileText size={16} />
            <span>{project.documentsCount} documents</span>
          </div>
          <div className={styles.stat}>
            <Calendar size={16} />
            <span>Created {formatDate(project.createdAt)}</span>
          </div>
        </div>

        {project.status === "generating" && (
          <div className={styles.progress}>
            <div className={styles.progressBar}>
              <div 
                className={styles.progressFill} 
                style={{ width: `${project.progress}%` }}
              />
            </div>
            <span className={styles.progressText}>{project.progress}%</span>
          </div>
        )}

        <div className={styles.actions}>
          {canGenerate && (
            <Button
              onClick={() => onGenerate(project.id)}
              variant="primary"
              size="sm"
              className={styles.generateButton}
            >
              <Play size={16} />
              Generate
            </Button>
          )}
          
          <div className={styles.secondaryActions}>
            <Button
              onClick={() => onDuplicate(project.id)}
              variant="ghost"
              size="sm"
            >
              <Copy size={16} />
            </Button>
            <Button
              onClick={() => onDelete(project.id)}
              variant="ghost"
              size="sm"
              className={styles.deleteButton}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}