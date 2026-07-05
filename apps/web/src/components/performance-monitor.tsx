'use client';

import { useEffect, useState } from 'react';
import { trackWebVitals, analytics } from '@/lib/analytics';

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
}

interface PerformanceMonitorProps {
  onMetric?: (metric: PerformanceMetric) => void;
  showUI?: boolean;
}

export function PerformanceMonitor({ onMetric, showUI = false }: PerformanceMonitorProps) {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);
  const [isVisible, setIsVisible] = useState(showUI && process.env.NODE_ENV === 'development');

  useEffect(() => {
    // Initialize web vitals tracking
    trackWebVitals();

    // Monitor custom performance metrics
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        let rating: 'good' | 'needs-improvement' | 'poor' = 'good';
        
        // Define thresholds for different metrics
        if (entry.name === 'first-contentful-paint') {
          rating = entry.startTime <= 1800 ? 'good' : entry.startTime <= 3000 ? 'needs-improvement' : 'poor';
        } else if (entry.name === 'largest-contentful-paint') {
          rating = entry.startTime <= 2500 ? 'good' : entry.startTime <= 4000 ? 'needs-improvement' : 'poor';
        }

        const metric: PerformanceMetric = {
          name: entry.name,
          value: entry.startTime,
          rating,
          timestamp: Date.now()
        };

        setMetrics(prev => [...prev.slice(-9), metric]); // Keep last 10 metrics
        onMetric?.(metric);

        // Track to analytics
        analytics.performanceMetric(entry.name, Math.round(entry.startTime));
      }
    });

    observer.observe({ entryTypes: ['paint', 'largest-contentful-paint'] });

    // Monitor navigation timing
    const monitorNavigation = () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      if (navigation) {
        const metrics = [
          { name: 'DNS Lookup', value: navigation.domainLookupEnd - navigation.domainLookupStart },
          { name: 'TCP Connect', value: navigation.connectEnd - navigation.connectStart },
          { name: 'Server Response', value: navigation.responseEnd - navigation.requestStart },
          { name: 'DOM Processing', value: navigation.domContentLoadedEventEnd - navigation.responseEnd },
          { name: 'Total Load', value: navigation.loadEventEnd - navigation.navigationStart }
        ];

        metrics.forEach(metric => {
          analytics.performanceMetric(metric.name.toLowerCase().replace(' ', '_'), Math.round(metric.value));
        });
      }
    };

    // Monitor when page is fully loaded
    if (document.readyState === 'complete') {
      monitorNavigation();
    } else {
      window.addEventListener('load', monitorNavigation);
    }

    // Monitor resource timing
    const monitorResources = () => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      
      let totalSize = 0;
      let slowResources = 0;

      resources.forEach(resource => {
        const duration = resource.responseEnd - resource.requestStart;
        if (duration > 1000) slowResources++; // Resources taking >1s
        
        if ('transferSize' in resource) {
          totalSize += resource.transferSize;
        }
      });

      analytics.performanceMetric('total_resource_size', Math.round(totalSize / 1024)); // KB
      analytics.performanceMetric('slow_resources', slowResources);
    };

    setTimeout(monitorResources, 5000); // Check after 5s

    return () => {
      observer.disconnect();
      window.removeEventListener('load', monitorNavigation);
    };
  }, [onMetric]);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-white border border-gray-300 rounded-lg shadow-lg p-4 max-w-sm z-50">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-gray-900">Performance</h3>
        <button
          onClick={() => setIsVisible(false)}
          className="text-gray-400 hover:text-gray-600"
        >
          ×
        </button>
      </div>
      
      <div className="space-y-1">
        {metrics.slice(-5).map((metric, index) => (
          <div key={`${metric.name}-${index}`} className="flex justify-between text-xs">
            <span className="text-gray-600 truncate">{metric.name}</span>
            <span className={`font-mono ${
              metric.rating === 'good' ? 'text-green-600' :
              metric.rating === 'needs-improvement' ? 'text-yellow-600' :
              'text-red-600'
            }`}>
              {Math.round(metric.value)}ms
            </span>
          </div>
        ))}
      </div>

      {metrics.length === 0 && (
        <div className="text-xs text-gray-500">Monitoring performance...</div>
      )}
    </div>
  );
}

// Hook for using performance monitoring in components
export function usePerformanceMonitor() {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>([]);

  const trackMetric = (name: string, value: number) => {
    let rating: 'good' | 'needs-improvement' | 'poor' = 'good';
    
    // Simple thresholds - can be customized per metric
    if (value > 3000) rating = 'poor';
    else if (value > 1000) rating = 'needs-improvement';

    const metric: PerformanceMetric = {
      name,
      value,
      rating,
      timestamp: Date.now()
    };

    setMetrics(prev => [...prev.slice(-9), metric]);
    analytics.performanceMetric(name, Math.round(value));
  };

  return { metrics, trackMetric };
}