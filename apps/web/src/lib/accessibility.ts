/**
 * Accessibility utilities and helpers
 */

// Keyboard navigation helpers
export const trapFocus = (element: HTMLElement) => {
  const focusableElements = element.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const firstFocusable = focusableElements[0] as HTMLElement;
  const lastFocusable = focusableElements[focusableElements.length - 1] as HTMLElement;

  const handleKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      if (e.shiftKey) {
        if (document.activeElement === firstFocusable) {
          lastFocusable.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastFocusable) {
          firstFocusable.focus();
          e.preventDefault();
        }
      }
    }

    if (e.key === 'Escape') {
      element.dispatchEvent(new CustomEvent('escape'));
    }
  };

  element.addEventListener('keydown', handleKeydown);

  return () => {
    element.removeEventListener('keydown', handleKeydown);
  };
};

// Screen reader utilities
export const announceToScreenReader = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
  const announcement = document.createElement('div');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;

  document.body.appendChild(announcement);

  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
};

// Focus management
export const focusManagement = {
  // Store the previously focused element
  storeFocus: (): Element | null => {
    return document.activeElement;
  },

  // Restore focus to previously stored element
  restoreFocus: (previouslyFocused: Element | null) => {
    if (previouslyFocused && 'focus' in previouslyFocused) {
      (previouslyFocused as HTMLElement).focus();
    }
  },

  // Focus first focusable element in container
  focusFirst: (container: HTMLElement) => {
    const focusable = container.querySelector(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable instanceof HTMLElement) focusable.focus();
  },
};

// Color contrast utilities
export const checkColorContrast = (color1: string, color2: string): number => {
  // Simplified contrast ratio calculation
  const getLuminance = (color: string): number => {
    // This is a simplified implementation
    // In production, use a proper color library
    const rgb = hexToRgb(color);
    if (!rgb) return 0;

    const { r, g, b } = rgb;
    const [rs, gs, bs] = [r, g, b].map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  };

  const lum1 = getLuminance(color1);
  const lum2 = getLuminance(color2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);

  return (brightest + 0.05) / (darkest + 0.05);
};

const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

// Reduced motion utilities
export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// High contrast utilities
export const prefersHighContrast = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-contrast: high)').matches;
};

// ARIA utilities
export const ariaUtils = {
  // Generate unique IDs for ARIA relationships
  generateId: (prefix = 'aria'): string => {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },

  // Set up ARIA live region
  setupLiveRegion: (element: HTMLElement, type: 'polite' | 'assertive' = 'polite') => {
    element.setAttribute('aria-live', type);
    element.setAttribute('aria-atomic', 'true');
    element.setAttribute('role', 'status');
  },

  // Update live region content
  updateLiveRegion: (element: HTMLElement, message: string) => {
    element.textContent = message;
  },
};

export interface AccessibilityIssue {
  element: string;
  issue: string;
  severity: "error" | "warning" | "info";
  description: string;
  recommendation: string;
}

export interface AccessibilityReport {
  score: number;
  issues: AccessibilityIssue[];
  summary: { errors: number; warnings: number; info: number };
}

function getElementSelector(element: Element): string {
  const tag = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : "";
  const classes = element.className
    ? `.${String(element.className).trim().split(/\s+/).slice(0, 2).join(".")}`
    : "";
  return `${tag}${id}${classes}`;
}

export async function auditPageAccessibility(): Promise<AccessibilityReport> {
  if (typeof document === "undefined") {
    return { score: 100, issues: [], summary: { errors: 0, warnings: 0, info: 0 } };
  }

  const issues: AccessibilityIssue[] = [];

  document.querySelectorAll("img:not([alt])").forEach((img) => {
    issues.push({
      element: getElementSelector(img),
      issue: "Missing alt text",
      severity: "error",
      description: "Image elements must have alt attributes for screen readers.",
      recommendation: 'Add a descriptive alt attribute or alt="" for decorative images.',
    });
  });

  document.querySelectorAll("button, a[href], input, select, textarea").forEach((el) => {
    const hasLabel =
      el.getAttribute("aria-label") ||
      el.getAttribute("aria-labelledby") ||
      (el.textContent?.trim().length ?? 0) > 0 ||
      (el instanceof HTMLInputElement && el.labels && el.labels.length > 0);

    if (!hasLabel) {
      issues.push({
        element: getElementSelector(el),
        issue: "Missing accessible name",
        severity: "warning",
        description: "Interactive elements should have an accessible name.",
        recommendation:
          "Add visible text, aria-label, or associate with a label element.",
      });
    }
  });

  document.querySelectorAll("input:not([type='hidden'])").forEach((input) => {
    const id = input.id;
    const hasLabel =
      (id && document.querySelector(`label[for="${id}"]`)) ||
      input.getAttribute("aria-label") ||
      input.getAttribute("aria-labelledby");

    if (!hasLabel) {
      issues.push({
        element: getElementSelector(input),
        issue: "Form input missing label",
        severity: "error",
        description: "Form inputs must be associated with labels.",
        recommendation: "Add a <label for='...'> or aria-label attribute.",
      });
    }
  });

  const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"));
  let previousLevel = 0;
  headings.forEach((heading) => {
    const level = parseInt(heading.tagName.charAt(1), 10);
    if (previousLevel > 0 && level > previousLevel + 1) {
      issues.push({
        element: getElementSelector(heading),
        issue: "Skipped heading level",
        severity: "warning",
        description: `Heading jumps from h${previousLevel} to h${level}.`,
        recommendation: "Use sequential heading levels for proper document structure.",
      });
    }
    previousLevel = level;
  });

  if (headings.filter((h) => h.tagName === "H1").length === 0) {
    issues.push({
      element: "page",
      issue: "Missing h1",
      severity: "warning",
      description: "Pages should have exactly one main h1 heading.",
      recommendation: "Add an h1 element that describes the page topic.",
    });
  }

  if (!document.documentElement.lang) {
    issues.push({
      element: "html",
      issue: "Missing lang attribute",
      severity: "error",
      description: "The html element should specify the page language.",
      recommendation: 'Add lang="en" (or appropriate language) to the html element.',
    });
  }

  const summary = {
    errors: issues.filter((i) => i.severity === "error").length,
    warnings: issues.filter((i) => i.severity === "warning").length,
    info: issues.filter((i) => i.severity === "info").length,
  };

  const score = Math.max(
    0,
    100 - summary.errors * 10 - summary.warnings * 3 - summary.info,
  );

  return { score, issues, summary };
}