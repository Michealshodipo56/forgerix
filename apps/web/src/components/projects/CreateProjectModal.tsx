"use client";

import React, { useState } from "react";

import { Card } from "@/components/data-display/Card";
import { Modal } from "@/components/feedback/Modal";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import type { CreateProjectInput } from "@/lib/projects";

import styles from "./CreateProjectModal.module.css";

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProjectInput) => Promise<void>;
  loading?: boolean;
}

const techStacks = [
  { id: "react-node", label: "React + Node.js", description: "Modern web app with JavaScript" },
  { id: "nextjs", label: "Next.js", description: "Full-stack React framework" },
  { id: "vue-express", label: "Vue.js + Express", description: "Progressive web app" },
  { id: "django-react", label: "Django + React", description: "Python backend with React frontend" },
  { id: "rails-vue", label: "Rails + Vue", description: "Ruby on Rails with Vue.js" },
  { id: "laravel-vue", label: "Laravel + Vue", description: "PHP backend with Vue.js" },
  { id: "dotnet-react", label: ".NET + React", description: "C# backend with React frontend" },
  { id: "spring-angular", label: "Spring Boot + Angular", description: "Java backend with Angular" },
  { id: "mobile-native", label: "React Native", description: "Cross-platform mobile app" },
  { id: "mobile-flutter", label: "Flutter", description: "Cross-platform mobile with Dart" },
];

const scaleTargets: Array<{
  id: NonNullable<CreateProjectInput["scaleTarget"]>;
  label: string;
  description: string;
}> = [
  { id: "small", label: "MVP / Prototype", description: "Small scale, basic features" },
  { id: "medium", label: "Startup", description: "Medium scale, growth-oriented" },
  { id: "large", label: "Growth", description: "Large scale, high traffic" },
  { id: "enterprise", label: "Enterprise", description: "Large scale, enterprise-grade" },
];

export function CreateProjectModal({ isOpen, onClose, onSubmit, loading }: CreateProjectModalProps) {
  const [formData, setFormData] = useState<CreateProjectInput>({
    name: "",
    description: "",
    techPreferences: {},
    scaleTarget: "medium",
  });
  const [selectedTechStack, setSelectedTechStack] = useState<string>("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const submitData: CreateProjectInput = {
      ...formData,
      techPreferences: selectedTechStack ? { preferredStack: selectedTechStack } : {},
    };

    try {
      await onSubmit(submitData);
      // Reset form
      setFormData({
        name: "",
        description: "",
        techPreferences: {},
        scaleTarget: "medium",
      });
      setSelectedTechStack("");
      onClose();
    } catch (error) {
      // Error handling is done by parent component
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Project">
      <form onSubmit={handleSubmit} className={styles.form}>
        <Input
          label="Project Name"
          name="name"
          placeholder="My Awesome App"
          value={formData.name}
          onChange={handleChange}
          required
        />

        <div className={styles.field}>
          <label className={styles.label}>Project Description</label>
          <textarea
            name="description"
            placeholder="Describe your project idea in detail..."
            value={formData.description}
            onChange={handleChange}
            className={styles.textarea}
            rows={4}
            required
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Target Scale</label>
          <div className={styles.optionsGrid}>
            {scaleTargets.map((target) => (
              <Card
                key={target.id}
                className={`${styles.optionCard} ${
                  formData.scaleTarget === target.id ? styles.selected : ""
                }`}
                onClick={() => setFormData(prev => ({ ...prev, scaleTarget: target.id }))}
              >
                <div className={styles.optionContent}>
                  <h4 className={styles.optionTitle}>{target.label}</h4>
                  <p className={styles.optionDescription}>{target.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>
            Tech Stack Preference <span className={styles.optional}>(optional)</span>
          </label>
          <div className={styles.techGrid}>
            {techStacks.map((tech) => (
              <Badge
                key={tech.id}
                variant={selectedTechStack === tech.id ? "default" : "default"}
                className={`${styles.techBadge} ${
                  selectedTechStack === tech.id ? styles.selectedTech : ""
                }`}
                onClick={() => setSelectedTechStack(
                  selectedTechStack === tech.id ? "" : tech.id
                )}
              >
                {tech.label}
              </Badge>
            ))}
          </div>
        </div>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading || !formData.name || !formData.description}
          >
            {loading ? "Creating..." : "Create Project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}