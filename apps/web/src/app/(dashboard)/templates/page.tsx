"use client";

import { Search, Plus, Star, Download, Eye, Filter, Grid, List } from "lucide-react";
import React, { useState, useEffect } from "react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { useDebounce } from "@/hooks/useDebounce";

import styles from "./page.module.css";

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  author: string;
  downloads: number;
  rating: number;
  ratingCount: number;
  isOfficial: boolean;
  isFeatured: boolean;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
  techStack: string[];
  complexity: "beginner" | "intermediate" | "advanced";
}

const TEMPLATE_CATEGORIES = [
  "All",
  "E-commerce",
  "SaaS",
  "Mobile App",
  "Web Application",
  "API & Backend",
  "Desktop App",
  "IoT & Hardware",
  "Blockchain",
  "AI & ML",
  "Game Development",
  "Educational",
];

const COMPLEXITY_COLORS = {
  beginner: "success",
  intermediate: "warning", 
  advanced: "error",
} as const;

export default function TemplatesPage() {
  const { toast } = useToast();
  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };

  const [templates, setTemplates] = useState<Template[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"popular" | "newest" | "rating">("popular");
  const [showFilters, setShowFilters] = useState(false);
  
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    loadTemplates();
  }, []);

  useEffect(() => {
    filterTemplates();
  }, [templates, debouncedSearch, selectedCategory, sortBy]);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      
      // Mock template data - replace with actual API call
      const mockTemplates: Template[] = [
        {
          id: "1",
          name: "E-commerce Marketplace",
          description: "Full-featured marketplace with vendor management, payments, and analytics",
          category: "E-commerce",
          tags: ["react", "node.js", "mongodb", "stripe", "aws"],
          author: "PromptForge Team",
          downloads: 1247,
          rating: 4.8,
          ratingCount: 156,
          isOfficial: true,
          isFeatured: true,
          createdAt: "2024-01-15T00:00:00Z",
          updatedAt: "2024-02-20T00:00:00Z",
          techStack: ["React", "Node.js", "MongoDB", "Redis", "AWS"],
          complexity: "advanced",
        },
        {
          id: "2",
          name: "SaaS Starter Kit",
          description: "Complete SaaS boilerplate with authentication, billing, and admin panel",
          category: "SaaS",
          tags: ["nextjs", "prisma", "postgresql", "stripe", "tailwind"],
          author: "John Smith",
          downloads: 2843,
          rating: 4.9,
          ratingCount: 234,
          isOfficial: false,
          isFeatured: true,
          createdAt: "2024-01-10T00:00:00Z",
          updatedAt: "2024-02-18T00:00:00Z",
          techStack: ["Next.js", "Prisma", "PostgreSQL", "Tailwind CSS"],
          complexity: "intermediate",
        },
        {
          id: "3",
          name: "Mobile Banking App",
          description: "Secure mobile banking application with biometric authentication",
          category: "Mobile App",
          tags: ["react-native", "firebase", "biometric", "banking"],
          author: "Sarah Johnson",
          downloads: 892,
          rating: 4.7,
          ratingCount: 98,
          isOfficial: false,
          isFeatured: false,
          createdAt: "2024-02-01T00:00:00Z",
          updatedAt: "2024-02-15T00:00:00Z",
          techStack: ["React Native", "Firebase", "Node.js", "MongoDB"],
          complexity: "advanced",
        },
        {
          id: "4",
          name: "Learning Management System",
          description: "Educational platform with courses, quizzes, and student progress tracking",
          category: "Educational",
          tags: ["vue", "laravel", "mysql", "education"],
          author: "EduTech Solutions",
          downloads: 567,
          rating: 4.5,
          ratingCount: 67,
          isOfficial: false,
          isFeatured: false,
          createdAt: "2024-01-25T00:00:00Z",
          updatedAt: "2024-02-10T00:00:00Z",
          techStack: ["Vue.js", "Laravel", "MySQL", "Redis"],
          complexity: "intermediate",
        },
        {
          id: "5",
          name: "Task Management Tool",
          description: "Simple and efficient task management with team collaboration features",
          category: "Web Application",
          tags: ["react", "express", "postgresql", "realtime"],
          author: "TaskMaster Inc",
          downloads: 1456,
          rating: 4.6,
          ratingCount: 189,
          isOfficial: false,
          isFeatured: true,
          createdAt: "2024-01-20T00:00:00Z",
          updatedAt: "2024-02-12T00:00:00Z",
          techStack: ["React", "Express", "PostgreSQL", "Socket.io"],
          complexity: "beginner",
        },
      ];
      
      setTemplates(mockTemplates);
    } catch (error) {
      showToast("Failed to load templates", "error");
    } finally {
      setLoading(false);
    }
  };

  const filterTemplates = () => {
    let filtered = templates;

    // Filter by category
    if (selectedCategory !== "All") {
      filtered = filtered.filter(template => template.category === selectedCategory);
    }

    // Filter by search query
    if (debouncedSearch) {
      filtered = filtered.filter(template =>
        template.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        template.description.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        template.tags.some(tag => tag.toLowerCase().includes(debouncedSearch.toLowerCase()))
      );
    }

    // Sort templates
    switch (sortBy) {
      case "popular":
        filtered.sort((a, b) => b.downloads - a.downloads);
        break;
      case "newest":
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case "rating":
        filtered.sort((a, b) => b.rating - a.rating);
        break;
    }

    setFilteredTemplates(filtered);
  };

  const handleUseTemplate = async (template: Template) => {
    try {
      // In real implementation, this would create a new project from template
      showToast(`Creating project from "${template.name}" template...`, "default");
      
      // Simulate template usage
      setTimeout(() => {
        showToast("Project created successfully!", "success");
        // Navigate to new project
        // router.push(`/projects/new-project-id`);
      }, 2000);
    } catch (error) {
      showToast("Failed to create project from template", "error");
    }
  };

  const handlePreviewTemplate = () => {
    // Open template preview modal or navigate to preview page
    showToast("Template preview coming soon!", "default");
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        size={12}
        className={i < Math.floor(rating) ? styles.starFilled : styles.starEmpty}
      />
    ));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Template Library</h1>
          <p className={styles.subtitle}>
            Jumpstart your projects with professionally crafted templates
          </p>
        </div>
        
        <Button className={styles.createButton}>
          <Plus size={20} />
          Create Template
        </Button>
      </div>

      {/* Search and Filters */}
      <div className={styles.searchSection}>
        <div className={styles.searchBar}>
          <div className={styles.searchInput}>
            <Search size={20} className={styles.searchIcon} />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              className={styles.input}
            />
          </div>
          
          <div className={styles.controls}>
            <Button
              variant={showFilters ? "primary" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={16} />
              Filters
            </Button>
            
            <div className={styles.viewToggle}>
              <Button
                variant={viewMode === "grid" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
              >
                <Grid size={16} />
              </Button>
              <Button
                variant={viewMode === "list" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
              >
                <List size={16} />
              </Button>
            </div>
          </div>
        </div>

        {showFilters && (
          <div className={styles.filtersPanel}>
            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Category:</label>
              <div className={styles.categoryTabs}>
                {TEMPLATE_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    className={`${styles.categoryTab} ${
                      selectedCategory === category ? styles.active : ""
                    }`}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.filterGroup}>
              <label className={styles.filterLabel}>Sort by:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className={styles.sortSelect}
              >
                <option value="popular">Most Popular</option>
                <option value="newest">Newest</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Templates Grid/List */}
      <div className={styles.templatesSection}>
        {loading ? (
          <div className={styles.loading}>
            <div className={styles.loadingSpinner} />
            <p>Loading templates...</p>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className={styles.emptyState}>
            <Search size={48} />
            <h3>No templates found</h3>
            <p>Try adjusting your search terms or filters</p>
          </div>
        ) : (
          <div className={`${styles.templatesGrid} ${viewMode === "list" ? styles.listView : ""}`}>
            {filteredTemplates.map((template) => (
              <Card key={template.id} className={styles.templateCard}>
                <CardHeader className={styles.cardHeader}>
                  <div className={styles.templateMeta}>
                    {template.isFeatured && (
                      <Badge variant="primary" className={styles.featuredBadge}>
                        Featured
                      </Badge>
                    )}
                    {template.isOfficial && (
                      <Badge variant="success" className={styles.officialBadge}>
                        Official
                      </Badge>
                    )}
                    <Badge 
                      variant={COMPLEXITY_COLORS[template.complexity]}
                      className={styles.complexityBadge}
                    >
                      {template.complexity}
                    </Badge>
                  </div>
                  
                  <CardTitle className={styles.templateTitle}>
                    {template.name}
                  </CardTitle>
                  
                  <div className={styles.templateStats}>
                    <div className={styles.rating}>
                      <div className={styles.stars}>
                        {renderStars(template.rating)}
                      </div>
                      <span className={styles.ratingText}>
                        {template.rating} ({template.ratingCount})
                      </span>
                    </div>
                    <span className={styles.downloads}>
                      <Download size={12} />
                      {template.downloads.toLocaleString()}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className={styles.cardContent}>
                  <p className={styles.templateDescription}>
                    {template.description}
                  </p>

                  <div className={styles.techStack}>
                    {template.techStack.slice(0, 3).map((tech) => (
                      <Badge key={tech} variant="default" className={styles.techBadge}>
                        {tech}
                      </Badge>
                    ))}
                    {template.techStack.length > 3 && (
                      <span className={styles.moretech}>
                        +{template.techStack.length - 3} more
                      </span>
                    )}
                  </div>

                  <div className={styles.templateFooter}>
                    <div className={styles.authorInfo}>
                      <span className={styles.author}>by {template.author}</span>
                      <span className={styles.date}>
                        Updated {formatDate(template.updatedAt)}
                      </span>
                    </div>

                    <div className={styles.templateActions}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreviewTemplate()}
                      >
                        <Eye size={16} />
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleUseTemplate(template)}
                      >
                        <Plus size={16} />
                        Use Template
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}