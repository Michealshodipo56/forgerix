"use client";

import { 
  Settings, 
  Zap, 
  Brain, 
  Sliders, 
  Save, 
  RotateCcw, 
  TestTube, 
  AlertTriangle,
  Info,
  Plus,
  Trash2
} from "lucide-react";
import React, { useState, useEffect } from "react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { useLocalStorage } from "@/hooks/useLocalStorage";

import styles from "./page.module.css";

interface AIProvider {
  id: string;
  name: string;
  type: "openai" | "anthropic" | "openrouter" | "custom";
  apiKey: string;
  baseUrl?: string;
  models: AIModel[];
  enabled: boolean;
  defaultModel?: string;
  rateLimits?: {
    requestsPerMinute: number;
    tokensPerMinute: number;
  };
}

interface AIModel {
  id: string;
  name: string;
  displayName: string;
  maxTokens: number;
  costPer1kTokens: {
    input: number;
    output: number;
  };
  capabilities: string[];
  recommended: boolean;
}

interface AgentConfig {
  agentType: string;
  modelOverride?: string;
  temperature: number;
  maxTokens: number;
  systemPrompt?: string;
  retryAttempts: number;
  timeout: number;
  customInstructions?: string;
}

const DEFAULT_PROVIDERS: Omit<AIProvider, "apiKey">[] = [
  {
    id: "openai",
    name: "OpenAI",
    type: "openai",
    enabled: true,
    defaultModel: "gpt-4",
    models: [
      {
        id: "gpt-4",
        name: "gpt-4",
        displayName: "GPT-4",
        maxTokens: 8192,
        costPer1kTokens: { input: 0.03, output: 0.06 },
        capabilities: ["text", "reasoning", "analysis"],
        recommended: true,
      },
      {
        id: "gpt-3.5-turbo",
        name: "gpt-3.5-turbo", 
        displayName: "GPT-3.5 Turbo",
        maxTokens: 4096,
        costPer1kTokens: { input: 0.001, output: 0.002 },
        capabilities: ["text", "chat"],
        recommended: false,
      },
    ],
    rateLimits: {
      requestsPerMinute: 500,
      tokensPerMinute: 150000,
    },
  },
  {
    id: "anthropic",
    name: "Anthropic",
    type: "anthropic",
    enabled: false,
    defaultModel: "claude-3-opus",
    models: [
      {
        id: "claude-3-opus",
        name: "claude-3-opus",
        displayName: "Claude 3 Opus",
        maxTokens: 200000,
        costPer1kTokens: { input: 0.015, output: 0.075 },
        capabilities: ["text", "reasoning", "analysis", "long-context"],
        recommended: true,
      },
      {
        id: "claude-3-sonnet",
        name: "claude-3-sonnet",
        displayName: "Claude 3 Sonnet",
        maxTokens: 200000,
        costPer1kTokens: { input: 0.003, output: 0.015 },
        capabilities: ["text", "reasoning"],
        recommended: false,
      },
    ],
    rateLimits: {
      requestsPerMinute: 1000,
      tokensPerMinute: 400000,
    },
  },
];

const AGENT_TYPES = [
  "analyzer", "business_analysis", "prd", "user_stories", "architecture",
  "database", "backend", "frontend", "api", "security", "roadmap", 
  "prompt_generator", "validation"
];

export default function AIConfigPage() {
  const { toast } = useToast();
  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [providers, setProviders] = useLocalStorage<AIProvider[]>("ai-providers",
    DEFAULT_PROVIDERS.map(p => ({ ...p, apiKey: "" }))
  );
  const [agentConfigs, setAgentConfigs] = useLocalStorage<AgentConfig[]>("agent-configs", 
    AGENT_TYPES.map(type => ({
      agentType: type,
      temperature: 0.7,
      maxTokens: 4000,
      retryAttempts: 3,
      timeout: 120,
    }))
  );
  
  const [activeTab, setActiveTab] = useState<"providers" | "agents" | "advanced">("providers");
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  useEffect(() => {
    setUnsavedChanges(true);
  }, [providers, agentConfigs]);

  const updateProvider = (providerId: string, updates: Partial<AIProvider>) => {
    setProviders(current => 
      current.map(p => p.id === providerId ? { ...p, ...updates } : p)
    );
  };

  const addCustomProvider = () => {
    const newProvider: AIProvider = {
      id: `custom-${Date.now()}`,
      name: "Custom Provider",
      type: "custom",
      apiKey: "",
      baseUrl: "",
      models: [],
      enabled: false,
    };
    setProviders(current => [...current, newProvider]);
  };

  const removeProvider = (providerId: string) => {
    setProviders(current => current.filter(p => p.id !== providerId));
  };

  const testProviderConnection = async (providerId: string) => {
    const provider = providers.find(p => p.id === providerId);
    if (!provider || !provider.apiKey) {
      showToast("Please configure API key first", "error");
      return;
    }

    try {
      setTestingProvider(providerId);
      
      // Mock API test - replace with actual implementation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      showToast(`${provider.name} connection successful`, "success");
    } catch (error) {
      showToast(`${provider.name} connection failed`, "error");
    } finally {
      setTestingProvider(null);
    }
  };

  const updateAgentConfig = (agentType: string, updates: Partial<AgentConfig>) => {
    setAgentConfigs(current => 
      current.map(config => 
        config.agentType === agentType ? { ...config, ...updates } : config
      )
    );
  };

  const resetAgentConfig = (agentType: string) => {
    updateAgentConfig(agentType, {
      temperature: 0.7,
      maxTokens: 4000,
      retryAttempts: 3,
      timeout: 120,
      modelOverride: undefined,
      systemPrompt: undefined,
      customInstructions: undefined,
    });
  };

  const saveConfiguration = async () => {
    try {
      // Mock save - replace with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setUnsavedChanges(false);
      showToast("Configuration saved successfully", "success");
    } catch (error) {
      showToast("Failed to save configuration", "error");
    }
  };

  const resetToDefaults = () => {
    setProviders(DEFAULT_PROVIDERS.map(p => ({ ...p, apiKey: "" })));
    setAgentConfigs(AGENT_TYPES.map(type => ({
      agentType: type,
      temperature: 0.7,
      maxTokens: 4000,
      retryAttempts: 3,
      timeout: 120,
    })));
    showToast("Configuration reset to defaults", "success");
  };

  const getAvailableModels = () => {
    return providers
      .filter(p => p.enabled && p.models.length > 0)
      .flatMap(p => p.models.map(m => ({ ...m, providerId: p.id, providerName: p.name })));
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerIcon}>
            <Brain size={32} />
          </div>
          <div>
            <h1 className={styles.title}>AI Configuration</h1>
            <p className={styles.subtitle}>
              Configure AI providers, models, and agent behaviors
            </p>
          </div>
        </div>
        
        <div className={styles.headerActions}>
          {unsavedChanges && (
            <Badge variant="warning" className={styles.unsavedBadge}>
              <AlertTriangle size={14} />
              Unsaved changes
            </Badge>
          )}
          
          <Button variant="outline" onClick={() => setResetConfirmOpen(true)}>
            <RotateCcw size={16} />
            Reset to Defaults
          </Button>
          
          <Button onClick={saveConfiguration} disabled={!unsavedChanges}>
            <Save size={16} />
            Save Configuration
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "providers" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("providers")}
        >
          <Zap size={16} />
          Providers
        </button>
        <button
          className={`${styles.tab} ${activeTab === "agents" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("agents")}
        >
          <Settings size={16} />
          Agent Config
        </button>
        <button
          className={`${styles.tab} ${activeTab === "advanced" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("advanced")}
        >
          <Sliders size={16} />
          Advanced
        </button>
      </div>

      {/* Tab Content */}
      <div className={styles.content}>
        {activeTab === "providers" && (
          <div className={styles.providers}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>AI Providers</h2>
              <Button onClick={addCustomProvider}>
                <Plus size={16} />
                Add Custom Provider
              </Button>
            </div>

            <div className={styles.providersList}>
              {providers.map((provider) => (
                <Card key={provider.id} className={styles.providerCard}>
                  <CardHeader className={styles.providerHeader}>
                    <div className={styles.providerTitleRow}>
                      <CardTitle className={styles.providerTitle}>
                        {provider.name}
                        {provider.type !== "custom" && (
                          <Badge variant="default">Official</Badge>
                        )}
                      </CardTitle>
                      
                      <div className={styles.providerActions}>
                        <label className={styles.enabledToggle}>
                          <input
                            type="checkbox"
                            checked={provider.enabled}
                            onChange={(e) => updateProvider(provider.id, { enabled: e.target.checked })}
                          />
                          <span>Enabled</span>
                        </label>
                        
                        {provider.type === "custom" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeProvider(provider.id)}
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className={styles.providerContent}>
                    <div className={styles.providerConfig}>
                      <div className={styles.configRow}>
                        <div className={styles.configField}>
                          <label className={styles.configLabel}>API Key</label>
                          <Input
                            type="password"
                            value={provider.apiKey}
                            onChange={(e) => updateProvider(provider.id, { apiKey: e.target.value })}
                            placeholder="Enter API key..."
                            className={styles.configInput}
                          />
                        </div>
                        
                        {provider.type === "custom" && (
                          <div className={styles.configField}>
                            <label className={styles.configLabel}>Base URL</label>
                            <Input
                              value={provider.baseUrl || ""}
                              onChange={(e) => updateProvider(provider.id, { baseUrl: e.target.value })}
                              placeholder="https://api.example.com"
                              className={styles.configInput}
                            />
                          </div>
                        )}
                      </div>

                      <div className={styles.configRow}>
                        <div className={styles.configField}>
                          <label className={styles.configLabel}>Default Model</label>
                          <select
                            value={provider.defaultModel || ""}
                            onChange={(e) => updateProvider(provider.id, { defaultModel: e.target.value })}
                            className={styles.configSelect}
                          >
                            <option value="">Select model...</option>
                            {provider.models.map(model => (
                              <option key={model.id} value={model.id}>
                                {model.displayName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => testProviderConnection(provider.id)}
                          disabled={!provider.apiKey || testingProvider === provider.id}
                          className={styles.testButton}
                        >
                          <TestTube size={14} />
                          {testingProvider === provider.id ? "Testing..." : "Test Connection"}
                        </Button>
                      </div>

                      {provider.models.length > 0 && (
                        <div className={styles.modelsSection}>
                          <h4 className={styles.modelsTitle}>Available Models</h4>
                          <div className={styles.modelsList}>
                            {provider.models.map(model => (
                              <div key={model.id} className={styles.modelItem}>
                                <div className={styles.modelInfo}>
                                  <span className={styles.modelName}>{model.displayName}</span>
                                  <div className={styles.modelMeta}>
                                    <span>Max: {model.maxTokens.toLocaleString()} tokens</span>
                                    <span>Input: ${model.costPer1kTokens.input}/1k</span>
                                    <span>Output: ${model.costPer1kTokens.output}/1k</span>
                                  </div>
                                </div>
                                {model.recommended && (
                                  <Badge variant="success" className={styles.recommendedBadge}>
                                    Recommended
                                  </Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "agents" && (
          <div className={styles.agents}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Agent Configuration</h2>
              <div className={styles.infoBox}>
                <Info size={16} />
                <span>Configure individual agent behaviors and model preferences</span>
              </div>
            </div>

            <div className={styles.agentsList}>
              {agentConfigs.map((config) => (
                <Card key={config.agentType} className={styles.agentCard}>
                  <CardHeader>
                    <div className={styles.agentHeader}>
                      <CardTitle className={styles.agentTitle}>
                        {config.agentType.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                      </CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetAgentConfig(config.agentType)}
                      >
                        <RotateCcw size={14} />
                        Reset
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent>
                    <div className={styles.agentConfig}>
                      <div className={styles.configRow}>
                        <div className={styles.configField}>
                          <label className={styles.configLabel}>Model Override</label>
                          <select
                            value={config.modelOverride || ""}
                            onChange={(e) => updateAgentConfig(config.agentType, { 
                              modelOverride: e.target.value || undefined 
                            })}
                            className={styles.configSelect}
                          >
                            <option value="">Use default</option>
                            {getAvailableModels().map(model => (
                              <option key={`${model.providerId}-${model.id}`} value={model.id}>
                                {model.providerName} - {model.displayName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className={styles.configField}>
                          <label className={styles.configLabel}>
                            Temperature ({config.temperature})
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="2"
                            step="0.1"
                            value={config.temperature}
                            onChange={(e) => updateAgentConfig(config.agentType, { 
                              temperature: parseFloat(e.target.value) 
                            })}
                            className={styles.slider}
                          />
                        </div>
                      </div>

                      <div className={styles.configRow}>
                        <div className={styles.configField}>
                          <label className={styles.configLabel}>Max Tokens</label>
                          <Input
                            type="number"
                            value={config.maxTokens}
                            onChange={(e) => updateAgentConfig(config.agentType, { 
                              maxTokens: parseInt(e.target.value) 
                            })}
                            min={100}
                            max={32000}
                            className={styles.configInput}
                          />
                        </div>

                        <div className={styles.configField}>
                          <label className={styles.configLabel}>Retry Attempts</label>
                          <Input
                            type="number"
                            value={config.retryAttempts}
                            onChange={(e) => updateAgentConfig(config.agentType, { 
                              retryAttempts: parseInt(e.target.value) 
                            })}
                            min={1}
                            max={10}
                            className={styles.configInput}
                          />
                        </div>

                        <div className={styles.configField}>
                          <label className={styles.configLabel}>Timeout (seconds)</label>
                          <Input
                            type="number"
                            value={config.timeout}
                            onChange={(e) => updateAgentConfig(config.agentType, { 
                              timeout: parseInt(e.target.value) 
                            })}
                            min={30}
                            max={600}
                            className={styles.configInput}
                          />
                        </div>
                      </div>

                      <div className={styles.configField}>
                        <label className={styles.configLabel}>Custom Instructions</label>
                        <textarea
                          value={config.customInstructions || ""}
                          onChange={(e) => updateAgentConfig(config.agentType, { 
                            customInstructions: e.target.value || undefined 
                          })}
                          placeholder="Additional instructions for this agent..."
                          className={styles.textarea}
                          rows={3}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === "advanced" && (
          <div className={styles.advanced}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Advanced Settings</h2>
            </div>

            <div className={styles.advancedGrid}>
              <Card>
                <CardHeader>
                  <CardTitle>Rate Limiting</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.infoBox}>
                    <Info size={16} />
                    <span>Rate limits are configured per provider based on their specifications</span>
                  </div>
                  
                  {providers.filter(p => p.enabled && p.rateLimits).map(provider => (
                    <div key={provider.id} className={styles.rateLimitItem}>
                      <h4>{provider.name}</h4>
                      <div className={styles.rateLimitStats}>
                        <span>Requests: {provider.rateLimits?.requestsPerMinute}/min</span>
                        <span>Tokens: {provider.rateLimits?.tokensPerMinute.toLocaleString()}/min</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Cost Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.costSettings}>
                    <div className={styles.configField}>
                      <label className={styles.configLabel}>Monthly Budget Limit</label>
                      <Input
                        type="number"
                        placeholder="100.00"
                        className={styles.configInput}
                      />
                    </div>
                    
                    <div className={styles.configField}>
                      <label className={styles.configLabel}>Daily Budget Limit</label>
                      <Input
                        type="number"
                        placeholder="10.00"
                        className={styles.configInput}
                      />
                    </div>

                    <label className={styles.checkboxLabel}>
                      <input type="checkbox" />
                      Send alerts when 80% of budget is reached
                    </label>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Fallback Configuration</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.fallbackSettings}>
                    <label className={styles.checkboxLabel}>
                      <input type="checkbox" />
                      Enable automatic fallback to backup providers
                    </label>
                    
                    <div className={styles.configField}>
                      <label className={styles.configLabel}>Fallback Order</label>
                      <div className={styles.fallbackList}>
                        {providers.filter(p => p.enabled).map((provider, index) => (
                          <div key={provider.id} className={styles.fallbackItem}>
                            <span className={styles.fallbackOrder}>{index + 1}.</span>
                            <span>{provider.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={resetConfirmOpen}
        title="Reset AI Configuration"
        description="This will reset all AI configuration to defaults. This can't be undone."
        confirmLabel="Reset to Defaults"
        variant="danger"
        onConfirm={resetToDefaults}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}