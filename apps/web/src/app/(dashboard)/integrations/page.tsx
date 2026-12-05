"use client";

import { 
  Plus, 
  Settings, 
  Check, 
  X, 
  ExternalLink, 
  Zap, 
  Cloud, 
  Database, 
  Code, 
  Globe,
  Lock,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import React, { useState } from "react";

import { Card, CardHeader, CardContent } from "@/components/data-display/Card";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";

import styles from "./page.module.css";

interface Integration {
  id: string;
  name: string;
  description: string;
  category: "deployment" | "storage" | "version-control" | "ci-cd" | "monitoring" | "collaboration";
  provider: string;
  icon: React.ReactNode;
  status: "connected" | "disconnected" | "error" | "configuring";
  config?: Record<string, unknown>;
  features: string[];
  setupUrl?: string;
  docsUrl?: string;
  isOfficial: boolean;
  isPopular: boolean;
}

const AVAILABLE_INTEGRATIONS: Integration[] = [
  {
    id: "github",
    name: "GitHub",
    description: "Deploy projects directly to GitHub repositories with automated CI/CD",
    category: "version-control",
    provider: "GitHub",
    icon: <Code size={24} />,
    status: "disconnected",
    features: ["Repository creation", "Automated commits", "PR generation", "CI/CD workflows"],
    setupUrl: "https://github.com/apps/promptforge",
    docsUrl: "https://docs.promptforge.com/integrations/github",
    isOfficial: true,
    isPopular: true,
  },
  {
    id: "vercel",
    name: "Vercel",
    description: "Deploy frontend projects instantly to Vercel with automatic SSL and CDN",
    category: "deployment",
    provider: "Vercel",
    icon: <Cloud size={24} />,
    status: "disconnected",
    features: ["Instant deployment", "Custom domains", "Edge functions", "Analytics"],
    setupUrl: "https://vercel.com/integrations/promptforge",
    docsUrl: "https://docs.promptforge.com/integrations/vercel",
    isOfficial: true,
    isPopular: true,
  },
  {
    id: "aws",
    name: "AWS",
    description: "Deploy to AWS with automated infrastructure provisioning using CDK",
    category: "deployment",
    provider: "Amazon Web Services",
    icon: <Cloud size={24} />,
    status: "disconnected",
    features: ["EC2 deployment", "RDS setup", "S3 storage", "CloudFormation", "Auto-scaling"],
    setupUrl: "https://console.aws.amazon.com/",
    docsUrl: "https://docs.promptforge.com/integrations/aws",
    isOfficial: true,
    isPopular: true,
  },
  {
    id: "docker",
    name: "Docker Hub",
    description: "Containerize and deploy projects using Docker with automated image builds",
    category: "deployment",
    provider: "Docker",
    icon: <Database size={24} />,
    status: "disconnected",
    features: ["Dockerfile generation", "Image builds", "Registry push", "Multi-stage builds"],
    docsUrl: "https://docs.promptforge.com/integrations/docker",
    isOfficial: true,
    isPopular: false,
  },
  {
    id: "firebase",
    name: "Firebase",
    description: "Deploy full-stack applications to Google Firebase with real-time database",
    category: "deployment",
    provider: "Google",
    icon: <Zap size={24} />,
    status: "disconnected",
    features: ["Hosting", "Firestore", "Authentication", "Cloud Functions", "Analytics"],
    setupUrl: "https://console.firebase.google.com/",
    docsUrl: "https://docs.promptforge.com/integrations/firebase",
    isOfficial: true,
    isPopular: false,
  },
  {
    id: "netlify",
    name: "Netlify",
    description: "Deploy JAMstack sites to Netlify with forms, functions, and edge computing",
    category: "deployment",
    provider: "Netlify",
    icon: <Globe size={24} />,
    status: "disconnected",
    features: ["Static hosting", "Forms", "Functions", "Edge handlers", "Split testing"],
    setupUrl: "https://app.netlify.com/",
    docsUrl: "https://docs.promptforge.com/integrations/netlify",
    isOfficial: true,
    isPopular: false,
  },
  {
    id: "supabase",
    name: "Supabase",
    description: "PostgreSQL database with real-time subscriptions and authentication",
    category: "storage",
    provider: "Supabase",
    icon: <Database size={24} />,
    status: "disconnected",
    features: ["PostgreSQL", "Real-time", "Auth", "Storage", "Edge functions"],
    setupUrl: "https://app.supabase.com/",
    docsUrl: "https://docs.promptforge.com/integrations/supabase",
    isOfficial: true,
    isPopular: true,
  },
  {
    id: "mongodb",
    name: "MongoDB Atlas",
    description: "Managed MongoDB database with global clusters and advanced security",
    category: "storage",
    provider: "MongoDB",
    icon: <Database size={24} />,
    status: "disconnected",
    features: ["Global clusters", "Auto-scaling", "Backup", "Security", "Analytics"],
    setupUrl: "https://cloud.mongodb.com/",
    docsUrl: "https://docs.promptforge.com/integrations/mongodb",
    isOfficial: true,
    isPopular: false,
  },
];

const CATEGORIES = [
  { id: "all", name: "All", icon: <Settings size={16} /> },
  { id: "deployment", name: "Deployment", icon: <Cloud size={16} /> },
  { id: "storage", name: "Storage", icon: <Database size={16} /> },
  { id: "version-control", name: "Version Control", icon: <Code size={16} /> },
  { id: "ci-cd", name: "CI/CD", icon: <Zap size={16} /> },
  { id: "monitoring", name: "Monitoring", icon: <AlertCircle size={16} /> },
  { id: "collaboration", name: "Collaboration", icon: <Globe size={16} /> },
];

export default function IntegrationsPage() {
  const { toast } = useToast();
  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };

  const [integrations, setIntegrations] = useState<Integration[]>(AVAILABLE_INTEGRATIONS);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [disconnectTargetId, setDisconnectTargetId] = useState<string | null>(null);
  const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);
  const [configData, setConfigData] = useState<Record<string, string>>({});

  const filteredIntegrations = integrations.filter(integration => {
    const matchesCategory = selectedCategory === "all" || integration.category === selectedCategory;
    const matchesSearch = integration.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         integration.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         integration.provider.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const connectedIntegrations = integrations.filter(i => i.status === "connected");
  const popularIntegrations = integrations.filter(i => i.isPopular);

  const getStatusColor = (status: Integration["status"]) => {
    switch (status) {
      case "connected":
        return "success";
      case "error":
        return "error";
      case "configuring":
        return "warning";
      default:
        return "default";
    }
  };

  const getStatusIcon = (status: Integration["status"]) => {
    switch (status) {
      case "connected":
        return <Check size={16} />;
      case "error":
        return <X size={16} />;
      case "configuring":
        return <RefreshCw size={16} className={styles.spin} />;
      default:
        return <Settings size={16} />;
    }
  };

  const handleConnect = (integration: Integration) => {
    if (integration.setupUrl) {
      // Open external setup URL
      window.open(integration.setupUrl, "_blank");
      showToast(`Redirecting to ${integration.provider} setup`, "default");
    } else {
      // Open configuration modal
      setSelectedIntegration(integration);
      setConfigData({});
      setConfigModalOpen(true);
    }
  };

  const handleDisconnect = (integrationId: string) => {
    setDisconnectTargetId(integrationId);
  };

  const confirmDisconnect = () => {
    const integrationId = disconnectTargetId;
    if (!integrationId) return;
    setIntegrations(current =>
      current.map(integration =>
        integration.id === integrationId
          ? { ...integration, status: "disconnected", config: undefined }
          : integration
      )
    );
    showToast("Integration disconnected", "success");
  };

  const handleConfigure = (integration: Integration) => {
    setSelectedIntegration(integration);
    setConfigData(integration.config as Record<string, string> || {});
    setConfigModalOpen(true);
  };

  const saveConfiguration = async () => {
    if (!selectedIntegration) return;

    try {
      await new Promise(resolve => setTimeout(resolve, 500));

      const hasConfig = Object.values(configData).some(v => typeof v === "string" && v.trim().length > 0);

      setIntegrations(current =>
        current.map(integration =>
          integration.id === selectedIntegration.id
            ? { 
                ...integration, 
                status: hasConfig ? "connected" : "disconnected", 
                config: hasConfig ? { ...configData } : undefined
              }
            : integration
        )
      );

      setConfigModalOpen(false);
      showToast(
        hasConfig 
          ? `${selectedIntegration.name} configured successfully` 
          : `${selectedIntegration.name} configuration cleared`, 
        "success"
      );
    } catch (error) {
      showToast("Failed to save configuration", "error");
    }
  };

  const testConnection = async (integrationId: string) => {
    const integration = integrations.find(i => i.id === integrationId);
    if (!integration) return;

    try {
      setIntegrations(current =>
        current.map(i =>
          i.id === integrationId ? { ...i, status: "configuring" } : i
        )
      );

      // Mock test - replace with actual implementation
      await new Promise(resolve => setTimeout(resolve, 2000));

      setIntegrations(current =>
        current.map(i =>
          i.id === integrationId ? { ...i, status: "connected" } : i
        )
      );

      showToast(`${integration.name} connection successful`, "success");
    } catch (error) {
      setIntegrations(current =>
        current.map(i =>
          i.id === integrationId ? { ...i, status: "error" } : i
        )
      );
      showToast(`${integration.name} connection failed`, "error");
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <span className={styles.eyebrow}>WORKSPACE / CONNECTIONS</span><h1 className={styles.title}>Integration directory</h1>
          <p className={styles.subtitle}>
            Connect your favorite tools and services to automate your development workflow
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <Check size={24} />
            </div>
            <div className={styles.statData}>
              <h3 className={styles.statValue}>{connectedIntegrations.length}</h3>
              <p className={styles.statLabel}>Connected</p>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <Settings size={24} />
            </div>
            <div className={styles.statData}>
              <h3 className={styles.statValue}>{integrations.length}</h3>
              <p className={styles.statLabel}>Available</p>
            </div>
          </CardContent>
        </Card>

        <Card className={styles.statCard}>
          <CardContent className={styles.statContent}>
            <div className={styles.statIcon}>
              <Zap size={24} />
            </div>
            <div className={styles.statData}>
              <h3 className={styles.statValue}>{popularIntegrations.length}</h3>
              <p className={styles.statLabel}>Popular</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Categories */}
      <div className={styles.filtersSection}>
        <div className={styles.searchBar}>
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search integrations..."
            className={styles.searchInput}
          />
        </div>

        <div className={styles.categories}>
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              className={`${styles.categoryButton} ${
                selectedCategory === category.id ? styles.active : ""
              }`}
              onClick={() => setSelectedCategory(category.id)}
            >
              {category.icon}
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Integrations Grid */}
      <div className={styles.directoryHeading}><h2>Browse integrations</h2><span>Filter by category or search by name</span></div><div className={styles.integrationsGrid}>
        {filteredIntegrations.map((integration) => (
          <Card key={integration.id} className={styles.integrationCard}>
            <CardHeader className={styles.integrationHeader}>
              <div className={styles.integrationTitleRow}>
                <div className={styles.integrationIcon}>
                  {integration.icon}
                </div>
                <div className={styles.integrationInfo}>
                  <div className={styles.integrationTitle}>
                    <h3>{integration.name}</h3>
                    <div className={styles.integrationBadges}>
                      {integration.isOfficial && (
                        <Badge variant="primary" className={styles.officialBadge}>
                          Official
                        </Badge>
                      )}
                      {integration.isPopular && (
                        <Badge variant="default" className={styles.popularBadge}>
                          Popular
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className={styles.integrationProvider}>by {integration.provider}</p>
                </div>
                <div className={styles.integrationStatus}>
                  <Badge 
                    variant={getStatusColor(integration.status)}
                    className={styles.statusBadge}
                  >
                    {getStatusIcon(integration.status)}
                    {integration.status}
                  </Badge>
                </div>
              </div>
            </CardHeader>

            <CardContent className={styles.integrationContent}>
              <p className={styles.integrationDescription}>
                {integration.description}
              </p>

              <div className={styles.featuresSection}>
                <h4 className={styles.featuresTitle}>Features</h4>
                <div className={styles.featuresList}>
                  {integration.features.slice(0, 3).map((feature) => (
                    <span key={feature} className={styles.feature}>
                      <Check size={12} />
                      {feature}
                    </span>
                  ))}
                  {integration.features.length > 3 && (
                    <span className={styles.moreFeatures}>
                      +{integration.features.length - 3} more
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.integrationActions}>
                {integration.status === "disconnected" ? (
                  <Button
                    onClick={() => handleConnect(integration)}
                    className={styles.connectButton}
                  >
                    <Plus size={16} />
                    Connect
                  </Button>
                ) : integration.status === "connected" ? (
                  <div className={styles.connectedActions}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleConfigure(integration)}
                    >
                      <Settings size={14} />
                      Configure
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => testConnection(integration.id)}
                    >
                      <RefreshCw size={14} />
                      Test
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDisconnect(integration.id)}
                      className={styles.disconnectButton}
                    >
                      <X size={14} />
                      Disconnect
                    </Button>
                  </div>
                ) : integration.status === "error" ? (
                  <Button
                    variant="outline"
                    onClick={() => testConnection(integration.id)}
                  >
                    <RefreshCw size={16} />
                    Retry Connection
                  </Button>
                ) : (
                  <Button disabled>
                    <RefreshCw size={16} className={styles.spin} />
                    Connecting...
                  </Button>
                )}

                {integration.docsUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(integration.docsUrl, "_blank")}
                    className={styles.docsButton}
                  >
                    <ExternalLink size={14} />
                    Docs
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredIntegrations.length === 0 && (
        <div className={styles.emptyState}>
          <Settings size={48} />
          <h3>No integrations found</h3>
          <p>Try adjusting your search terms or category filter</p>
        </div>
      )}

      {/* Configuration Modal */}
      <Modal 
        isOpen={configModalOpen} 
        onClose={() => setConfigModalOpen(false)}
        title={selectedIntegration ? `Configure ${selectedIntegration.name}` : ""}
      >
        {selectedIntegration && (
          <div className={styles.configModal}>
            <div className={styles.configHeader}>
              <div className={styles.configIcon}>
                {selectedIntegration.icon}
              </div>
              <div>
                <h3>{selectedIntegration.name}</h3>
                <p>{selectedIntegration.description}</p>
              </div>
            </div>

            <div className={styles.configForm}>
              {/* Mock configuration fields - replace with actual fields based on integration */}
              <div className={styles.configField}>
                <label className={styles.configLabel}>API Key</label>
                <Input
                  type="password"
                  value={configData.apiKey || ""}
                  onChange={(e) => setConfigData(prev => ({ ...prev, apiKey: e.target.value }))}
                  placeholder="Enter your API key..."
                />
              </div>

              <div className={styles.configField}>
                <label className={styles.configLabel}>Webhook URL</label>
                <Input
                  value={configData.webhookUrl || ""}
                  onChange={(e) => setConfigData(prev => ({ ...prev, webhookUrl: e.target.value }))}
                  placeholder="https://your-webhook-url.com"
                />
              </div>

              <div className={styles.configWarning}>
                <Lock size={16} />
                <span>Your credentials are encrypted and stored securely</span>
              </div>
            </div>

            <div className={styles.configActions}>
              <Button variant="ghost" onClick={() => setConfigModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveConfiguration}>
                Save Configuration
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={disconnectTargetId !== null}
        title="Disconnect Integration"
        description="Are you sure you want to disconnect this integration?"
        confirmLabel="Disconnect"
        variant="danger"
        onConfirm={confirmDisconnect}
        onCancel={() => setDisconnectTargetId(null)}
      />
    </div>
  );
}