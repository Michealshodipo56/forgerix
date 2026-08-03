/**
 * Prefetch utility for improving navigation performance
 * Preloads data for common navigation paths
 */

import { projectsAPI } from './projects';

// Prefetch projects list when hovering over projects link
export function prefetchProjects() {
  if (typeof window === 'undefined') return;
  
  // Use requestIdleCallback if available, otherwise setTimeout
  const schedule = (window.requestIdleCallback || window.setTimeout) as typeof requestIdleCallback;
  
  schedule(() => {
    projectsAPI.getProjects().catch(() => {
      // Silently fail - this is just prefetching
    });
  });
}

// Prefetch a specific project
export function prefetchProject(id: string) {
  if (typeof window === 'undefined') return;
  
  const schedule = (window.requestIdleCallback || window.setTimeout) as typeof requestIdleCallback;
  
  schedule(() => {
    Promise.all([
      projectsAPI.getProject(id),
      projectsAPI.getProjectDocuments(id),
    ]).catch(() => {
      // Silently fail - this is just prefetching
    });
  });
}

// Prefetch on component mount for better UX
export function usePrefetch() {
  if (typeof window === 'undefined') return {};
  
  return {
    onMouseEnter: prefetchProjects,
    onTouchStart: prefetchProjects, // Mobile support
  };
}
