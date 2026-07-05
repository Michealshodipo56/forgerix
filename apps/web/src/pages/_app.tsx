import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';
import { useEffect } from 'react';
import { trackWebVitals } from '@/lib/analytics';

export default function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();

  useEffect(() => {
    // Track Web Vitals when the app loads
    trackWebVitals();
  }, []);

  return <Component {...pageProps} />;
}

// Report Web Vitals
export function reportWebVitals(metric: any) {
  const { name, value, id } = metric;
  
  // Track Web Vitals in Google Analytics
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', name, {
      event_category: 'Web Vitals',
      event_label: id,
      value: Math.round(name === 'CLS' ? value * 1000 : value),
      non_interaction: true,
    });
  }
}