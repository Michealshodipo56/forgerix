'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';

import { PerformanceMonitor, usePerformanceMonitor } from '@/components/performance-monitor';
import { auditPageAccessibility } from '@/lib/accessibility';
import { getApiOrigin } from '@/lib/api/base-url';

interface SystemMetrics {
  health: 'healthy' | 'degraded' | 'unhealthy';
  database: { status: string; responseTime?: number };
  redis: { status: string; responseTime?: number };
  memory: { used: number; total: number; percentage: number };
  uptime: number;
}

interface AccessibilityReport {
  score: number;
  issues: Array<{
    element: string;
    issue: string;
    severity: 'error' | 'warning' | 'info';
    description: string;
    recommendation: string;
  }>;
  summary: { errors: number; warnings: number; info: number };
}

export default function MonitoringPage() {
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [accessibilityReport, setAccessibilityReport] = useState<AccessibilityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [healthError, setHealthError] = useState(false);
  const { metrics, trackMetric } = usePerformanceMonitor();

  useEffect(() => {
    const fetchSystemMetrics = async () => {
      try {
        const response = await fetch(`${getApiOrigin()}/health`);
        const data = await response.json();
        if (!data?.services?.database || !data?.services?.redis || !data?.services?.memory) throw new Error('Health metrics unavailable');
        setSystemMetrics({
          health: data.status,
          database: data.services.database,
          redis: data.services.redis,
          memory: data.services.memory,
          uptime: data.uptime
        });
        setLastUpdated(new Date());
        setHealthError(false);
      } catch (error) {
        setHealthError(true);
        console.error('Failed to fetch system metrics:', error);
      }
    };

    const runAccessibilityAudit = async () => {
      try {
        const report = await auditPageAccessibility();
        setAccessibilityReport(report);
      } catch (error) {
        console.error('Failed to run accessibility audit:', error);
      }
    };

    const loadData = async () => {
      await Promise.all([fetchSystemMetrics(), runAccessibilityAudit()]);
      setLoading(false);
    };

    loadData();

    // Refresh system metrics every 30 seconds
    const interval = setInterval(fetchSystemMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600 bg-green-100';
      case 'degraded': return 'text-yellow-600 bg-yellow-100';
      case 'unhealthy': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'error': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      case 'info': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-64">
          <div className={styles.metric}>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading monitoring data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className={styles.monitor}>
      <header className={styles.header}>
        <div><span className={styles.eyebrow}>SYSTEM / OPERATIONS</span><h1>System monitoring</h1><p>Service health, browser performance and accessibility.</p></div>
        <div className="text-sm text-gray-500">
          Last successful check: {lastUpdated?.toLocaleTimeString() ?? "—"}
        </div>
      </header>
      {healthError && <p role="alert" className={styles.notice}>Service health is temporarily unavailable. Displayed metrics, if present, are from the last successful check.</p>}

      {/* System Health Overview */}
      {systemMetrics && (
        <div className={styles.panel}>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">System Health</h2>
          
          <div className={styles.metrics}>
            <div className={styles.metric}>
              <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(systemMetrics.health)}`}>
                {systemMetrics.health.charAt(0).toUpperCase() + systemMetrics.health.slice(1)}
              </div>
              <p className="text-xs text-gray-500 mt-1">Overall Status</p>
            </div>
            
            <div className={styles.metric}>
              <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(systemMetrics.database.status)}`}>
                Database
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {systemMetrics.database.responseTime}ms
              </p>
            </div>
            
            <div className={styles.metric}>
              <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(systemMetrics.redis.status)}`}>
                Redis
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {systemMetrics.redis.responseTime}ms
              </p>
            </div>
            
            <div className={styles.metric}>
              <div className="text-sm font-medium text-gray-900">
                {systemMetrics.memory.percentage}%
                <progress className={styles.memory} value={Math.max(0, Math.min(100, systemMetrics.memory.percentage))} max={100} aria-label="Memory usage" />
              </div>
              <p className="text-xs text-gray-500">
                Memory ({systemMetrics.memory.used}MB/{systemMetrics.memory.total}MB)
              </p>
            </div>
          </div>

          <div className={styles.uptime}>
            Uptime: {Math.floor(systemMetrics.uptime / 3600)}h {Math.floor((systemMetrics.uptime % 3600) / 60)}m
          </div>
        </div>
      )}

      {/* Performance Metrics */}
      <div className={styles.panel}>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Performance Metrics</h2>
        
        {metrics.length > 0 ? (
          <div className={styles.rows}>
            {metrics.slice(-10).map((metric, index) => (
              <div key={index} className={styles.row}>
                <span className="text-sm text-gray-700">{metric.name}</span>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-mono text-gray-900">
                    {Math.round(metric.value)}ms
                  </span>
                  <div className={`w-2 h-2 rounded-full ${
                    metric.rating === 'good' ? 'bg-green-500' :
                    metric.rating === 'needs-improvement' ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No performance metrics available yet.</p>
        )}
      </div>

      {/* Accessibility Report */}
      {accessibilityReport && (
        <div className={styles.panel}>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Accessibility Audit</h2>
          
          <div className={styles.auditSummary}>
            <div className="text-3xl font-bold text-gray-900">
              {accessibilityReport.score}/100
            </div>
            <div className="text-right text-sm text-gray-600">
              <div>Errors: {accessibilityReport.summary.errors}</div>
              <div>Warnings: {accessibilityReport.summary.warnings}</div>
              <div>Info: {accessibilityReport.summary.info}</div>
            </div>
          </div>

          {accessibilityReport.issues.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-gray-900">Issues Found:</h3>
              {accessibilityReport.issues.slice(0, 5).map((issue, index) => (
                <div key={index} className={styles.issue}>
                  <div className="flex items-center space-x-2">
                    <span className={`text-xs font-medium ${getSeverityColor(issue.severity)}`}>
                      {issue.severity.toUpperCase()}
                    </span>
                    <span className="text-sm text-gray-900">{issue.issue}</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{issue.description}</p>
                  <p className="text-xs text-blue-600 mt-1">{issue.recommendation}</p>
                </div>
              ))}
              {accessibilityReport.issues.length > 5 && (
                <p className="text-xs text-gray-500">
                  +{accessibilityReport.issues.length - 5} more issues
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Performance Monitor Component (Development Only) */}
      {process.env.NODE_ENV === 'development' && (
        <PerformanceMonitor showUI={true} onMetric={trackMetric} />
      )}
    </main>
  );
}