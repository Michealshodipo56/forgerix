"use client";

import { 
  BarChart, 
  PieChart, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Zap, 
  DollarSign,
  Download
} from "lucide-react";
import React, { useState, useEffect } from "react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";

import styles from "./page.module.css";

interface AnalyticsData {
  overview: {
    totalProjects: number;
    totalDocuments: number;
    totalTokensUsed: number;
    totalCost: number;
    avgGenerationTime: number;
    successRate: number;
    trendData: {
      projects: number;
      documents: number;
      tokens: number;
      cost: number;
    };
  };
  projectStats: {
    byCategory: Array<{ name: string; count: number; percentage: number }>;
    byStatus: Array<{ status: string; count: number; percentage: number }>;
    byComplexity: Array<{ complexity: string; count: number; avgTime: number }>;
  };
  aiUsage: {
    byProvider: Array<{ provider: string; requests: number; tokens: number; cost: number }>;
    byModel: Array<{ model: string; requests: number; avgTokens: number; successRate: number }>;
    tokenUsageOverTime: Array<{ date: string; tokens: number; cost: number }>;
  };
  performance: {
    generationTimes: Array<{ agent: string; avgTime: number; minTime: number; maxTime: number }>;
    errorRates: Array<{ agent: string; errors: number; total: number; rate: number }>;
    retryStats: Array<{ agent: string; retries: number; avgRetries: number }>;
  };
}

const CHART_COLORS = [
  "#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6",
  "#06B6D4", "#84CC16", "#F97316", "#EC4899", "#6B7280"
];

export default function AnalyticsPage() {
  const { toast } = useToast();
  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };

  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30d");
  const [activeTab, setActiveTab] = useState<"overview" | "projects" | "ai-usage" | "performance">("overview");

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      
      // Mock analytics data - replace with actual API call
      const mockData: AnalyticsData = {
        overview: {
          totalProjects: 127,
          totalDocuments: 1543,
          totalTokensUsed: 2847392,
          totalCost: 284.73,
          avgGenerationTime: 142.5,
          successRate: 94.7,
          trendData: {
            projects: 12.5,
            documents: 8.3,
            tokens: -5.2,
            cost: -3.1,
          },
        },
        projectStats: {
          byCategory: [
            { name: "E-commerce", count: 34, percentage: 26.8 },
            { name: "SaaS", count: 28, percentage: 22.0 },
            { name: "Mobile App", count: 23, percentage: 18.1 },
            { name: "Web App", count: 19, percentage: 15.0 },
            { name: "API", count: 15, percentage: 11.8 },
            { name: "Other", count: 8, percentage: 6.3 },
          ],
          byStatus: [
            { status: "completed", count: 89, percentage: 70.1 },
            { status: "generating", count: 23, percentage: 18.1 },
            { status: "draft", count: 12, percentage: 9.4 },
            { status: "failed", count: 3, percentage: 2.4 },
          ],
          byComplexity: [
            { complexity: "beginner", count: 45, avgTime: 95.2 },
            { complexity: "intermediate", count: 52, avgTime: 142.8 },
            { complexity: "advanced", count: 30, avgTime: 201.3 },
          ],
        },
        aiUsage: {
          byProvider: [
            { provider: "OpenAI", requests: 1247, tokens: 1892847, cost: 189.28 },
            { provider: "Anthropic", requests: 834, tokens: 754832, cost: 75.48 },
            { provider: "OpenRouter", requests: 298, tokens: 199713, cost: 19.97 },
          ],
          byModel: [
            { model: "gpt-4", requests: 567, avgTokens: 2847, successRate: 96.1 },
            { model: "gpt-3.5-turbo", requests: 680, avgTokens: 1923, successRate: 94.2 },
            { model: "claude-3-opus", requests: 456, avgTokens: 2156, successRate: 95.8 },
            { model: "claude-3-sonnet", requests: 378, avgTokens: 1687, successRate: 93.4 },
          ],
          tokenUsageOverTime: [
            { date: "2024-01-01", tokens: 89234, cost: 8.92 },
            { date: "2024-01-02", tokens: 102847, cost: 10.28 },
            { date: "2024-01-03", tokens: 95632, cost: 9.56 },
            { date: "2024-01-04", tokens: 118293, cost: 11.83 },
            { date: "2024-01-05", tokens: 134567, cost: 13.46 },
          ],
        },
        performance: {
          generationTimes: [
            { agent: "analyzer", avgTime: 12.4, minTime: 8.2, maxTime: 23.1 },
            { agent: "business_analysis", avgTime: 18.7, minTime: 12.3, maxTime: 31.2 },
            { agent: "prd", avgTime: 22.1, minTime: 15.8, maxTime: 35.4 },
            { agent: "user_stories", avgTime: 16.3, minTime: 11.2, maxTime: 28.9 },
            { agent: "architecture", avgTime: 25.8, minTime: 18.4, maxTime: 42.1 },
          ],
          errorRates: [
            { agent: "analyzer", errors: 8, total: 234, rate: 3.4 },
            { agent: "business_analysis", errors: 12, total: 189, rate: 6.3 },
            { agent: "prd", errors: 6, total: 156, rate: 3.8 },
            { agent: "user_stories", errors: 9, total: 178, rate: 5.1 },
            { agent: "architecture", errors: 15, total: 134, rate: 11.2 },
          ],
          retryStats: [
            { agent: "analyzer", retries: 23, avgRetries: 1.2 },
            { agent: "business_analysis", retries: 34, avgRetries: 1.8 },
            { agent: "prd", retries: 18, avgRetries: 1.1 },
            { agent: "user_stories", retries: 28, avgRetries: 1.6 },
            { agent: "architecture", retries: 45, avgRetries: 2.1 },
          ],
        },
      };
      
      setData(mockData);
    } catch (error) {
      showToast("Failed to load analytics", "error");
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + "M";
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + "K";
    }
    return num.toString();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  const getTrendIcon = (trend: number) => {
    return trend >= 0 ? (
      <TrendingUp size={16} className={styles.trendUp} />
    ) : (
      <TrendingDown size={16} className={styles.trendDown} />
    );
  };

  const getTrendColor = (trend: number) => {
    return trend >= 0 ? styles.trendUp : styles.trendDown;
  };

  const exportData = () => {
    if (!data) return;
    
    const exportData = {
      overview: data.overview,
      projectStats: data.projectStats,
      aiUsage: data.aiUsage,
      performance: data.performance,
      exportDate: new Date().toISOString(),
      dateRange,
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement("a");
    a.href = url;
    a.download = `promptforge-analytics-${dateRange}-${new Date().toISOString().split('T')[0]}.json`;
    window.document.body.appendChild(a);
    a.click();
    window.document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast("Analytics data exported successfully", "success");
  };

  if (loading || !data) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingSpinner} />
        <p>Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <h1 className={styles.title}>Analytics & Insights</h1>
          <p className={styles.subtitle}>
            Track your AI-powered project generation performance and costs
          </p>
        </div>
        
        <div className={styles.headerActions}>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className={styles.dateSelect}
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
          
          <Button variant="outline" onClick={exportData}>
            <Download size={16} />
            Export Data
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "overview" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          Overview
        </button>
        <button
          className={`${styles.tab} ${activeTab === "projects" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("projects")}
        >
          Projects
        </button>
        <button
          className={`${styles.tab} ${activeTab === "ai-usage" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("ai-usage")}
        >
          AI Usage
        </button>
        <button
          className={`${styles.tab} ${activeTab === "performance" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("performance")}
        >
          Performance
        </button>
      </div>

      {/* Tab Content */}
      <div className={styles.content}>
        {activeTab === "overview" && (
          <div className={styles.overview}>
            {/* Key Metrics */}
            <div className={styles.metricsGrid}>
              <Card className={styles.metricCard}>
                <CardContent className={styles.metricContent}>
                  <div className={styles.metricIcon}>
                    <BarChart size={24} />
                  </div>
                  <div className={styles.metricData}>
                    <h3 className={styles.metricValue}>{data.overview.totalProjects}</h3>
                    <p className={styles.metricLabel}>Total Projects</p>
                    <div className={styles.metricTrend}>
                      {getTrendIcon(data.overview.trendData.projects)}
                      <span className={getTrendColor(data.overview.trendData.projects)}>
                        {Math.abs(data.overview.trendData.projects)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className={styles.metricCard}>
                <CardContent className={styles.metricContent}>
                  <div className={styles.metricIcon}>
                    <PieChart size={24} />
                  </div>
                  <div className={styles.metricData}>
                    <h3 className={styles.metricValue}>{formatNumber(data.overview.totalDocuments)}</h3>
                    <p className={styles.metricLabel}>Documents Generated</p>
                    <div className={styles.metricTrend}>
                      {getTrendIcon(data.overview.trendData.documents)}
                      <span className={getTrendColor(data.overview.trendData.documents)}>
                        {Math.abs(data.overview.trendData.documents)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className={styles.metricCard}>
                <CardContent className={styles.metricContent}>
                  <div className={styles.metricIcon}>
                    <Zap size={24} />
                  </div>
                  <div className={styles.metricData}>
                    <h3 className={styles.metricValue}>{formatNumber(data.overview.totalTokensUsed)}</h3>
                    <p className={styles.metricLabel}>Tokens Used</p>
                    <div className={styles.metricTrend}>
                      {getTrendIcon(data.overview.trendData.tokens)}
                      <span className={getTrendColor(data.overview.trendData.tokens)}>
                        {Math.abs(data.overview.trendData.tokens)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className={styles.metricCard}>
                <CardContent className={styles.metricContent}>
                  <div className={styles.metricIcon}>
                    <DollarSign size={24} />
                  </div>
                  <div className={styles.metricData}>
                    <h3 className={styles.metricValue}>{formatCurrency(data.overview.totalCost)}</h3>
                    <p className={styles.metricLabel}>Total Cost</p>
                    <div className={styles.metricTrend}>
                      {getTrendIcon(data.overview.trendData.cost)}
                      <span className={getTrendColor(data.overview.trendData.cost)}>
                        {Math.abs(data.overview.trendData.cost)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className={styles.metricCard}>
                <CardContent className={styles.metricContent}>
                  <div className={styles.metricIcon}>
                    <Clock size={24} />
                  </div>
                  <div className={styles.metricData}>
                    <h3 className={styles.metricValue}>{formatTime(data.overview.avgGenerationTime)}</h3>
                    <p className={styles.metricLabel}>Avg Generation Time</p>
                    <Badge variant="success" className={styles.metricBadge}>
                      {data.overview.successRate}% Success Rate
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Insights */}
            <div className={styles.insightsGrid}>
              <Card>
                <CardHeader>
                  <CardTitle>Top Project Categories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.categoryList}>
                    {data.projectStats.byCategory.slice(0, 3).map((category, index) => (
                      <div key={category.name} className={styles.categoryItem}>
                        <div className={styles.categoryInfo}>
                          <div 
                            className={styles.categoryColor}
                            style={{ backgroundColor: CHART_COLORS[index] }}
                          />
                          <span className={styles.categoryName}>{category.name}</span>
                        </div>
                        <div className={styles.categoryStats}>
                          <span className={styles.categoryCount}>{category.count}</span>
                          <span className={styles.categoryPercent}>({category.percentage}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>AI Provider Usage</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.providerList}>
                    {data.aiUsage.byProvider.map((provider, index) => (
                      <div key={provider.provider} className={styles.providerItem}>
                        <div className={styles.providerInfo}>
                          <div 
                            className={styles.providerColor}
                            style={{ backgroundColor: CHART_COLORS[index] }}
                          />
                          <span className={styles.providerName}>{provider.provider}</span>
                        </div>
                        <div className={styles.providerStats}>
                          <span className={styles.providerRequests}>{provider.requests}</span>
                          <span className={styles.providerCost}>{formatCurrency(provider.cost)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === "projects" && (
          <div className={styles.projects}>
            <div className={styles.chartsGrid}>
              <Card>
                <CardHeader>
                  <CardTitle>Projects by Category</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.chartContainer}>
                    {/* Placeholder for pie chart */}
                    <div className={styles.chartPlaceholder}>
                      <PieChart size={48} />
                      <p>Project Category Distribution</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Project Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.statusList}>
                    {data.projectStats.byStatus.map((status) => (
                      <div key={status.status} className={styles.statusItem}>
                        <div className={styles.statusInfo}>
                          <Badge 
                            variant={
                              status.status === "completed" ? "success" :
                              status.status === "generating" ? "warning" :
                              status.status === "failed" ? "error" : "default"
                            }
                            className={styles.statusBadge}
                          >
                            {status.status}
                          </Badge>
                        </div>
                        <div className={styles.statusStats}>
                          <span className={styles.statusCount}>{status.count}</span>
                          <span className={styles.statusPercent}>({status.percentage}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Complexity Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.complexityList}>
                    {data.projectStats.byComplexity.map((complexity) => (
                      <div key={complexity.complexity} className={styles.complexityItem}>
                        <div className={styles.complexityInfo}>
                          <Badge 
                            variant={
                              complexity.complexity === "beginner" ? "success" :
                              complexity.complexity === "intermediate" ? "warning" : "error"
                            }
                          >
                            {complexity.complexity}
                          </Badge>
                        </div>
                        <div className={styles.complexityStats}>
                          <span className={styles.complexityCount}>{complexity.count} projects</span>
                          <span className={styles.complexityTime}>{formatTime(complexity.avgTime)} avg</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Additional tab content would go here for ai-usage and performance */}
      </div>
    </div>
  );
}