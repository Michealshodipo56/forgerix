'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { initGA, trackPageView, trackWebVitals } from '@/lib/analytics';

interface AnalyticsContextValue {
  initialized: boolean;
}

const AnalyticsContext = createContext<AnalyticsContextValue>({
  initialized: false,
});

export function useAnalytics() {
  return useContext(AnalyticsContext);
}

interface AnalyticsProviderProps {
  children: ReactNode;
}

export function AnalyticsProvider({ children }: AnalyticsProviderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Initialize Google Analytics
    initGA();
    
    // Initialize Web Vitals tracking
    trackWebVitals();
    
    // Track initial page view
    trackPageView(window.location.href, document.title);
  }, []);

  useEffect(() => {
    // Track page views on navigation
    const url = pathname + (searchParams ? `?${searchParams.toString()}` : '');
    trackPageView(url, document.title);
  }, [pathname, searchParams]);

  return (
    <AnalyticsContext.Provider value={{ initialized: true }}>
      {children}
    </AnalyticsContext.Provider>
  );
}